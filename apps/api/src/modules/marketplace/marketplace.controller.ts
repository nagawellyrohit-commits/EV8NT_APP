import { Body, Controller, Get, Headers, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import { formatPr01Display } from '@ev8nt/contracts';
import { EV8NT_NAVIGATION } from '@ev8nt/design-tokens';
import { MarketplaceDbService } from './marketplace-db.service.js';

@Controller('v1')
export class MarketplaceDbController {
  constructor(@Inject(MarketplaceDbService) private readonly marketplaceDb: MarketplaceDbService) {}

  @Get('marketplace/home')
  async getPublicHome(@Query('city') city = 'Mumbai') {
    const services = await this.marketplaceDb.searchServices({ city });
    return {
      surface: 'Home',
      city,
      requiresLogin: false,
      navigation: EV8NT_NAVIGATION.marketplaceTabs,
      rankingPolicy: 'ORGANIC_OBJECTIVE_CREDENTIALS_ONLY',
      nativeRatingsSupported: false,
      pr01SampleFormat: formatPr01Display(500000, 'Event'),
      services,
    };
  }

  @Get('marketplace/search')
  searchServices(
    @Query('q') query?: string,
    @Query('category') categorySlug?: string,
    @Query('city') city?: string,
    @Query('maxBudgetInr') maxBudgetInr?: string,
  ) {
    return this.marketplaceDb.searchServices({
      query,
      categorySlug,
      city,
      maxBudgetInr: maxBudgetInr ? Number(maxBudgetInr) : undefined,
    });
  }

  @Post('requirements')
  createRequirement(
    @Body()
    body: {
      creatorUserId?: string;
      creatorMobileE164: string;
      title: string;
      distributionMode: 'targeted' | 'open';
      locationCity: string;
      indicativeBudgetInr?: number;
      services: Array<{ categorySlug: string; notes?: string }>;
    },
  ) {
    return this.marketplaceDb.createRequirement(body);
  }

  @Patch('requirements/:id/status')
  updateRequirementStatus(@Param('id') id: string, @Body() body: { status: 'open' | 'paused' | 'completed' }) {
    return this.marketplaceDb.updateRequirementStatus(id, body.status);
  }

  @Post('requirements/:id/responses')
  submitOpportunityResponse(
    @Param('id') requirementId: string,
    @Body()
    body: {
      responderUserId: string;
      responderEstablishmentId: string;
      responseType: 'quick' | 'structured';
      message?: string;
    },
  ) {
    return this.marketplaceDb.submitOpportunityResponse({ requirementId, ...body });
  }

  @Get('requirements/:id')
  getRequirementForViewer(@Param('id') id: string, @Headers('x-ev8nt-user-id') viewerUserId?: string) {
    return this.marketplaceDb.getRequirementForViewer(id, viewerUserId);
  }
}
