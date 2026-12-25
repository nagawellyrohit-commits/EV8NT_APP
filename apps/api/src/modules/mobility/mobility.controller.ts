import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { RequireAuth, RequireOperationalPermission } from '../../common/guards/operational-permission.guard.js';
import { MobilityDbService } from './mobility-db.service.js';

@RequireAuth()
@Controller('v1/mobility')
export class MobilityController {
  constructor(@Inject(MobilityDbService) private readonly mobilityDb: MobilityDbService) {}

  @RequireOperationalPermission('itinerary:manage_activities')
  @Get('events/:eventId')
  getEventMobility(@Param('eventId') eventId: string) {
    return this.mobilityDb.getEventMobilitySummary(eventId);
  }

  @RequireOperationalPermission('itinerary:manage_activities')
  @Post('events/:eventId/activities')
  createActivity(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      actualName: string;
      category: string;
      startsAt: string;
      endsAt: string;
      ownerUserId: string;
      qrEnabled?: boolean;
    },
  ) {
    return this.mobilityDb.createItineraryActivity({
      eventId,
      ...body,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
    });
  }

  @RequireOperationalPermission('travel:manage_segments_pnr')
  @Post('events/:eventId/travel-segments')
  createTravelSegment(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      name: string;
      mode: 'flight' | 'train' | 'road' | 'charter';
      origin: string;
      destination: string;
      departureAt: string;
      arrivalAt: string;
      externalRef?: string;
      plannedCapacity: number;
    },
  ) {
    return this.mobilityDb.createTravelSegment({
      eventId,
      ...body,
      departureAt: new Date(body.departureAt),
      arrivalAt: new Date(body.arrivalAt),
    });
  }

  @RequireOperationalPermission('travel:manage_segments_pnr')
  @Post('travel-segments/:segmentId/allocate')
  allocateTravel(
    @Param('segmentId') segmentId: string,
    @Body() body: { eventRegistrationId: string; ticketStatus?: 'pending' | 'issued' | 'mapped' | 'published' | 'unmatched' },
  ) {
    return this.mobilityDb.allocateGuestToTravel({ segmentId, ...body });
  }

  @RequireOperationalPermission('travel:verify_docs_visa')
  @Post('guests/:guestId/documents')
  upsertDocument(
    @Param('guestId') guestId: string,
    @Body()
    body: {
      docType: 'passport' | 'visa' | 'ticket' | 'kyc';
      travelDate: string;
      passportExpiryDate?: string;
      visaStage?: string;
      verificationStage?: string;
      encryptedS3Key?: string;
      runOcr?: boolean;
      fileName?: string;
      mimeType?: string;
      rawTextHint?: string;
    },
  ) {
    return this.mobilityDb.upsertGuestTravelDocument({
      guestId,
      docType: body.docType,
      travelDate: new Date(body.travelDate),
      passportExpiryDate: body.passportExpiryDate ? new Date(body.passportExpiryDate) : undefined,
      visaStage: body.visaStage,
      verificationStage: body.verificationStage,
      encryptedS3Key: body.encryptedS3Key,
      runOcr: body.runOcr,
      fileName: body.fileName,
      mimeType: body.mimeType,
      rawTextHint: body.rawTextHint,
    });
  }

  @RequireOperationalPermission('accommodation:manage_blocks_allocation')
  @Post('events/:eventId/accommodation-blocks')
  createBlock(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      propertyName: string;
      roomCategory: string;
      checkInDate: string;
      checkOutDate: string;
      reservedRooms: number;
    },
  ) {
    return this.mobilityDb.createAccommodationBlock({
      eventId,
      ...body,
      checkInDate: new Date(body.checkInDate),
      checkOutDate: new Date(body.checkOutDate),
    });
  }

  @RequireOperationalPermission('accommodation:manage_blocks_allocation')
  @Post('accommodation-blocks/:blockId/assign')
  assignRoom(
    @Param('blockId') blockId: string,
    @Body() body: { eventRegistrationId: string; roomNumber?: string; voucherRef?: string; discloseRoomToGuest?: boolean },
  ) {
    return this.mobilityDb.assignGuestRoom({ blockId, ...body });
  }

  @RequireOperationalPermission('transport:manage_vehicles_drivers')
  @Post('events/:eventId/transfers')
  createTransfer(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      legName: string;
      pickupLocation: string;
      dropLocation: string;
      scheduledAt: string;
      vehicleLabel?: string;
      driverName?: string;
      driverMobile?: string;
      seatCapacity: number;
      luggageCapacity: number;
    },
  ) {
    return this.mobilityDb.createTransferLeg({
      eventId,
      ...body,
      scheduledAt: new Date(body.scheduledAt),
    });
  }

  @RequireOperationalPermission('transport:manage_vehicles_drivers')
  @Post('transfers/:legId/assign')
  assignTransfer(@Param('legId') legId: string, @Body() body: { eventRegistrationId: string }) {
    return this.mobilityDb.assignGuestToTransfer(legId, body.eventRegistrationId);
  }

  @RequireOperationalPermission('bulk_ops:execute_bulk_imports')
  @Post('events/:eventId/bulk-guests')
  bulkRegisterGuests(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      workspaceId: string;
      rows: Array<{ firstName: string; lastName: string; mobileE164: string; email?: string; guestCategory?: string }>;
    },
  ) {
    return this.mobilityDb.bulkRegisterGuests({ eventId, ...body });
  }
}
