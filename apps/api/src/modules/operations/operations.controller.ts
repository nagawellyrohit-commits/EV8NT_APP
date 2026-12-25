import { BadRequestException, Body, Controller, Get, Headers, Inject, Param, Patch, Post } from '@nestjs/common';
import { PublicRoute, RequireAuth, RequireOperationalPermission } from '../../common/guards/operational-permission.guard.js';
import { OperationsDbService } from './operations-db.service.js';

@Controller('v1')
export class OperationsController {
  constructor(@Inject(OperationsDbService) private readonly opsDb: OperationsDbService) {}

  @RequireAuth()
  @RequireOperationalPermission('guests:view_directory')
  @Get('events/:eventId/guests')
  listEventGuests(@Param('eventId') eventId: string) {
    return this.opsDb.listEventGuests(eventId);
  }

  @RequireAuth()
  @RequireOperationalPermission('guests:acquire_import')
  @Post('events/:eventId/guests')
  registerGuest(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      workspaceId: string;
      firstName: string;
      lastName: string;
      mobileE164: string;
      email?: string;
      guestCategory?: string;
    },
  ) {
    return this.opsDb.registerSingleGuest({ eventId, ...body });
  }

  @PublicRoute()
  @Post('companion/:token/rsvp')
  recordRsvp(@Param('token') token: string, @Body() body: { rsvpStatus: 'accepted' | 'declined' | 'tentative' }) {
    return this.opsDb.recordGuestRsvpByToken(token, body.rsvpStatus);
  }

  @RequireAuth()
  @RequireOperationalPermission('venue:control_guest_seat_reveal')
  @Patch('events/:eventId/registrations/:regId/seat-disclosure')
  toggleSeatDisclosure(@Param('eventId') eventId: string, @Param('regId') regId: string, @Body() body: { reveal: boolean }) {
    return this.opsDb.toggleSeatDisclosure(eventId, regId, body.reveal);
  }

  @RequireAuth()
  @RequireOperationalPermission('accommodation:release_room_numbers')
  @Patch('events/:eventId/registrations/:regId/room-disclosure')
  toggleRoomDisclosure(@Param('eventId') eventId: string, @Param('regId') regId: string, @Body() body: { reveal: boolean }) {
    return this.opsDb.toggleRoomDisclosure(eventId, regId, body.reveal);
  }

  @RequireAuth()
  @RequireOperationalPermission('governance:manage_surveys')
  @Post('events/:eventId/surveys')
  createSurvey(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      workspaceId: string;
      title: string;
      isAnonymous?: boolean;
      questions?: Array<{ id: string; prompt: string; type: 'rating' | 'text' | 'choice' }>;
      status?: 'draft' | 'published' | 'closed';
    },
  ) {
    return this.opsDb.createSurvey({ eventId, ...body });
  }

  @RequireAuth()
  @RequireOperationalPermission('governance:manage_licences')
  @Get('events/:eventId/governance')
  getEventGovernance(@Param('eventId') eventId: string) {
    return this.opsDb.getEventGovernanceSummary(eventId);
  }

  @RequireAuth()
  @RequireOperationalPermission('events:view')
  @Get('events/:eventId')
  getWorkspaceScopedEvent(
    @Param('eventId') eventId: string,
    @Headers('x-ev8nt-workspace-id') callerWorkspaceId?: string,
  ) {
    if (!callerWorkspaceId) throw new BadRequestException('WORKSPACE_SCOPE_HEADER_REQUIRED');
    return this.opsDb.getWorkspaceScopedEvent(eventId, callerWorkspaceId);
  }

  @RequireAuth()
  @RequireOperationalPermission('scanning:scan_entry_exit')
  @Post('events/:eventId/scans/sync')
  syncOfflineScans(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      scans: Array<{
        clientTxId: string;
        eventRegistrationId: string;
        scannerUserId: string;
        gateLabel: string;
        scanMode: 'entry' | 'exit' | 'reentry' | 'activity';
        activityId?: string;
        scannedAt: string;
      }>;
    },
  ) {
    return this.opsDb.syncOfflineScansTransactional(
      eventId,
      body.scans.map((s) => ({ ...s, scannedAt: new Date(s.scannedAt) })),
    );
  }

  @RequireAuth()
  @RequireOperationalPermission('scanning:scan_gift')
  @Post('events/:eventId/gifts/redeem')
  redeemGift(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      clientTxId: string;
      eventRegistrationId: string;
      stationId: string;
      giftItemName: string;
      scannerUserId: string;
      stationStockAvailable: number;
      adminOverrideAuthorized?: boolean;
      overrideReason?: string;
    },
  ) {
    return this.opsDb.redeemGiftTransactional({ eventId, ...body });
  }

  @PublicRoute()
  @Get('companion/:token')
  getGuestCompanion(@Param('token') token: string) {
    return this.opsDb.getGuestCompanionByToken(token);
  }

  @RequireAuth()
  @RequireOperationalPermission('governance:manage_licences')
  @Post('events/:eventId/licences')
  upsertLicence(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      licenceType: string;
      status: 'pending' | 'applied' | 'query' | 'rejected' | 'obtained' | 'expired';
      obtainedCopyMediaId?: string | null;
    },
  ) {
    return this.opsDb.upsertEventLicence({ eventId, ...body });
  }

  @PublicRoute()
  @Post('surveys/:surveyId/responses')
  submitSurveyResponse(
    @Param('surveyId') surveyId: string,
    @Body() body: { respondentUserId?: string | null; answers: Record<string, unknown> },
  ) {
    return this.opsDb.submitSurveyResponse(surveyId, body.respondentUserId ?? null, body.answers);
  }
}
