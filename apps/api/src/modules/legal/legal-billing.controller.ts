import { Body, Controller, Get, Headers, Inject, NotFoundException, Param, Post } from '@nestjs/common';
import {
  calculateEventGuestCheckinBilling,
  calculatePaidAssociationCharge,
  calculatePrimarySubscriptionCharge,
  DEFAULT_COMMERCIAL_TARIFF,
} from '@ev8nt/contracts';
import { LegalBillingDbService } from './legal-billing-db.service.js';
import { isDevTestingMode } from '../auth/auth-db.service.js';
import {
  DevOnlyRoute,
  PublicRoute,
  RequireAuth,
  RequireOperationalPermission,
  RequireProviderAdmin,
} from '../../common/guards/operational-permission.guard.js';

@Controller('v1')
export class LegalBillingController {
  constructor(@Inject(LegalBillingDbService) private readonly legalBillingDb: LegalBillingDbService) {}

  @PublicRoute()
  @Get('legal/active')
  getActiveLegalDocuments() {
    return this.legalBillingDb.getActiveLegalDocuments();
  }

  @RequireAuth()
  @Get('legal/check/:userId')
  checkUserLegalStatus(@Param('userId') userId: string) {
    return this.legalBillingDb.verifyCurrentRequiredConsents(userId);
  }

  @RequireProviderAdmin()
  @Post('legal/versions')
  publishLegalVersion(
    @Body()
    body: {
      docType: 'terms' | 'aup' | 'privacy' | 'guest_terms' | 'commercial';
      title: string;
      versionCode: string;
      fullTextMd: string;
      synopsisMd: string;
      fullAudioS3Key?: string;
      synopsisAudioS3Key?: string;
      publishedBy: string;
    },
  ) {
    return this.legalBillingDb.publishLegalVersion(body);
  }

  @RequireAuth()
  @Post('consents/accept')
  recordPersonalConsent(
    @Body() body: { userId: string; documentVersionIds: string[]; consentRole?: string },
  ) {
    return this.legalBillingDb.recordPersonalConsent(body.userId, body.documentVersionIds, body.consentRole);
  }

  @PublicRoute()
  @Get('billing/tariffs')
  getCurrentTariffs() {
    return {
      primarySubscription: calculatePrimarySubscriptionCharge(DEFAULT_COMMERCIAL_TARIFF),
      paidAssociationOneMonth: calculatePaidAssociationCharge(1, DEFAULT_COMMERCIAL_TARIFF),
      guestCheckinRule: {
        freeThreshold: DEFAULT_COMMERCIAL_TARIFF.guestFreeThreshold,
        perAdditionalDistinctGuestInr: DEFAULT_COMMERCIAL_TARIFF.guestPerCheckinBaseInr,
        gstRate: DEFAULT_COMMERCIAL_TARIFF.guestGstRate,
        sacCode: DEFAULT_COMMERCIAL_TARIFF.guestSacCode,
      },
    };
  }

  @RequireAuth()
  @Post('billing/upi/intent')
  createUpiIntent(
    @Body()
    body: {
      idempotencyKey: string;
      chargeType: 'PS' | 'PA';
      beneficiaryUserId: string;
      payerUserId: string;
      payerType?: 'individual' | 'organization';
      establishmentId?: string;
      hostEstablishmentId?: string;
      months?: number;
    },
  ) {
    return this.legalBillingDb.createSubscriptionUpiIntent({
      ...body,
      payerType: body.payerType ?? 'individual',
    });
  }

  @PublicRoute()
  @Post('billing/upi/webhook')
  reconcileUpiWebhook(
    @Headers('x-razorpay-signature') signatureHeader: string | undefined,
    @Body()
    body: {
      rawBody?: string;
      intentId: string;
      pspUtr: string;
      paidAmountPaise: number;
      payerLegalName: string;
    },
  ) {
    return this.legalBillingDb.reconcileUpiWebhook({
      rawBody: body.rawBody ?? JSON.stringify(body),
      signatureHeader: signatureHeader ?? '',
      intentId: body.intentId,
      pspUtr: body.pspUtr,
      paidAmountPaise: body.paidAmountPaise,
      payerLegalName: body.payerLegalName,
    });
  }

  @RequireAuth()
  @RequireOperationalPermission('workspace:manage_billing_payer')
  @Post('subscriptions/ps/:psId/reassign')
  reassignPrimarySubscription(
    @Param('psId') psId: string,
    @Body() body: { payerUserId: string; newBeneficiaryUserId: string },
  ) {
    return this.legalBillingDb.reassignPrimarySubscription(psId, body.payerUserId, body.newBeneficiaryUserId);
  }

  @RequireAuth()
  @Post('billing/event-wallet/preview')
  previewEventWallet(@Body() body: { confirmedDistinctMainCheckins: number; depositBalanceInr: number }) {
    return calculateEventGuestCheckinBilling({
      confirmedDistinctMainCheckins: body.confirmedDistinctMainCheckins,
      depositBalanceInr: body.depositBalanceInr,
    });
  }

  @PublicRoute()
  @Get('dev/mode')
  getDevModeStatus() {
    const enabled = isDevTestingMode();
    return {
      devTestingMode: enabled,
      universalOtpHint: enabled ? '1234' : null,
      simulatedPaymentsEnabled: enabled,
    };
  }

  @DevOnlyRoute()
  @Post('billing/dev/simulate-payment')
  simulateDevPayment(@Body() body: { intentId: string; payerLegalName?: string }) {
    if (!isDevTestingMode()) throw new NotFoundException('ROUTE_NOT_FOUND');
    return this.legalBillingDb.simulateDevPayment(body.intentId, body.payerLegalName);
  }

  @DevOnlyRoute()
  @Post('billing/dev/simulate-wallet-topup')
  simulateDevWalletTopup(@Body() body: { eventId: string; depositInr: number; actorUserId?: string }) {
    if (!isDevTestingMode()) throw new NotFoundException('ROUTE_NOT_FOUND');
    return this.legalBillingDb.simulateDevWalletTopup(body.eventId, body.depositInr, body.actorUserId);
  }
}
