import { Body, Controller, Delete, Get, Headers, Inject, Param, Patch, Post, Query } from '@nestjs/common';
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

  @Get('marketplace/categories')
  listCategories() {
    return this.marketplaceDb.listTaxonomyCategories();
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

  @Get('requirements')
  listRequirements(@Headers('x-ev8nt-user-id') viewerUserId?: string) {
    return this.marketplaceDb.listRequirementsForViewer(viewerUserId);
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

  @Get('saved')
  listSaved(@Query('userId') userId: string) {
    return this.marketplaceDb.listSavedItems(userId);
  }

  @Post('saved')
  saveItem(@Body() body: { userId: string; targetType: 'establishment' | 'service_listing'; targetId: string }) {
    return this.marketplaceDb.saveItem(body.userId, body.targetType, body.targetId);
  }

  @Delete('saved/:userId/:targetType/:targetId')
  removeSaved(
    @Param('userId') userId: string,
    @Param('targetType') targetType: string,
    @Param('targetId') targetId: string,
  ) {
    return this.marketplaceDb.removeSavedItem(userId, targetType, targetId);
  }

  @Get('networking/requests')
  listNetworking(@Query('establishmentId') establishmentId?: string) {
    return this.marketplaceDb.listNetworkingRequests(establishmentId);
  }

  @Post('networking/requests')
  createNetworking(
    @Body() body: { requesterUserId: string; requesterEstablishmentId: string; recipientEstablishmentId: string },
  ) {
    return this.marketplaceDb.createNetworkingRequest(body);
  }

  @Patch('networking/requests/:id/respond')
  respondNetworking(
    @Param('id') id: string,
    @Body() body: { status: 'accepted' | 'rejected' | 'blocked'; shareContactCard?: boolean },
  ) {
    return this.marketplaceDb.respondNetworkingRequest(id, body.status, body.shareContactCard);
  }

  @Post('establishments')
  registerEstablishment(
    @Body()
    body: {
      classification: 'individual' | 'performing_group' | 'organization';
      legalName: string;
      displayName: string;
      city: string;
      state?: string;
      primaryAdminUserId: string;
      googleBusinessUrl?: string;
    },
  ) {
    return this.marketplaceDb.registerEstablishment(body);
  }

  @Get('establishments/:slug')
  getEstablishment(@Param('slug') slug: string) {
    return this.marketplaceDb.getEstablishmentBySlug(slug);
  }

  @Post('establishments/:establishmentId/services')
  createService(
    @Param('establishmentId') establishmentId: string,
    @Body()
    body: {
      primaryCategorySlug: string;
      title: string;
      description: string;
      minCommercialValueInr: number;
      pricingBasis: string;
      coverageLocations: string[];
      isPublished?: boolean;
    },
  ) {
    return this.marketplaceDb.createServiceListing({ establishmentId, ...body });
  }
}
