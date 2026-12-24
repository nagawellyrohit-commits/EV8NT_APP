import { Body, Controller, Inject, Param, Post } from '@nestjs/common';
import { ProviderDbService } from './provider-db.service.js';

@Controller('v1/provider')
export class ProviderController {
  constructor(@Inject(ProviderDbService) private readonly providerDb: ProviderDbService) {}

  @Post('commercial-config')
  upsertCommercialConfig(
    @Body() body: { actorUserId: string; configKey: string; numericValue?: number; textValue?: string },
  ) {
    return this.providerDb.upsertCommercialConfig(body);
  }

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

  @Post('verifications/:caseId/resolve')
  resolveVerificationCase(
    @Param('caseId') caseId: string,
    @Body() body: { actorUserId: string; decision: 'verified' | 'correction_requested' | 'rejected'; notes: string },
  ) {
    return this.providerDb.resolveVerificationCase({ caseId, ...body });
  }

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
