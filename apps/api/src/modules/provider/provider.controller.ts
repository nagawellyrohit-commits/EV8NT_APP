import { Body, Controller, Get, Inject, Param, Patch, Post } from '@nestjs/common';
import { RequireAuth, RequireProviderAdmin } from '../../common/guards/operational-permission.guard.js';
import { ProviderDbService } from './provider-db.service.js';

@Controller('v1/provider')
export class ProviderController {
  constructor(@Inject(ProviderDbService) private readonly providerDb: ProviderDbService) {}

  @RequireProviderAdmin()
  @Get('overview')
  getGovernanceOverview() {
    return this.providerDb.getGovernanceSnapshot();
  }

  @RequireAuth()
  @Post('support-tickets')
  createSupportTicket(
    @Body()
    body: {
      reporterUserId: string;
      category: 'billing_dispute' | 'moderation_appeal' | 'account' | 'technical';
      referenceId?: string;
      summary: string;
    },
  ) {
    return this.providerDb.createSupportTicket(body);
  }

  @RequireProviderAdmin()
  @Patch('support-tickets/:ticketId')
  resolveSupportTicket(
    @Param('ticketId') ticketId: string,
    @Body() body: { actorUserId: string; status: 'assigned' | 'resolved' | 'closed' },
  ) {
    return this.providerDb.resolveSupportTicket(body.actorUserId, ticketId, body.status);
  }

  @RequireProviderAdmin()
  @Patch('media/:assetId/decision')
  decideMediaModeration(
    @Param('assetId') assetId: string,
    @Body() body: { actorUserId: string; decision: 'cleared' | 'quarantined' | 'rejected' },
  ) {
    return this.providerDb.decideMediaModeration(body.actorUserId, assetId, body.decision);
  }

  @RequireProviderAdmin()
  @Post('commercial-config')
  upsertCommercialConfig(
    @Body() body: { actorUserId: string; configKey: string; numericValue?: number; textValue?: string },
  ) {
    return this.providerDb.upsertCommercialConfig(body);
  }

  @RequireProviderAdmin()
  @Post('taxonomy')
  upsertTaxonomyCategory(
    @Body()
    body: {
      actorUserId: string;
      slug: string;
      name: string;
      iconName: string;
      pricingBasisLabel: string;
      sortOrder?: number;
    },
  ) {
    return this.providerDb.upsertTaxonomyCategory(body);
  }

  @RequireProviderAdmin()
  @Post('verifications/:caseId/resolve')
  resolveVerificationCase(
    @Param('caseId') caseId: string,
    @Body() body: { actorUserId: string; decision: 'verified' | 'correction_requested' | 'rejected'; notes: string },
  ) {
    return this.providerDb.resolveVerificationCase({ caseId, ...body });
  }

  @RequireProviderAdmin()
  @Post('exceptional-access')
  grantExceptionalAccess(
    @Body()
    body: {
      actorUserId: string;
      supportTicketId: string;
      reason: string;
      targetWorkspaceId: string;
      durationMinutes: number;
    },
  ) {
    return this.providerDb.grantExceptionalAccess(body);
  }
}
