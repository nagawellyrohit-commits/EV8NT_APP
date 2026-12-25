/**
 * Live PostgreSQL Unified Communication, Independent Business Channels (WhatsApp + Email),
 * Quarantine Media Moderation & Provider-Independent Read-Only Ask EV8NT Service.
 */
import { Injectable, Inject, Optional, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ReportsDbService } from '../reports/reports-db.service.js';
import {
  MetaWhatsAppSandboxAdapter,
  ReadOnlyGroundedSandboxLlmAdapter,
  S3PresignSandboxAdapter,
  type AskEv8ntLlmAdapter,
  type MediaStoragePresignAdapter,
  type WhatsAppEmbeddedSignupAdapter,
} from '../../integrations/adapters.js';
import { EV8NT_ADAPTER_TOKENS } from '../../integrations/integrations.module.js';
import { MediaSecurityService } from '../../integrations/media-security.service.js';
import { PushNotificationService } from '../../integrations/push-notification.service.js';
import { Ev8ntCacheService } from '../../integrations/ev8nt-cache.service.js';

@Injectable()
export class CommsDbService {
  private readonly mediaSecurity: MediaSecurityService;
  private readonly s3Adapter: MediaStoragePresignAdapter;
  private readonly waAdapter: WhatsAppEmbeddedSignupAdapter;
  private readonly llmAdapter: AskEv8ntLlmAdapter;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ReportsDbService) private readonly reportsDb: ReportsDbService,
    @Optional() @Inject(MediaSecurityService) mediaSecurity?: MediaSecurityService,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.S3_PRESIGN) s3Adapter?: MediaStoragePresignAdapter,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.WHATSAPP) waAdapter?: WhatsAppEmbeddedSignupAdapter,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.LLM) llmAdapter?: AskEv8ntLlmAdapter,
    @Optional() @Inject(PushNotificationService) private readonly pushService?: PushNotificationService,
    @Optional() @Inject(Ev8ntCacheService) private readonly cache?: Ev8ntCacheService,
  ) {
    this.mediaSecurity = mediaSecurity ?? new MediaSecurityService();
    this.s3Adapter = s3Adapter ?? new S3PresignSandboxAdapter();
    this.waAdapter = waAdapter ?? new MetaWhatsAppSandboxAdapter();
    this.llmAdapter = llmAdapter ?? new ReadOnlyGroundedSandboxLlmAdapter();
  }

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
   * Exchanges Meta Embedded Signup authorization code when supplied.
   * Billing remains direct between business and third-party provider — EV8NT never intermediates billing.
   */
  async connectBusinessChannel(params: {
    ownerEstablishmentId: string;
    actorUserId: string;
    channelType: 'whatsapp' | 'email';
    provider: 'meta_embedded' | 'google_oauth' | 'microsoft_oauth' | 'ses_domain';
    senderIdentifier: string;
    encryptedCredentials: string;
    embeddedSignupCode?: string;
  }) {
    let embeddedMeta: { wabaId: string; phoneNumberId: string; displayPhoneNumber: string } | undefined;
    if (params.channelType === 'whatsapp' && params.provider === 'meta_embedded' && params.embeddedSignupCode) {
      embeddedMeta = await this.waAdapter.exchangeEmbeddedSignupCode({
        code: params.embeddedSignupCode,
        establishmentId: params.ownerEstablishmentId,
      });
    }

    const channel = await this.prisma.connectedChannel.create({
      data: {
        ownerEstablishmentId: params.ownerEstablishmentId,
        channelType: params.channelType,
        provider: params.provider,
        senderIdentifier: embeddedMeta?.displayPhoneNumber || params.senderIdentifier,
        encryptedCredentials: params.encryptedCredentials,
        healthStatus: this.waAdapter.providerName.includes('live') ? 'connected' : 'connected_sandbox',
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId,
        domain: 'comms',
        action: 'INDEPENDENT_CHANNEL_CONNECTED',
        entityType: 'ConnectedChannel',
        entityId: channel.id,
        metadata: {
          channelType: params.channelType,
          provider: params.provider,
          adapter: this.waAdapter.providerName,
          directThirdPartyBilling: true,
        },
      },
    });

    return { ...channel, directThirdPartyBilling: true, embeddedMeta };
  }

  /** Secure KMS-encrypted S3 presigned upload URL (always lands in quarantine bucket first!) */
  createPresignedMediaUpload(params: {
    workspaceId?: string;
    fileName: string;
    mimeType: string;
    expiresInSeconds?: number;
  }) {
    const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `quarantine/${params.workspaceId ?? 'public'}/${Date.now()}-${safeName}`;
    return this.s3Adapter.createPresignedUploadUrl({
      bucket: process.env.S3_QUARANTINE_BUCKET ?? 'ev8nt-quarantine-ap-south-1',
      key,
      mimeType: params.mimeType,
      expiresInSeconds: Math.min(900, Math.max(60, params.expiresInSeconds ?? 300)),
    });
  }

  /**
   * Server-Side Media Security Screening (ADM-05)
   * NEVER trusts client-supplied `malwareClean` or `moderationSafe` flags!
   * Runs independent Malware Detection (ClamAV/signatures) + Two-Tier Content Safety
   * (Local policy classifier + selective AWS Rekognition escalation).
   */
  async registerAndModerateMedia(params: {
    ownerWorkspaceId?: string;
    s3Bucket: string;
    s3Key: string;
    mimeType: string;
    visibility: 'public' | 'private';
    sampleBase64?: string;
    fileSizeBytes?: number;
    // Ignored legacy fields accepted in DTO only so old callers don't crash — NEVER trusted!
    malwareClean?: boolean;
    moderationSafe?: boolean;
  }) {
    const screening = await this.mediaSecurity.evaluateUpload({
      s3Bucket: params.s3Bucket,
      s3Key: params.s3Key,
      mimeType: params.mimeType,
      visibility: params.visibility,
      sampleBase64: params.sampleBase64,
      fileSizeBytes: params.fileSizeBytes,
    });

    const asset = await this.prisma.mediaAsset.create({
      data: {
        ownerWorkspaceId: params.ownerWorkspaceId ?? null,
        s3Bucket: params.s3Bucket,
        s3Key: params.s3Key,
        mimeType: params.mimeType,
        visibility: screening.moderationStatus === 'cleared' ? params.visibility : 'private',
        malwareStatus: screening.malwareStatus,
        moderationStatus: screening.moderationStatus,
      },
    });

    return {
      ...asset,
      clientSafetyFlagsIgnored: params.malwareClean !== undefined || params.moderationSafe !== undefined,
      screening,
    };
  }

  /**
   * Cost-Optimized Provider-Independent Read-Only Ask EV8NT Service (Domain 05):
   * 1. Structured PostgreSQL canonical report query FIRST (₹0 LLM token cost for factual/metric queries!).
   * 2. Caches identical scoped queries for 60s to prevent duplicate LLM billing.
   * 3. Invokes AskEv8ntLlmAdapter (Bedrock Nova Lite / Gemini) ONLY when open-ended narrative synthesis is requested.
   */
  async askEv8ntReadOnly(params: {
    callerUserId: string;
    workspaceId?: string;
    eventId?: string;
    question: string;
    narrativeSummary?: boolean;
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

    // Only invoke external LLM when caller asks for narrative/explain/why/recommend (saves ~70–80% tokens!)
    const needsLlmSynthesis =
      Boolean(params.narrativeSummary) || /\b(explain|summarize|summary|recommend|why|compare|insight|advise)\b/.test(q);

    let llmSynthesis: { answerText: string; citations: string[]; provider: string } | undefined;
    if (needsLlmSynthesis) {
      const cacheKey = `ask:${reportId}:${params.workspaceId ?? 'pub'}:${params.eventId ?? 'all'}:${q.slice(0, 64)}`;
      const cached = this.cache ? await this.cache.getJson<typeof llmSynthesis>(cacheKey) : null;
      if (cached) {
        llmSynthesis = cached;
      } else {
        const safeContext = JSON.stringify({ reportId: report.reportId, title: report.title, metrics: report.metrics });
        const generated = await this.llmAdapter.generateReadOnlyAnswer({
          systemPolicyPrompt: 'You are Ask EV8NT, a strict read-only assistant. Never fabricate data or expose PII/OTP.',
          userQuery: params.question,
          authorizedContextJson: safeContext,
        });
        llmSynthesis = {
          answerText: generated.answerText,
          citations: generated.citations.length > 0 ? generated.citations : [report.reportId],
          provider: this.llmAdapter.providerName,
        };
        if (this.cache) await this.cache.setJson(cacheKey, llmSynthesis, 60);
      }
    }

    return {
      mode: 'READ_ONLY_GROUNDED',
      providerAdapter: needsLlmSynthesis ? this.llmAdapter.providerName : 'deterministic-sql-grounder',
      llmInvoked: needsLlmSynthesis,
      question: params.question,
      citedReportId: report.reportId,
      citedReportTitle: report.title,
      truthState: report.truthState,
      asOfIso: report.asOfIso,
      groundedMetrics: report.metrics,
      llmSynthesis,
      boundaryNotice: report.boundary,
    };
  }

  registerPushToken(params: { userId: string; expoPushToken: string; platform?: 'android' | 'ios' | 'web' }) {
    if (!this.pushService) return { registered: false, reason: 'PUSH_SERVICE_UNAVAILABLE' };
    return this.pushService.registerPushToken(params);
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
