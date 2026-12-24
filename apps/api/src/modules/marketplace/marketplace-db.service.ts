/**
 * Live PostgreSQL Marketplace Discovery, PR01 Search, Enquiries & Visitor Masking Service
 * Implements VIS-01..05, ENQ-01..08, LST-01..06 (Zero native ratings, zero paid rank).
 */
import { Injectable, Inject, BadRequestException, ForbiddenException } from '@nestjs/common';
import { formatPr01Display } from '@ev8nt/contracts';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class MarketplaceDbService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async searchServices(params: {
    query?: string;
    categorySlug?: string;
    city?: string;
    maxBudgetInr?: number;
  }) {
    const listings = await this.prisma.serviceListing.findMany({
      where: {
        isPublished: true,
        establishment: {
          isPublished: true,
          validationStatus: 'verified',
          ...(params.city ? { city: { contains: params.city, mode: 'insensitive' } } : {}),
        },
        ...(params.categorySlug ? { primaryCategorySlug: params.categorySlug } : {}),
        ...(params.maxBudgetInr ? { minCommercialValueInr: { lte: params.maxBudgetInr } } : {}),
        ...(params.query
          ? {
              OR: [
                { title: { contains: params.query, mode: 'insensitive' } },
                { description: { contains: params.query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { establishment: true },
      orderBy: [{ createdAt: 'desc' }], // Organic objective order — zero paid ranking
    });

    return listings.map((l) => ({
      serviceId: l.id,
      establishmentId: l.establishmentId,
      establishmentName: l.establishment.displayName,
      slug: l.establishment.slug,
      city: l.establishment.city,
      category: l.primaryCategorySlug,
      title: l.title,
      pr01Display: formatPr01Display(l.minCommercialValueInr, l.pricingBasis),
      minCommercialValueInr: l.minCommercialValueInr,
      pricingBasis: l.pricingBasis,
      googleBusinessUrl: l.establishment.googleBusinessUrl,
      nativeRating: null, // Strictly unsupported by approved spec (BC02)
    }));
  }

  async createRequirement(params: {
    creatorUserId?: string;
    creatorMobileE164: string;
    title: string;
    distributionMode: 'targeted' | 'open';
    locationCity: string;
    indicativeBudgetInr?: number;
    services: Array<{ categorySlug: string; notes?: string }>;
  }) {
    if (!params.title.trim() || params.services.length === 0) {
      throw new BadRequestException('REQUIREMENT_TITLE_AND_SERVICES_REQUIRED');
    }
    return this.prisma.requirement.create({
      data: {
        creatorUserId: params.creatorUserId ?? null,
        creatorMobileE164: params.creatorMobileE164,
        title: params.title.trim(),
        distributionMode: params.distributionMode,
        status: 'open',
        locationCity: params.locationCity,
        indicativeBudgetInr: params.indicativeBudgetInr ?? null,
        servicesJson: params.services,
      },
    });
  }

  /** ENQ-04: Repeatable Open ↔ Pause ↔ Complete ↔ Reopen transitions */
  async updateRequirementStatus(requirementId: string, status: 'open' | 'paused' | 'completed') {
    return this.prisma.requirement.update({
      where: { id: requirementId },
      data: { status },
    });
  }

  /** ENQ-03: Only active PS provider may respond to an open requirement */
  async submitOpportunityResponse(params: {
    requirementId: string;
    responderUserId: string;
    responderEstablishmentId: string;
    responseType: 'quick' | 'structured';
    message?: string;
  }) {
    const activePs = await this.prisma.primarySubscription.findFirst({
      where: { beneficiaryUserId: params.responderUserId, status: 'active', expiresAt: { gt: new Date() } },
    });
    if (!activePs) throw new ForbiddenException('ACTIVE_PS_REQUIRED_TO_RESPOND');

    const req = await this.prisma.requirement.findUnique({ where: { id: params.requirementId } });
    if (!req || req.status !== 'open') throw new BadRequestException('REQUIREMENT_NOT_OPEN');

    return this.prisma.opportunityResponse.create({
      data: {
        requirementId: params.requirementId,
        responderEstablishmentId: params.responderEstablishmentId,
        responderUserId: params.responderUserId,
        responseType: params.responseType,
        message: params.message ?? null,
      },
    });
  }

  /**
   * ENQ-01 / ENQ-05 / BC04-Q006 Server-Enforced Visitor Masking:
   * Queries live PrimarySubscription in PostgreSQL. If viewer has NO active PS,
   * returns ONLY aggregate responseCount and strictly strips responderEstablishmentId & message.
   */
  async getRequirementForViewer(requirementId: string, viewerUserId?: string) {
    const req = await this.prisma.requirement.findUnique({
      where: { id: requirementId },
      include: { responses: true },
    });
    if (!req) return null;

    const activePs = viewerUserId
      ? await this.prisma.primarySubscription.findFirst({
          where: { beneficiaryUserId: viewerUserId, status: 'active', expiresAt: { gt: new Date() } },
        })
      : null;

    if (!activePs) {
      return {
        id: req.id,
        title: req.title,
        status: req.status,
        locationCity: req.locationCity,
        responseCount: req.responses.length,
        identityProtected: true,
        responses: null, // NEVER leak respondent identity or message without active PS
      };
    }

    return {
      id: req.id,
      title: req.title,
      status: req.status,
      locationCity: req.locationCity,
      responseCount: req.responses.length,
      identityProtected: false,
      responses: req.responses,
    };
  }
}
