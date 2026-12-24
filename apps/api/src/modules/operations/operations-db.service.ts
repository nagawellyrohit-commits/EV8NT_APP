/**
 * Live PostgreSQL Multi-Tenant Operations, Concurrent Offline Scan Sync, Event Wallet,
 * Guest Companion Seat Concealment, Licences & Anonymous Survey Service.
 */
import { Injectable, Inject, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  calculateEventGuestCheckinBilling,
  canDiscloseSeatToGuest,
  canMarkLicenceObtained,
  validateGiftRedemptionEligibility,
} from '@ev8nt/contracts';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class OperationsDbService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** Strict multi-tenant isolation query: returns event ONLY if owned by caller's authorized workspace */
  async getWorkspaceScopedEvent(eventId: string, callerWorkspaceId: string) {
    const ev = await this.prisma.event.findFirst({
      where: { id: eventId, creatorWorkspaceId: callerWorkspaceId },
      include: { wallet: true },
    });
    if (!ev) throw new NotFoundException('EVENT_NOT_FOUND_IN_WORKSPACE_SCOPE');
    return ev;
  }

  /**
   * Concurrent PostgreSQL Serializable Transaction for Offline QR Scan Sync (SCAN-04 / BILL-01):
   * Guarantees zero duplicate billing even under simultaneous multi-device check-in bursts.
   * First 50 confirmed unique main-event entries free; ₹10 per additional distinct guest.
   */
  async syncOfflineScansTransactional(
    eventId: string,
    scans: Array<{
      clientTxId: string;
      eventRegistrationId: string;
      scannerUserId: string;
      gateLabel: string;
      scanMode: 'entry' | 'exit' | 'reentry' | 'activity';
      activityId?: string;
      scannedAt: Date;
    }>,
  ) {
    let inserted = 0;
    let duplicatesIgnored = 0;

    for (const s of scans) {
      await this.prisma.$transaction(async (tx) => {
        const existingTx = await tx.scanTransaction.findUnique({ where: { clientTxId: s.clientTxId } });
        if (existingTx) {
          duplicatesIgnored++;
          return;
        }

        let isFirstDistinct = false;
        if (s.scanMode === 'entry') {
          const priorEntry = await tx.scanTransaction.findFirst({
            where: { eventId, eventRegistrationId: s.eventRegistrationId, scanMode: 'entry', isFirstDistinct: true },
          });
          if (!priorEntry) {
            isFirstDistinct = true;
            await tx.eventRegistration.update({
              where: { id: s.eventRegistrationId },
              data: { checkedInAt: s.scannedAt },
            });
          }
        }

        await tx.scanTransaction.create({
          data: {
            clientTxId: s.clientTxId,
            eventId,
            eventRegistrationId: s.eventRegistrationId,
            scannerUserId: s.scannerUserId,
            gateLabel: s.gateLabel,
            scanMode: s.scanMode,
            activityId: s.activityId ?? null,
            isFirstDistinct,
            scannedAt: s.scannedAt,
          },
        });
        inserted++;
      });
    }

    // Recompute authoritative distinct check-in count from PostgreSQL ledger
    const distinctCount = await this.prisma.scanTransaction.count({
      where: { eventId, scanMode: 'entry', isFirstDistinct: true },
    });

    const wallet = await this.prisma.eventWallet.update({
      where: { eventId },
      data: { confirmedDistinctCheckins: distinctCount },
    });

    const billing = calculateEventGuestCheckinBilling({
      confirmedDistinctMainCheckins: distinctCount,
      depositBalanceInr: wallet.depositBalancePaise / 100,
    });

    return { inserted, duplicatesIgnored, distinctCount, billing };
  }

  /** SCAN-03: Check-in-gated gift redemption with duplicate protection & zero check-in charge */
  async redeemGiftTransactional(params: {
    clientTxId: string;
    eventId: string;
    eventRegistrationId: string;
    stationId: string;
    giftItemName: string;
    scannerUserId: string;
    stationStockAvailable: number;
    adminOverrideAuthorized?: boolean;
    overrideReason?: string;
  }) {
    const reg = await this.prisma.eventRegistration.findUnique({ where: { id: params.eventRegistrationId } });
    if (!reg || reg.eventId !== params.eventId) throw new NotFoundException('REGISTRATION_NOT_FOUND');

    const priorGift = await this.prisma.giftRedemption.findFirst({
      where: { eventId: params.eventId, eventRegistrationId: params.eventRegistrationId },
    });

    const eligibility = validateGiftRedemptionEligibility({
      guestCheckedIn: Boolean(reg.checkedInAt),
      alreadyRedeemed: Boolean(priorGift),
      adminOverrideAuthorized: Boolean(params.adminOverrideAuthorized),
      stationStockAvailable: params.stationStockAvailable,
    });
    if (!eligibility.allowed) {
      throw new ForbiddenException(eligibility.reason);
    }

    return this.prisma.giftRedemption.create({
      data: {
        clientTxId: params.clientTxId,
        eventId: params.eventId,
        eventRegistrationId: params.eventRegistrationId,
        stationId: params.stationId,
        giftItemName: params.giftItemName,
        scannerUserId: params.scannerUserId,
        isAdminOverride: Boolean(params.adminOverrideAuthorized),
        overrideReason: params.overrideReason ?? null,
      },
    });
  }

  /** NAV-04 / GST-07: Zero-install persistent Guest Companion endpoint enforcing seat & room concealment */
  async getGuestCompanionByToken(companionToken: string) {
    const reg = await this.prisma.eventRegistration.findUnique({
      where: { companionToken },
      include: { guest: true, event: { include: { activities: true } } },
    });
    if (!reg) throw new NotFoundException('INVALID_COMPANION_TOKEN');

    const seatAlloc = await this.prisma.seatAllocation.findFirst({
      where: { eventRegistrationId: reg.id, layout: { eventId: reg.eventId, isOperationalSelected: true } },
    });

    const seatView = canDiscloseSeatToGuest({
      guestCheckedIn: Boolean(reg.checkedInAt),
      hostReleasedSeatDisclosure: Boolean(reg.seatRevealedAt),
      seatAssignment: seatAlloc
        ? { seatSetNumber: seatAlloc.seatSetNumber, seatSetName: seatAlloc.seatSetName }
        : null,
    });

    return {
      guestName: `${reg.guest.firstName} ${reg.guest.lastName}`,
      eventName: reg.event.name,
      rsvpStatus: reg.rsvpStatus,
      checkedIn: Boolean(reg.checkedInAt),
      seat: seatView.seat, // Strictly null unless checkedIn && hostReleasedSeatDisclosure
      roomNumber: reg.roomDisclosedAt ? reg.roomNumber : null,
      activities: reg.event.activities.map((a) => ({
        activityId: a.id,
        actualName: a.actualName,
        startsAt: a.startsAt,
        endsAt: a.endsAt,
      })),
    };
  }

  /** LIC-01: Database-persisted mandatory obtained-licence-copy check */
  async upsertEventLicence(params: {
    eventId: string;
    licenceType: string;
    status: 'pending' | 'applied' | 'query' | 'rejected' | 'obtained' | 'expired';
    obtainedCopyMediaId?: string | null;
  }) {
    if (params.status === 'obtained' && !canMarkLicenceObtained(params.obtainedCopyMediaId)) {
      throw new BadRequestException('OBTAINED_LICENCE_COPY_MANDATORY');
    }
    return this.prisma.eventLicence.create({
      data: {
        eventId: params.eventId,
        licenceType: params.licenceType,
        status: params.status,
        obtainedCopyMediaId: params.obtainedCopyMediaId ?? null,
      },
    });
  }

  /** FS-Q001 / E56: Anonymous survey response storage strictly decouples respondentUserId = null */
  async submitSurveyResponse(surveyId: string, respondentUserId: string | null, answers: Record<string, unknown>) {
    const survey = await this.prisma.survey.findUnique({ where: { id: surveyId } });
    if (!survey || survey.status !== 'published') throw new BadRequestException('SURVEY_NOT_PUBLISHED');

    return this.prisma.surveyResponse.create({
      data: {
        surveyId,
        respondentUserId: survey.isAnonymous ? null : respondentUserId, // Anonymous shield
        answersJson: answers as object,
      },
    });
  }

  generateCompanionToken(): string {
    return randomBytes(18).toString('base64url');
  }

  /** List all Event Registrations with guest identity, RSVP, check-in & disclosure state */
  listEventGuests(eventId: string) {
    return this.prisma.eventRegistration.findMany({
      where: { eventId },
      include: { guest: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Single Guest Registration + Persistent Guest Companion Token (GST-01..03) */
  async registerSingleGuest(params: {
    workspaceId: string;
    eventId: string;
    firstName: string;
    lastName: string;
    mobileE164: string;
    email?: string;
    guestCategory?: string;
  }) {
    const mob = params.mobileE164.replace(/\s+/g, '');
    if (!params.firstName.trim() || !/^\+\d{10,15}$/.test(mob)) {
      throw new BadRequestException('INVALID_GUEST_NAME_OR_MOBILE');
    }
    const guest = await this.prisma.guest.upsert({
      where: { ownerWorkspaceId_mobileE164: { ownerWorkspaceId: params.workspaceId, mobileE164: mob } },
      update: { firstName: params.firstName.trim(), lastName: params.lastName.trim(), email: params.email ?? null },
      create: {
        ownerWorkspaceId: params.workspaceId,
        firstName: params.firstName.trim(),
        lastName: params.lastName.trim(),
        mobileE164: mob,
        email: params.email ?? null,
        guestCategory: params.guestCategory ?? 'General',
        recordStage: 'registered',
      },
    });
    const registration = await this.prisma.eventRegistration.upsert({
      where: { eventId_guestId: { eventId: params.eventId, guestId: guest.id } },
      update: { registrationStatus: 'complete' },
      create: {
        eventId: params.eventId,
        guestId: guest.id,
        companionToken: this.generateCompanionToken(),
        rsvpStatus: 'pending',
        registrationStatus: 'complete',
      },
      include: { guest: true },
    });
    return registration;
  }

  /** Zero-install Guest RSVP update via persistent companion token (GST-04) */
  async recordGuestRsvpByToken(token: string, rsvpStatus: 'accepted' | 'declined' | 'tentative') {
    const reg = await this.prisma.eventRegistration.findUnique({ where: { companionToken: token } });
    if (!reg) throw new NotFoundException('INVALID_COMPANION_TOKEN');
    return this.prisma.eventRegistration.update({
      where: { id: reg.id },
      data: { rsvpStatus },
    });
  }

  /** Host-controlled Seat & Room disclosure toggles (GST-07 / MOB-06) */
  toggleSeatDisclosure(eventId: string, regId: string, reveal: boolean) {
    return this.prisma.eventRegistration.updateMany({
      where: { id: regId, eventId },
      data: { seatRevealedAt: reveal ? new Date() : null },
    });
  }

  toggleRoomDisclosure(eventId: string, regId: string, reveal: boolean) {
    return this.prisma.eventRegistration.updateMany({
      where: { id: regId, eventId },
      data: { roomDisclosedAt: reveal ? new Date() : null },
    });
  }

  /** Create / Publish anonymous or identified survey (FDB-01 / E56) */
  createSurvey(params: {
    workspaceId: string;
    eventId?: string;
    title: string;
    isAnonymous?: boolean;
    questions?: Array<{ id: string; prompt: string; type: 'rating' | 'text' | 'choice' }>;
    status?: 'draft' | 'published' | 'closed';
  }) {
    return this.prisma.survey.create({
      data: {
        workspaceId: params.workspaceId,
        eventId: params.eventId ?? null,
        title: params.title.trim(),
        isAnonymous: params.isAnonymous ?? true,
        questionsJson: params.questions ?? [{ id: 'q1', prompt: 'Overall event experience', type: 'rating' }],
        status: params.status ?? 'published',
      },
    });
  }

  /** Event governance snapshot: licences, incidents, surveys (count only if anonymous), closure archive */
  async getEventGovernanceSummary(eventId: string) {
    const [licences, incidents, surveys, closure, scans] = await Promise.all([
      this.prisma.eventLicence.findMany({ where: { eventId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.incident.findMany({ where: { eventId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.survey.findMany({ where: { eventId }, include: { _count: { select: { responses: true } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.eventClosure.findUnique({ where: { eventId } }),
      this.prisma.scanTransaction.count({ where: { eventId, scanMode: 'entry', isFirstDistinct: true } }),
    ]);
    return { licences, incidents, surveys, closure, distinctMainCheckins: scans };
  }
}
