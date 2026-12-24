/**
 * Live PostgreSQL Provider Administration & Privacy Governance Service (Domain 06)
 * Implements Master Admin authority, Establishment Validation, Configurable Commercial Tariffs,
 * Dynamic Category Masters, Support Tickets, and Time-Bound Audited Exceptional Access.
 */
import { Injectable, Inject, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ProviderDbService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async assertProviderAdmin(userId: string) {
    const admin = await this.prisma.providerAdmin.findUnique({ where: { userId } });
    if (!admin) throw new ForbiddenException('PROVIDER_ADMIN_REQUIRED');
    return admin;
  }

  /** Configurable Commercial Governance (no hardcoded production overrides) */
  async upsertCommercialConfig(params: {
    actorUserId: string;
    configKey: string;
    numericValue?: number;
    textValue?: string;
  }) {
    const admin = await this.assertProviderAdmin(params.actorUserId);
    const created = await this.prisma.commercialConfig.create({
      data: {
        configKey: params.configKey,
        numericValue: params.numericValue ?? null,
        textValue: params.textValue ?? null,
        effectiveFrom: new Date(),
        createdBy: admin.userId,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: admin.userId,
        domain: 'provider_admin',
        action: 'COMMERCIAL_CONFIG_UPDATED',
        entityType: 'CommercialConfig',
        entityId: created.id,
        metadata: { configKey: params.configKey, numericValue: params.numericValue, textValue: params.textValue },
      },
    });
    return created;
  }

  /** Dynamic Category Master Management */
  async upsertTaxonomyCategory(params: {
    actorUserId: string;
    slug: string;
    name: string;
    iconName: string;
    pricingBasisLabel: string;
    sortOrder?: number;
  }) {
    await this.assertProviderAdmin(params.actorUserId);
    return this.prisma.taxonomyCategory.upsert({
      where: { slug: params.slug },
      update: {
        name: params.name,
        iconName: params.iconName,
        pricingBasisLabel: params.pricingBasisLabel,
        sortOrder: params.sortOrder ?? 0,
      },
      create: {
        slug: params.slug,
        name: params.name,
        iconName: params.iconName,
        pricingBasisLabel: params.pricingBasisLabel,
        sortOrder: params.sortOrder ?? 0,
      },
    });
  }

  /** Establishment Validation Queue Decision */
  async resolveVerificationCase(params: {
    actorUserId: string;
    caseId: string;
    decision: 'verified' | 'correction_requested' | 'rejected';
    notes: string;
  }) {
    const admin = await this.assertProviderAdmin(params.actorUserId);
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.verificationCase.findUnique({ where: { id: params.caseId } });
      if (!existing) throw new NotFoundException('VERIFICATION_CASE_NOT_FOUND');

      const updatedCase = await tx.verificationCase.update({
        where: { id: params.caseId },
        data: {
          status: params.decision,
          reviewerAdminId: admin.id,
          notes: params.notes,
          resolvedAt: new Date(),
        },
      });

      await tx.establishment.update({
        where: { id: existing.establishmentId },
        data: {
          validationStatus: params.decision,
          isPublished: params.decision === 'verified',
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          domain: 'provider_admin',
          action: `ESTABLISHMENT_${params.decision.toUpperCase()}`,
          entityType: 'Establishment',
          entityId: existing.establishmentId,
          metadata: { caseId: params.caseId, notes: params.notes },
        },
      });

      return updatedCase;
    });
  }

  /**
   * Privacy-Preserving Audited Exceptional Access (Domain 06):
   * Provider Admins NEVER have default access to confidential workspace ops or private chats.
   * Requires an existing SupportTicket, written justification, bounded TTL (<= 240 min), and immutable AuditLog.
   */
  async grantExceptionalAccess(params: {
    actorUserId: string;
    supportTicketId: string;
    reason: string;
    targetWorkspaceId: string;
    durationMinutes: number;
  }) {
    const admin = await this.assertProviderAdmin(params.actorUserId);
    if (!params.reason.trim() || params.durationMinutes <= 0 || params.durationMinutes > 240) {
      throw new BadRequestException('INVALID_EXCEPTIONAL_ACCESS_PARAMETERS');
    }
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: params.supportTicketId } });
    if (!ticket) throw new NotFoundException('SUPPORT_TICKET_REQUIRED');

    const expiresAt = new Date(Date.now() + params.durationMinutes * 60 * 1000);
    return this.prisma.$transaction(async (tx) => {
      const grant = await tx.exceptionalAccessGrant.create({
        data: {
          providerAdminId: admin.id,
          supportTicketId: ticket.id,
          reason: params.reason.trim(),
          targetScopeJson: { workspaceId: params.targetWorkspaceId },
          expiresAt,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          domain: 'provider_privacy',
          action: 'EXCEPTIONAL_ACCESS_GRANTED',
          entityType: 'ExceptionalAccessGrant',
          entityId: grant.id,
          metadata: { supportTicketId: ticket.id, targetWorkspaceId: params.targetWorkspaceId, expiresAt: expiresAt.toISOString() },
        },
      });
      return grant;
    });
  }

  /** Enforces that Provider Admin access to private workspace records requires an active unexpired grant */
  async assertActiveExceptionalAccess(actorUserId: string, targetWorkspaceId: string) {
    const admin = await this.assertProviderAdmin(actorUserId);
    const grants = await this.prisma.exceptionalAccessGrant.findMany({
      where: { providerAdminId: admin.id, expiresAt: { gt: new Date() } },
    });
    const matched = grants.find(
      (g) => (g.targetScopeJson as { workspaceId?: string } | null)?.workspaceId === targetWorkspaceId,
    );
    if (!matched) {
      throw new ForbiddenException('PRIVATE_WORKSPACE_DATA_REQUIRES_ACTIVE_EXCEPTIONAL_ACCESS_GRANT');
    }
    return matched;
  }

  async getGovernanceSnapshot() {
    const [
      masterAdmin,
      commercialConfigs,
      verifications,
      taxonomy,
      supportTickets,
      moderationQueue,
      exceptionalGrants,
      auditLogs,
    ] = await Promise.all([
      this.prisma.providerAdmin.findFirst({ where: { isMaster: true }, include: { user: true } }),
      this.prisma.commercialConfig.findMany({ orderBy: { effectiveFrom: 'desc' }, take: 25 }),
      this.prisma.verificationCase.findMany({
        include: { establishment: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.taxonomyCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      this.prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
      this.prisma.mediaAsset.findMany({
        where: { moderationStatus: { in: ['pending', 'quarantined'] } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.exceptionalAccessGrant.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);

    return {
      masterAdmin: masterAdmin ? { id: masterAdmin.id, userId: masterAdmin.userId, fullName: masterAdmin.user.fullName } : null,
      commercialConfigs,
      verifications,
      taxonomy,
      supportTickets,
      moderationQueue,
      exceptionalGrants,
      auditLogs,
    };
  }

  createSupportTicket(params: {
    reporterUserId: string;
    category: 'billing_dispute' | 'moderation_appeal' | 'account' | 'technical';
    referenceId?: string;
    summary: string;
  }) {
    return this.prisma.supportTicket.create({
      data: {
        reporterUserId: params.reporterUserId,
        category: params.category,
        referenceId: params.referenceId ?? null,
        summary: params.summary.trim(),
        status: 'open',
      },
    });
  }

  async resolveSupportTicket(actorUserId: string, ticketId: string, status: 'assigned' | 'resolved' | 'closed') {
    await this.assertProviderAdmin(actorUserId);
    return this.prisma.supportTicket.update({ where: { id: ticketId }, data: { status } });
  }

  async decideMediaModeration(actorUserId: string, assetId: string, decision: 'cleared' | 'quarantined' | 'rejected') {
    const admin = await this.assertProviderAdmin(actorUserId);
    const updated = await this.prisma.mediaAsset.update({
      where: { id: assetId },
      data: {
        moderationStatus: decision,
        visibility: decision === 'cleared' ? 'public' : 'private',
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: admin.userId,
        domain: 'moderation',
        action: `MEDIA_${decision.toUpperCase()}`,
        entityType: 'MediaAsset',
        entityId: assetId,
      },
    });
    return updated;
  }
}
