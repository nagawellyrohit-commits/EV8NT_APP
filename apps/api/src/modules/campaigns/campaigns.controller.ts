import { Body, Controller, Get, Inject, Param, Patch, Post } from '@nestjs/common';
import { CampaignsDbService } from './campaigns-db.service.js';

@Controller('v1/campaigns')
export class CampaignsController {
  constructor(@Inject(CampaignsDbService) private readonly campaignsDb: CampaignsDbService) {}

  @Get('workspace/:workspaceId')
  listWorkspaceCampaigns(@Param('workspaceId') workspaceId: string) {
    return this.campaignsDb.listWorkspaceCampaignsAndTemplates(workspaceId);
  }

  @Post('templates')
  createTemplate(
    @Body()
    body: {
      workspaceId: string;
      channelType: 'whatsapp' | 'email';
      name: string;
      subject?: string;
      bodyContent: string;
      isHtml?: boolean;
      metaApprovalStatus?: 'not_applicable' | 'pending' | 'approved' | 'rejected';
    },
  ) {
    return this.campaignsDb.createTemplate(body);
  }

  @Post()
  createAndDispatch(
    @Body()
    body: {
      workspaceId: string;
      eventId?: string;
      channelId: string;
      templateId: string;
      name: string;
      audienceType: 'static' | 'dynamic';
      triggerType?: 'manual' | 'scheduled' | 'rsvp_confirmed' | 'checkin_completed';
      scheduledAt?: string;
      staticRecipients?: string[];
      appPublicBaseUrl?: string;
    },
  ) {
    return this.campaignsDb.createAndDispatchCampaign({
      ...body,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
    });
  }

  @Patch('logs/:logId/status')
  updateRecipientStatus(
    @Param('logId') logId: string,
    @Body() body: { deliveryStatus: 'sent' | 'delivered' | 'read' | 'clicked' | 'replied' | 'failed'; failureReason?: string },
  ) {
    return this.campaignsDb.recordRecipientStatus(logId, body.deliveryStatus, body.failureReason);
  }
}
