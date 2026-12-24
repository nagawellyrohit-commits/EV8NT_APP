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

  /** List active dynamic marketplace categories (ADM-04 CMS) */
  listTaxonomyCategories() {
    return this.prisma.taxonomyCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  /** List all requirements with strict Visitor Masking applied per viewer */
  async listRequirementsForViewer(viewerUserId?: string) {
    const reqs = await this.prisma.requirement.findMany({
      include: { responses: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const activePs = viewerUserId
      ? await this.prisma.primarySubscription.findFirst({
          where: { beneficiaryUserId: viewerUserId, status: 'active', expiresAt: { gt: new Date() } },
        })
      : null;

    return reqs.map((req) => ({
      id: req.id,
      title: req.title,
      status: req.status,
      distributionMode: req.distributionMode,
      locationCity: req.locationCity,
      indicativeBudgetInr: req.indicativeBudgetInr,
      responseCount: req.responses.length,
      identityProtected: !activePs,
      responses: activePs ? req.responses : null,
      createdAt: req.createdAt,
    }));
  }

  /** Saved Shortlist (VIS-03): List / Add / Remove */
  listSavedItems(userId: string) {
    return this.prisma.savedItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  saveItem(userId: string, targetType: 'establishment' | 'service_listing', targetId: string) {
    return this.prisma.savedItem.upsert({
      where: { userId_targetType_targetId: { userId, targetType, targetId } },
      update: {},
      create: { userId, targetType, targetId },
    });
  }

  async removeSavedItem(userId: string, targetType: string, targetId: string) {
    await this.prisma.savedItem.deleteMany({ where: { userId, targetType, targetId } });
    return { removed: true };
  }

  /** Business Networking Requests (NET-01) */
  listNetworkingRequests(establishmentId?: string) {
    return this.prisma.networkingRequest.findMany({
      where: establishmentId
        ? { OR: [{ requesterEstablishmentId: establishmentId }, { recipientEstablishmentId: establishmentId }] }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  createNetworkingRequest(params: {
    requesterUserId: string;
    requesterEstablishmentId: string;
    recipientEstablishmentId: string;
  }) {
    return this.prisma.networkingRequest.create({
      data: {
        requesterUserId: params.requesterUserId,
        requesterEstablishmentId: params.requesterEstablishmentId,
        recipientEstablishmentId: params.recipientEstablishmentId,
        status: 'pending',
      },
    });
  }

  respondNetworkingRequest(id: string, status: 'accepted' | 'rejected' | 'blocked', shareContactCard = false) {
    return this.prisma.networkingRequest.update({
      where: { id },
      data: {
        status,
        contactCardSharedByB: status === 'accepted' && shareContactCard,
      },
    });
  }

  /** Business Registration & Auto-Verification Case (LST-01..03) */
  async registerEstablishment(params: {
    classification: 'individual' | 'performing_group' | 'organization';
    legalName: string;
    displayName: string;
    city: string;
    state?: string;
    primaryAdminUserId: string;
    googleBusinessUrl?: string;
  }) {
    const slugBase = params.displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
    const publicQrCode = `B_PUB:${slug}`;

    return this.prisma.$transaction(async (tx) => {
      const establishment = await tx.establishment.create({
        data: {
          classification: params.classification,
          legalName: params.legalName.trim(),
          displayName: params.displayName.trim(),
          slug,
          publicQrCode,
          primaryAdminUserId: params.primaryAdminUserId,
          validationStatus: 'pending',
          city: params.city,
          state: params.state ?? null,
          googleBusinessUrl: params.googleBusinessUrl ?? null,
          isPublished: false,
        },
      });
      const verificationCase = await tx.verificationCase.create({
        data: {
          establishmentId: establishment.id,
          checkType: 'initial_kyc_business_registration',
          status: 'pending',
        },
      });
      return { establishment, verificationCase };
    });
  }

  getEstablishmentBySlug(slug: string) {
    return this.prisma.establishment.findUnique({
      where: { slug },
      include: { serviceListings: { where: { isPublished: true } } },
    });
  }

  /** Independent Service Listing Creation (LST-04..06 · PR01 single min value only) */
  async createServiceListing(params: {
    establishmentId: string;
    primaryCategorySlug: string;
    title: string;
    description: string;
    minCommercialValueInr: number;
    pricingBasis: string;
    coverageLocations: string[];
    isPublished?: boolean;
  }) {
    if (params.minCommercialValueInr <= 0) {
      throw new BadRequestException('MIN_COMMERCIAL_VALUE_POSITIVE_REQUIRED');
    }
    return this.prisma.serviceListing.create({
      data: {
        establishmentId: params.establishmentId,
        primaryCategorySlug: params.primaryCategorySlug,
        title: params.title.trim(),
        description: params.description.trim(),
        minCommercialValueInr: Math.round(params.minCommercialValueInr),
        pricingBasis: params.pricingBasis,
        coverageLocations: params.coverageLocations,
        isPublished: Boolean(params.isPublished ?? true),
      },
    });
  }
}
