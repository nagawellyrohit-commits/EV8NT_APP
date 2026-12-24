import { BadRequestException, Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { OperationsDbService } from './operations-db.service.js';

@Controller('v1')
export class OperationsController {
  constructor(@Inject(OperationsDbService) private readonly opsDb: OperationsDbService) {}

  @Get('events/:eventId')
  getWorkspaceScopedEvent(
    @Param('eventId') eventId: string,
    @Headers('x-ev8nt-workspace-id') callerWorkspaceId?: string,
  ) {
    if (!callerWorkspaceId) throw new BadRequestException('WORKSPACE_SCOPE_HEADER_REQUIRED');
    return this.opsDb.getWorkspaceScopedEvent(eventId, callerWorkspaceId);
  }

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

  @Get('companion/:token')
  getGuestCompanion(@Param('token') token: string) {
    return this.opsDb.getGuestCompanionByToken(token);
  }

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

  @Post('surveys/:surveyId/responses')
  submitSurveyResponse(
    @Param('surveyId') surveyId: string,
    @Body() body: { respondentUserId?: string | null; answers: Record<string, unknown> },
  ) {
    return this.opsDb.submitSurveyResponse(surveyId, body.respondentUserId ?? null, body.answers);
  }
}
