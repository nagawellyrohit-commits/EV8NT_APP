/**
 * Live PostgreSQL Legal Consent Gate, PS/PA Subscriptions & Idempotent UPI QR Reconciliation
 * Implements LBS-R01..R09, COM-01..05 with atomic PostgreSQL transactions & double-entry ledgers.
 */
import { Injectable, Inject, Optional, HttpException, BadRequestException, NotFoundException } from '@nestjs/common';
import {
  calculatePaidAssociationCharge,
  calculatePrimarySubscriptionCharge,
  DEFAULT_COMMERCIAL_TARIFF,
} from '@ev8nt/contracts';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  AwsPollySandboxAdapter,
  RazorpaySandboxUpiAdapter,
  type PolicyAudioAdapter,
  type UpiQrPaymentAdapter,
} from '../../integrations/adapters.js';
import { EV8NT_ADAPTER_TOKENS } from '../../integrations/integrations.module.js';
import { isDevTestingMode } from '../auth/auth-db.service.js';

@Injectable()
export class LegalBillingDbService {
  private readonly upiAdapter: UpiQrPaymentAdapter;
  private readonly pollyAdapter: PolicyAudioAdapter;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.UPI) upiAdapter?: UpiQrPaymentAdapter,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.POLLY) pollyAdapter?: PolicyAudioAdapter,
  ) {
    this.upiAdapter = upiAdapter ?? new RazorpaySandboxUpiAdapter();
    this.pollyAdapter = pollyAdapter ?? new AwsPollySandboxAdapter();
  }

  async publishLegalVersion(params: {
    docType: 'terms' | 'aup' | 'privacy' | 'guest_terms' | 'commercial';
    title: string;
    versionCode: string;
    fullTextMd: string;
    synopsisMd: string;
    fullAudioS3Key?: string;
    synopsisAudioS3Key?: string;
    publishedBy: string;
  }) {
    const doc = await this.prisma.legalDocument.upsert({
      where: { docType: params.docType },
      update: { title: params.title },
      create: { docType: params.docType, title: params.title },
    });

    // Pre-generate legal policy read-aloud audio ONCE per version (never repeat Polly calls!)
    let fullAudioS3Key = params.fullAudioS3Key;
    let synopsisAudioS3Key = params.synopsisAudioS3Key;
    const existingVer = await this.prisma.legalDocumentVersion.findUnique({
      where: { documentId_versionCode: { documentId: doc.id, versionCode: params.versionCode } },
    });
    if (!fullAudioS3Key) {
      fullAudioS3Key = existingVer?.fullAudioS3Key ?? (
        await this.pollyAdapter.synthesizeVersionAudio({
          documentVersionId: `${params.docType}-${params.versionCode}`,
          kind: 'full',
          text: params.fullTextMd,
        })
      ).audioS3Key;
    }
    if (!synopsisAudioS3Key) {
      synopsisAudioS3Key = existingVer?.synopsisAudioS3Key ?? (
        await this.pollyAdapter.synthesizeVersionAudio({
          documentVersionId: `${params.docType}-${params.versionCode}`,
          kind: 'synopsis',
          text: params.synopsisMd,
        })
      ).audioS3Key;
    }

    return this.prisma.legalDocumentVersion.upsert({
      where: { documentId_versionCode: { documentId: doc.id, versionCode: params.versionCode } },
      update: {
        fullTextMd: params.fullTextMd,
        synopsisMd: params.synopsisMd,
        fullAudioS3Key,
        synopsisAudioS3Key,
      },
      create: {
        documentId: doc.id,
        versionCode: params.versionCode,
        fullTextMd: params.fullTextMd,
        synopsisMd: params.synopsisMd,
        fullAudioS3Key,
        synopsisAudioS3Key,
        effectiveAt: new Date(),
        publishedBy: params.publishedBy,
      },
    });
  }

  async getActiveLegalDocuments() {
    const docs = await this.prisma.legalDocument.findMany({
      include: { versions: { orderBy: { effectiveAt: 'desc' }, take: 1 } },
      orderBy: { docType: 'asc' },
    });
    return docs.map((d) => ({
      documentId: d.id,
      docType: d.docType,
      title: d.title,
      latestVersion: d.versions[0] ?? null,
    }));
  }

  /** LBS-R03: Append-only affirmative personal consent recording (never overwrites history) */
  async recordPersonalConsent(userId: string, documentVersionIds: string[], consentRole = 'subscriber_personal') {
    if (documentVersionIds.length === 0) {
      throw new BadRequestException('DOCUMENT_VERSION_IDS_REQUIRED');
    }
    const created = await this.prisma.$transaction(
      documentVersionIds.map((documentVersionId) =>
        this.prisma.userConsent.create({
          data: { userId, documentVersionId, consentRole },
        }),
      ),
    );
    return { recordedCount: created.length, consentIds: created.map((c) => c.id) };
  }

  /** Verifies beneficiary user has personally accepted current Terms, AUP & Privacy versions */
  async verifyCurrentRequiredConsents(userId: string): Promise<{ valid: boolean; latestConsentId?: string; missingTypes: string[] }> {
    const requiredTypes: Array<'terms' | 'aup' | 'privacy'> = ['terms', 'aup', 'privacy'];
    const docs = await this.prisma.legalDocument.findMany({
      where: { docType: { in: requiredTypes } },
      include: { versions: { orderBy: { effectiveAt: 'desc' }, take: 1 } },
    });

    const missingTypes: string[] = [];
    let latestConsentId: string | undefined;

    for (const reqType of requiredTypes) {
      const doc = docs.find((d) => d.docType === reqType);
      const latestVer = doc?.versions[0];
      if (!latestVer) {
        missingTypes.push(reqType);
        continue;
      }
      const consent = await this.prisma.userConsent.findFirst({
        where: { userId, documentVersionId: latestVer.id, consentRole: 'subscriber_personal' },
        orderBy: { acceptedAt: 'desc' },
      });
      if (!consent) {
        missingTypes.push(reqType);
      } else {
        latestConsentId = consent.id;
      }
    }

    return { valid: missingTypes.length === 0, latestConsentId, missingTypes };
  }

  /** LBS-R04 + COM-01/02: Consent-gated UPI QR intent creation with Idempotency-Key */
  async createSubscriptionUpiIntent(params: {
    idempotencyKey: string;
    chargeType: 'PS' | 'PA';
    beneficiaryUserId: string;
    payerUserId: string;
    payerType: 'individual' | 'organization';
    establishmentId?: string;
    hostEstablishmentId?: string;
    months?: number;
  }) {
    // 1. Strict LBS-R04 personal consent check on beneficiary user
    const consentCheck = await this.verifyCurrentRequiredConsents(params.beneficiaryUserId);
    if (!consentCheck.valid || !consentCheck.latestConsentId) {
      throw new HttpException(
        {
          error: {
            code: 'CONSENT_REQUIRED',
            missingDocuments: consentCheck.missingTypes,
            message: 'Personal affirmative acceptance of current Terms, AUP and Privacy Notice is mandatory before UPI QR generation.',
          },
        },
        451,
      );
    }

    // 2. If PA, verify beneficiary has an active Primary Subscription (COM-02)
    if (params.chargeType === 'PA') {
      const activePs = await this.prisma.primarySubscription.findFirst({
        where: { beneficiaryUserId: params.beneficiaryUserId, status: 'active', expiresAt: { gt: new Date() } },
      });
      if (!activePs) {
        throw new HttpException(
          { error: { code: 'ACTIVE_PS_REQUIRED_FOR_PA', message: 'Paid Association requires an active Primary Subscription.' } },
          403,
        );
      }
    }

    // 3. Idempotent reuse if same idempotencyKey already created
    const existing = await this.prisma.upiPaymentIntent.findUnique({ where: { idempotencyKey: params.idempotencyKey } });
    if (existing) {
      return { intent: existing, idempotentReplay: true };
    }

    const breakdown =
      params.chargeType === 'PS'
        ? calculatePrimarySubscriptionCharge(DEFAULT_COMMERCIAL_TARIFF)
        : calculatePaidAssociationCharge(params.months ?? 1, DEFAULT_COMMERCIAL_TARIFF);

    const amountPaise = Math.round(breakdown.grossInr * 100);
    const now = new Date();
    const expiresAt =
      params.chargeType === 'PS'
        ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
        : new Date(now.getTime() + (params.months ?? 1) * 30 * 24 * 60 * 60 * 1000);

    // Create pending entitlement + UPI QR intent atomically
    const result = await this.prisma.$transaction(async (tx) => {
      let refId: string;
      if (params.chargeType === 'PS') {
        const ps = await tx.primarySubscription.create({
          data: {
            beneficiaryUserId: params.beneficiaryUserId,
            establishmentId: params.establishmentId ?? null,
            payerType: params.payerType,
            payerUserId: params.payerUserId,
            status: 'pending',
            baseAmountInr: breakdown.baseInr,
            gstAmountInr: breakdown.gstInr ?? 0,
            grossAmountInr: breakdown.grossInr,
            startsAt: now,
            expiresAt,
          },
        });
        refId = ps.id;
      } else {
        const pa = await tx.paidAssociation.create({
          data: {
            beneficiaryUserId: params.beneficiaryUserId,
            hostEstablishmentId: params.hostEstablishmentId ?? 'host-default',
            payerEstablishmentId: params.hostEstablishmentId ?? 'host-default',
            monthsPurchased: params.months ?? 1,
            status: 'pending',
            startsAt: now,
            expiresAt,
          },
        });
        refId = pa.id;
      }

      const qr = await this.upiAdapter.createDynamicUpiQr({
        intentId: params.idempotencyKey,
        amountPaise,
        description: params.chargeType === 'PS' ? 'EV8NT Annual Primary Subscription' : 'EV8NT Paid Association',
        expiresInSeconds: 600,
      });

      const intent = await tx.upiPaymentIntent.create({
        data: {
          idempotencyKey: params.idempotencyKey,
          chargeType: params.chargeType,
          referenceEntityId: refId,
          payerUserId: params.payerUserId,
          consentEvidenceId: consentCheck.latestConsentId!,
          amountPaise,
          pspQrId: qr.pspQrId,
          status: 'pending',
        },
      });

      return { intent, qr, breakdown };
    });

    return { ...result, idempotentReplay: false };
  }

  /**
   * Idempotent UPI Webhook Settlement (LBS-R07 / LBS-R08 / P13 / P14):
   * Verifies HMAC signature, rejects duplicate UTRs safely, credits double-entry PaymentLedger,
   * activates PS/PA, issues statutory Invoice, and writes AuditLog inside ONE atomic transaction.
   */
  async reconcileUpiWebhook(params: {
    rawBody: string;
    signatureHeader: string;
    intentId: string;
    pspUtr: string;
    paidAmountPaise: number;
    payerLegalName: string;
  }) {
    if (!this.upiAdapter.verifyWebhookSignature(params.rawBody, params.signatureHeader)) {
      throw new HttpException({ error: { code: 'INVALID_WEBHOOK_SIGNATURE' } }, 401);
    }

    return this.prisma.$transaction(async (tx) => {
      const intent = await tx.upiPaymentIntent.findUnique({ where: { id: params.intentId }, include: { invoice: true } });
      if (!intent) throw new NotFoundException('PAYMENT_INTENT_NOT_FOUND');

      // Idempotent duplicate webhook replay for same UTR -> return existing verified record without double-crediting
      if (intent.status === 'verified' && intent.pspUtr === params.pspUtr) {
        return { reconciled: true, duplicateReplay: true, intent, invoice: intent.invoice };
      }
      if (intent.amountPaise !== params.paidAmountPaise) {
        await tx.upiPaymentIntent.update({ where: { id: intent.id }, data: { status: 'failed' } });
        throw new BadRequestException('AMOUNT_MISMATCH_EXCEPTION');
      }

      const verifiedIntent = await tx.upiPaymentIntent.update({
        where: { id: intent.id },
        data: { status: 'verified', pspUtr: params.pspUtr, verifiedAt: new Date() },
      });

      const taxablePaise = Math.round(intent.amountPaise / 1.18);
      const gstPaise = intent.amountPaise - taxablePaise;

      // Double-entry ledger: Cash Debit = Revenue Credit + GST Liability Credit (sum balances to 0 net)
      await tx.paymentLedger.createMany({
        data: [
          { intentId: intent.id, entryType: 'debit', accountCode: 'UPI_BANK_SETTLEMENT', amountPaise: intent.amountPaise },
          { intentId: intent.id, entryType: 'credit', accountCode: `REVENUE_${intent.chargeType}`, amountPaise: taxablePaise },
          { intentId: intent.id, entryType: 'tax', accountCode: 'GST_OUTPUT_LIABILITY', amountPaise: gstPaise },
        ],
      });

      if (intent.chargeType === 'PS') {
        await tx.primarySubscription.update({
          where: { id: intent.referenceEntityId },
          data: { status: 'active' },
        });
      } else if (intent.chargeType === 'PA') {
        await tx.paidAssociation.update({
          where: { id: intent.referenceEntityId },
          data: { status: 'active' },
        });
      }

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber: `EV8/2026-27/${Date.now()}-${intent.id.slice(0, 6).toUpperCase()}`,
          intentId: intent.id,
          chargeType: intent.chargeType,
          payerLegalName: params.payerLegalName,
          taxablePaise,
          gstPaise,
          totalPaise: intent.amountPaise,
          pdfS3Key: `invoices/${intent.id}.pdf`,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: intent.payerUserId,
          domain: 'billing',
          action: 'UPI_PAYMENT_RECONCILED',
          entityType: intent.chargeType,
          entityId: intent.referenceEntityId,
          metadata: { pspUtr: params.pspUtr, invoiceNumber: invoice.invoiceNumber },
        },
      });

      return { reconciled: true, duplicateReplay: false, intent: verifiedIntent, invoice };
    });
  }

  /** COM-04: Payer-controlled PS reassignment preserving exact original expiry */
  async reassignPrimarySubscription(psId: string, payerUserId: string, newBeneficiaryUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      const oldPs = await tx.primarySubscription.findUnique({ where: { id: psId } });
      if (!oldPs || oldPs.payerUserId !== payerUserId || oldPs.status !== 'active') {
        throw new HttpException({ error: { code: 'REASSIGNMENT_UNAUTHORIZED_OR_INACTIVE' } }, 403);
      }
      await tx.primarySubscription.update({ where: { id: oldPs.id }, data: { status: 'reassigned' } });
      const transferred = await tx.primarySubscription.create({
        data: {
          beneficiaryUserId: newBeneficiaryUserId,
          establishmentId: oldPs.establishmentId,
          payerType: oldPs.payerType,
          payerUserId: oldPs.payerUserId,
          payerEstablishmentId: oldPs.payerEstablishmentId,
          status: 'active',
          baseAmountInr: oldPs.baseAmountInr,
          gstAmountInr: oldPs.gstAmountInr,
          grossAmountInr: oldPs.grossAmountInr,
          startsAt: new Date(),
          expiresAt: oldPs.expiresAt, // Preserves EXACT original expiry
          reassignedFromId: oldPs.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: payerUserId,
          domain: 'billing',
          action: 'PS_REASSIGNED',
          entityType: 'PrimarySubscription',
          entityId: transferred.id,
          metadata: { fromId: oldPs.id, preservedExpiresAt: oldPs.expiresAt.toISOString() },
        },
      });
      return transferred;
    });
  }

  /**
   * DEV TESTING ONLY: Simulates a verified UPI payment through the exact same
   * atomic `reconcileUpiWebhook()` transaction (real Invoice, real balanced Ledger,
   * real PS/PA validity dates & entitlements). Strictly returns 404 in production.
   */
  async simulateDevPayment(intentId: string, payerLegalName?: string) {
    if (!isDevTestingMode()) {
      throw new NotFoundException('ROUTE_NOT_FOUND');
    }
    const intent = await this.prisma.upiPaymentIntent.findUnique({ where: { id: intentId } });
    if (!intent) throw new NotFoundException('PAYMENT_INTENT_NOT_FOUND');

    const res = await this.reconcileUpiWebhook({
      rawBody: JSON.stringify({ intentId, simulated: true }),
      signatureHeader: 'sbx_valid_dev_testing_sim',
      intentId: intent.id,
      pspUtr: `DEV-SIM-UTR-${Date.now()}`,
      paidAmountPaise: intent.amountPaise,
      payerLegalName: payerLegalName?.trim() || 'EV8NT Dev Tester',
    });

    return { ...res, simulatedDevPayment: true };
  }

  /**
   * DEV TESTING ONLY: Simulates an Event Guest Check-In Wallet deposit / replenishment.
   * Strictly returns 404 in production.
   */
  async simulateDevWalletTopup(eventId: string, depositInr: number, actorUserId?: string) {
    if (!isDevTestingMode()) {
      throw new NotFoundException('ROUTE_NOT_FOUND');
    }
    if (!Number.isFinite(depositInr) || depositInr <= 0) {
      throw new BadRequestException('POSITIVE_DEPOSIT_INR_REQUIRED');
    }
    const addPaise = Math.round(depositInr * 100);
    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.eventWallet.update({
        where: { eventId },
        data: { depositBalancePaise: { increment: addPaise } },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actorUserId ?? wallet.payerWorkspaceId,
          domain: 'billing',
          action: 'DEV_SIMULATED_WALLET_TOPUP',
          entityType: 'EventWallet',
          entityId: wallet.eventId,
          metadata: { depositInr, newBalancePaise: wallet.depositBalancePaise, simulatedDevPayment: true },
        },
      });
      return {
        simulatedDevPayment: true,
        eventId,
        addedInr: depositInr,
        newBalanceInr: wallet.depositBalancePaise / 100,
      };
    });
  }
}
