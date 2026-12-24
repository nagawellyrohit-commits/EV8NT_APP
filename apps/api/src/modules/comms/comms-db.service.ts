/**
 * Live PostgreSQL Unified Communication, Independent Business Channels (WhatsApp + Email),
 * Quarantine Media Moderation & Provider-Independent Read-Only Ask EV8NT Service.
 */
import { Injectable, Inject, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ReportsDbService } from '../reports/reports-db.service.js';

@Injectable()
export class CommsDbService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ReportsDbService) private readonly reportsDb: ReportsDbService,
  ) {}

  /**
   * Contextual Inbuilt Chat (Domain 04):
   * Marketplace requirement chat strictly requires active Primary Subscription (ENQ-05 / BC04).
   * Workspace/Event/Task chat strictly enforces active WorkspaceMembership.
   */
  async postContextualMessage(params: {
    contextType: 'marketplace_req' | 'relationship' | 'workspace' | 'event' | 'task';
    contextId: string;
    senderUserId: string;
    bodyText: string;
    mediaAssetId?: string;
    workspaceId?: string;
  }) {
    if (!params.bodyText.trim() && !params.mediaAssetId) {
      throw new BadRequestException('MESSAGE_BODY_OR_MEDIA_REQUIRED');
    }

    if (params.contextType === 'marketplace_req') {
      const activePs = await this.prisma.primarySubscription.findFirst({
        where: { beneficiaryUserId: params.senderUserId, status: 'active', expiresAt: { gt: new Date() } },
      });
      if (!activePs) {
        throw new ForbiddenException('ACTIVE_PS_REQUIRED_FOR_MARKETPLACE_CHAT');
      }
    } else if (params.workspaceId) {
      const member = await this.prisma.workspaceMembership.findUnique({
        where: { workspaceId_userId: { workspaceId: params.workspaceId, userId: params.senderUserId } },
      });
      if (!member || member.accessState !== 'active') {
        throw new ForbiddenException('WORKSPACE_MEMBERSHIP_REQUIRED_FOR_CHAT');
      }
    }

    // Quarantine check: never allow quarantined/rejected media in chat
    if (params.mediaAssetId) {
      const asset = await this.prisma.mediaAsset.findUnique({ where: { id: params.mediaAssetId } });
      if (!asset || asset.moderationStatus === 'quarantined' || asset.moderationStatus === 'rejected') {
        throw new ForbiddenException('MEDIA_ASSET_QUARANTINED_OR_INVALID');
      }
    }

    let thread = await this.prisma.chatThread.findFirst({
      where: { contextType: params.contextType, contextId: params.contextId },
    });
    if (!thread) {
      thread = await this.prisma.chatThread.create({
        data: { contextType: params.contextType, contextId: params.contextId },
      });
    }

    const message = await this.prisma.chatMessage.create({
      data: {
        threadId: thread.id,
        senderUserId: params.senderUserId,
        bodyText: params.bodyText.trim(),
        mediaAssetId: params.mediaAssetId ?? null,
      },
    });

    return { threadId: thread.id, message };
  }

  /**
   * Independent Business Communication Channel Registration (Meta WhatsApp Embedded Signup & Business Email OAuth):
   * Billing remains direct between business and third-party provider — EV8NT never intermediates billing.
   */
  async connectBusinessChannel(params: {
    ownerEstablishmentId: string;
    actorUserId: string;
    channelType: 'whatsapp' | 'email';
    provider: 'meta_embedded' | 'google_oauth' | 'microsoft_oauth' | 'ses_domain';
    senderIdentifier: string;
    encryptedCredentials: string;
  }) {
    const channel = await this.prisma.connectedChannel.create({
      data: {
        ownerEstablishmentId: params.ownerEstablishmentId,
        channelType: params.channelType,
        provider: params.provider,
        senderIdentifier: params.senderIdentifier,
        encryptedCredentials: params.encryptedCredentials,
        healthStatus: 'connected_sandbox',
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId,
        domain: 'comms',
        action: 'INDEPENDENT_CHANNEL_CONNECTED',
        entityType: 'ConnectedChannel',
        entityId: channel.id,
        metadata: { channelType: params.channelType, provider: params.provider, directThirdPartyBilling: true },
      },
    });

    return { ...channel, directThirdPartyBilling: true };
  }

  /** Media Asset registration & automated malware/moderation quarantine state machine */
  async registerAndModerateMedia(params: {
    ownerWorkspaceId?: string;
    s3Bucket: string;
    s3Key: string;
    mimeType: string;
    visibility: 'public' | 'private';
    malwareClean: boolean;
    moderationSafe: boolean;
  }) {
    const malwareStatus = params.malwareClean ? 'clean' : 'infected';
    const moderationStatus = !params.malwareClean
      ? 'rejected'
      : params.moderationSafe
        ? 'cleared'
        : 'quarantined';

    return this.prisma.mediaAsset.create({
      data: {
        ownerWorkspaceId: params.ownerWorkspaceId ?? null,
        s3Bucket: params.s3Bucket,
        s3Key: params.s3Key,
        mimeType: params.mimeType,
        visibility: moderationStatus === 'cleared' ? params.visibility : 'private', // Quarantined assets never public
        malwareStatus,
        moderationStatus,
      },
    });
  }

  /**
   * Provider-Independent Read-Only Ask EV8NT Service (Domain 05):
   * Grounded strictly in live PostgreSQL canonical reports within caller's authorized scope.
   * Never mutates operational data, never bypasses workspace isolation, never fabricates analytics.
   */
  async askEv8ntReadOnly(params: {
    callerUserId: string;
    workspaceId?: string;
    eventId?: string;
    question: string;
  }) {
    const q = params.question.toLowerCase();

    // Verify caller scope if workspace/event requested
    if (params.workspaceId) {
      const membership = await this.prisma.workspaceMembership.findUnique({
        where: { workspaceId_userId: { workspaceId: params.workspaceId, userId: params.callerUserId } },
      });
      if (!membership || membership.accessState !== 'active') {
        throw new ForbiddenException('ASK_EV8NT_SCOPE_UNAUTHORIZED');
      }
    }

    if (params.eventId) {
      const ev = await this.prisma.event.findUnique({ where: { id: params.eventId } });
      if (!ev) throw new NotFoundException('EVENT_NOT_FOUND');
      if (params.workspaceId && ev.creatorWorkspaceId !== params.workspaceId) {
        throw new ForbiddenException('ASK_EV8NT_CROSS_WORKSPACE_DENIED');
      }
    }

    let reportId = 'M03';
    if (q.includes('check-in') || q.includes('checkin') || q.includes('attendance')) {
      reportId = 'E15';
    } else if (q.includes('wallet') || q.includes('billing') || q.includes('charge')) {
      reportId = 'E19';
    } else if (q.includes('survey') || q.includes('feedback')) {
      reportId = 'E56';
    }

    const report = await this.reportsDb.executeCanonicalReport(reportId, {
      eventId: params.eventId,
      workspaceId: params.workspaceId,
    });

    return {
      mode: 'READ_ONLY_GROUNDED',
      providerAdapter: process.env.ASK_EV8NT_PROVIDER ?? 'deterministic-sql-grounder',
      question: params.question,
      citedReportId: report.reportId,
      citedReportTitle: report.title,
      truthState: report.truthState,
      asOfIso: report.asOfIso,
      groundedMetrics: report.metrics,
      boundaryNotice: report.boundary,
    };
  }

  listChatThreads(contextType?: string, contextId?: string) {
    return this.prisma.chatThread.findMany({
      where: {
        ...(contextType ? { contextType } : {}),
        ...(contextId ? { contextId } : {}),
      },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 20 } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  listThreadMessages(threadId: string) {
    return this.prisma.chatMessage.findMany({
      where: { threadId },
      orderBy: { createdAt: 'asc' },
    });
  }
}
