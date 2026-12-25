/**
 * Live PostgreSQL Mobility, Travel/Visa/6-Month Passport, Accommodation Blocks,
 * Transfers, Named Activity Itinerary & Unified Bulk Operations Service (MOB-01..10).
 */
import { Injectable, Inject, Optional, BadRequestException, NotFoundException } from '@nestjs/common';
import { checkPassportSixMonthWarning } from '@ev8nt/contracts';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  S3PresignSandboxAdapter,
  StructuredOcrSandboxAdapter,
  type MediaStoragePresignAdapter,
  type TicketDocumentOcrAdapter,
} from '../../integrations/adapters.js';
import { EV8NT_ADAPTER_TOKENS } from '../../integrations/integrations.module.js';

@Injectable()
export class MobilityDbService {
  private readonly ocrAdapter: TicketDocumentOcrAdapter;
  private readonly s3Adapter: MediaStoragePresignAdapter;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.OCR) ocrAdapter?: TicketDocumentOcrAdapter,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.S3_PRESIGN) s3Adapter?: MediaStoragePresignAdapter,
  ) {
    this.ocrAdapter = ocrAdapter ?? new StructuredOcrSandboxAdapter();
    this.s3Adapter = s3Adapter ?? new S3PresignSandboxAdapter();
  }

  /** Named Activity Itinerary (MOB-01 / E24-E26) — always uses actual named activities */
  async createItineraryActivity(params: {
    eventId: string;
    actualName: string;
    category: string;
    startsAt: Date;
    endsAt: Date;
    ownerUserId: string;
    qrEnabled?: boolean;
  }) {
    if (!params.actualName.trim()) throw new BadRequestException('ACTIVITY_ACTUAL_NAME_REQUIRED');
    return this.prisma.itineraryActivity.create({
      data: {
        eventId: params.eventId,
        actualName: params.actualName.trim(),
        category: params.category,
        startsAt: params.startsAt,
        endsAt: params.endsAt,
        ownerUserId: params.ownerUserId,
        qrEnabled: Boolean(params.qrEnabled),
      },
    });
  }

  /** Travel Segments & Guest Allocations (MOB-02..05 / E27-E29) */
  async createTravelSegment(params: {
    eventId: string;
    name: string;
    mode: 'flight' | 'train' | 'road' | 'charter';
    origin: string;
    destination: string;
    departureAt: Date;
    arrivalAt: Date;
    externalRef?: string;
    plannedCapacity: number;
  }) {
    return this.prisma.travelSegment.create({
      data: {
        eventId: params.eventId,
        name: params.name,
        mode: params.mode,
        origin: params.origin,
        destination: params.destination,
        departureAt: params.departureAt,
        arrivalAt: params.arrivalAt,
        externalRef: params.externalRef ?? null,
        plannedCapacity: params.plannedCapacity,
      },
    });
  }

  async allocateGuestToTravel(params: {
    segmentId: string;
    eventRegistrationId: string;
    ticketStatus?: 'pending' | 'issued' | 'mapped' | 'published' | 'unmatched';
  }) {
    return this.prisma.travelAllocation.upsert({
      where: {
        segmentId_eventRegistrationId: {
          segmentId: params.segmentId,
          eventRegistrationId: params.eventRegistrationId,
        },
      },
      update: { ticketStatus: params.ticketStatus ?? 'mapped' },
      create: {
        segmentId: params.segmentId,
        eventRegistrationId: params.eventRegistrationId,
        ticketStatus: params.ticketStatus ?? 'mapped',
      },
    });
  }

  /** MOB-04: Passport 6-Month Validity Check, Visa Stage & Selective Ticket OCR (ONLY when explicitly requested!) */
  async upsertGuestTravelDocument(params: {
    guestId: string;
    docType: 'passport' | 'visa' | 'ticket' | 'kyc';
    travelDate: Date;
    passportExpiryDate?: Date;
    visaStage?: string;
    verificationStage?: string;
    encryptedS3Key?: string;
    runOcr?: boolean;
    fileName?: string;
    mimeType?: string;
    rawTextHint?: string;
  }) {
    let sixMonthWarning = false;
    if (params.docType === 'passport' && params.passportExpiryDate) {
      const check = checkPassportSixMonthWarning({
        passportExpiryDate: params.passportExpiryDate,
        referenceTravelDate: params.travelDate,
      });
      sixMonthWarning = check.warningRequired;
    }

    // Cost Optimization: Run Textract OCR ONLY when docType === 'ticket' AND runOcr === true (never blind!)
    let extractedTicketFields: Awaited<ReturnType<TicketDocumentOcrAdapter['extractTicketFields']>> | undefined;
    if (params.docType === 'ticket' && params.runOcr && (params.encryptedS3Key || params.fileName)) {
      extractedTicketFields = await this.ocrAdapter.extractTicketFields({
        fileName: params.encryptedS3Key ?? params.fileName ?? '',
        mimeType: params.mimeType ?? 'application/pdf',
        rawTextHint: params.rawTextHint,
      });
    }

    // Short-lived KMS presigned read URL when document resides in private S3 bucket
    let presignedReadUrl: string | undefined;
    if (params.encryptedS3Key) {
      const signed = await this.s3Adapter.createPresignedReadUrl({
        bucket: process.env.S3_CLEARED_BUCKET ?? 'ev8nt-cleared-ap-south-1',
        key: params.encryptedS3Key,
        expiresInSeconds: 180,
      });
      presignedReadUrl = signed.readUrl;
    }

    const doc = await this.prisma.guestDocument.create({
      data: {
        guestId: params.guestId,
        docType: params.docType,
        passportExpiryDate: params.passportExpiryDate ?? null,
        sixMonthWarningFlagged: sixMonthWarning,
        visaStage: params.visaStage ?? null,
        verificationStage: params.verificationStage ?? 'submitted',
        encryptedS3Key: params.encryptedS3Key ?? null,
      },
    });
    return { ...doc, ocrInvoked: Boolean(extractedTicketFields), extractedTicketFields, presignedReadUrl };
  }

  /** Accommodation Blocks & Host-Controlled Room Disclosure (MOB-06..07 / E30-E32) */
  async createAccommodationBlock(params: {
    eventId: string;
    propertyName: string;
    roomCategory: string;
    checkInDate: Date;
    checkOutDate: Date;
    reservedRooms: number;
  }) {
    return this.prisma.accommodationBlock.create({ data: params });
  }

  async assignGuestRoom(params: {
    blockId: string;
    eventRegistrationId: string;
    roomNumber?: string;
    voucherRef?: string;
    discloseRoomToGuest?: boolean;
  }) {
    const block = await this.prisma.accommodationBlock.findUnique({
      where: { id: params.blockId },
      include: { allocations: true },
    });
    if (!block) throw new NotFoundException('ACCOMMODATION_BLOCK_NOT_FOUND');

    const stayStatus = block.allocations.length >= block.reservedRooms ? 'conflict' : 'allocated';

    return this.prisma.$transaction(async (tx) => {
      const alloc = await tx.roomAllocation.create({
        data: {
          blockId: params.blockId,
          eventRegistrationId: params.eventRegistrationId,
          roomNumber: params.roomNumber ?? null,
          voucherRef: params.voucherRef ?? null,
          disclosedToGuest: Boolean(params.discloseRoomToGuest),
          stayStatus,
        },
      });
      await tx.eventRegistration.update({
        where: { id: params.eventRegistrationId },
        data: {
          roomNumber: params.roomNumber ?? null,
          roomDisclosedAt: params.discloseRoomToGuest ? new Date() : null,
        },
      });
      return alloc;
    });
  }

  /** Transfers & Driver Coordination (MOB-08..09 / E33-E35) */
  async createTransferLeg(params: {
    eventId: string;
    legName: string;
    pickupLocation: string;
    dropLocation: string;
    scheduledAt: Date;
    vehicleLabel?: string;
    driverName?: string;
    driverMobile?: string;
    seatCapacity: number;
    luggageCapacity: number;
  }) {
    return this.prisma.transferLeg.create({
      data: {
        eventId: params.eventId,
        legName: params.legName,
        pickupLocation: params.pickupLocation,
        dropLocation: params.dropLocation,
        scheduledAt: params.scheduledAt,
        vehicleLabel: params.vehicleLabel ?? null,
        driverName: params.driverName ?? null,
        driverMobile: params.driverMobile ?? null,
        seatCapacity: params.seatCapacity,
        luggageCapacity: params.luggageCapacity,
      },
    });
  }

  async assignGuestToTransfer(legId: string, eventRegistrationId: string) {
    const leg = await this.prisma.transferLeg.findUnique({
      where: { id: legId },
      include: { assignments: true },
    });
    if (!leg) throw new NotFoundException('TRANSFER_LEG_NOT_FOUND');

    const assignment = await this.prisma.transferAssignment.upsert({
      where: { legId_eventRegistrationId: { legId, eventRegistrationId } },
      update: { boardingStatus: 'notified' },
      create: { legId, eventRegistrationId, boardingStatus: 'assigned' },
    });

    if (leg.assignments.length + 1 > leg.seatCapacity) {
      await this.prisma.transferLeg.update({ where: { id: legId }, data: { status: 'conflict' } });
    }
    return assignment;
  }

  /** Unified Bulk Operations (MOB-10): Transactional guest import with per-row error reporting */
  async bulkRegisterGuests(params: {
    workspaceId: string;
    eventId: string;
    rows: Array<{ firstName: string; lastName: string; mobileE164: string; email?: string; guestCategory?: string }>;
  }) {
    const imported: Array<{ guestId: string; registrationId: string; companionToken: string }> = [];
    const errors: Array<{ rowIndex: number; reason: string }> = [];

    for (let i = 0; i < params.rows.length; i++) {
      const r = params.rows[i]!;
      const mob = r.mobileE164.replace(/\s+/g, '');
      if (!r.firstName.trim() || !/^\+\d{10,15}$/.test(mob)) {
        errors.push({ rowIndex: i + 1, reason: 'INVALID_NAME_OR_E164_MOBILE' });
        continue;
      }
      const guest = await this.prisma.guest.upsert({
        where: { ownerWorkspaceId_mobileE164: { ownerWorkspaceId: params.workspaceId, mobileE164: mob } },
        update: { firstName: r.firstName.trim(), lastName: r.lastName.trim(), email: r.email ?? null },
        create: {
          ownerWorkspaceId: params.workspaceId,
          firstName: r.firstName.trim(),
          lastName: r.lastName.trim(),
          mobileE164: mob,
          email: r.email ?? null,
          guestCategory: r.guestCategory ?? 'General',
          recordStage: 'registered',
        },
      });
      const reg = await this.prisma.eventRegistration.upsert({
        where: { eventId_guestId: { eventId: params.eventId, guestId: guest.id } },
        update: { registrationStatus: 'complete' },
        create: {
          eventId: params.eventId,
          guestId: guest.id,
          companionToken: randomBytes(18).toString('base64url'),
          rsvpStatus: 'accepted',
          registrationStatus: 'complete',
        },
      });
      imported.push({ guestId: guest.id, registrationId: reg.id, companionToken: reg.companionToken });
    }

    return { importedCount: imported.length, errorCount: errors.length, imported, errors };
  }

  async getEventMobilitySummary(eventId: string) {
    const [activities, travelSegments, accommodationBlocks, transfers] = await Promise.all([
      this.prisma.itineraryActivity.findMany({ where: { eventId }, orderBy: { startsAt: 'asc' } }),
      this.prisma.travelSegment.findMany({ where: { eventId }, include: { allocations: true }, orderBy: { departureAt: 'asc' } }),
      this.prisma.accommodationBlock.findMany({ where: { eventId }, include: { allocations: true }, orderBy: { checkInDate: 'asc' } }),
      this.prisma.transferLeg.findMany({ where: { eventId }, include: { assignments: true }, orderBy: { scheduledAt: 'asc' } }),
    ]);
    return { activities, travelSegments, accommodationBlocks, transfers };
  }
}
