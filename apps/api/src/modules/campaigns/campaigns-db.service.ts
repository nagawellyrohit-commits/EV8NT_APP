/**
 * Live PostgreSQL Unified Communication Campaigns, Templates (Meta Gate + HTML Emailers),
 * Static/Dynamic Recipient Lists, Dynamic Guest QR Links & Delivery Intelligence (MSG-01..08).
 */
import { Injectable, Inject, Optional, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  MetaWhatsAppSandboxAdapter,
  OAuthSesEmailSandboxAdapter,
  type BusinessEmailAdapter,
  type WhatsAppEmbeddedSignupAdapter,
} from '../../integrations/adapters.js';
import { EV8NT_ADAPTER_TOKENS } from '../../integrations/integrations.module.js';

@Injectable()
export class CampaignsDbService {
  private readonly waAdapter: WhatsAppEmbeddedSignupAdapter;
  private readonly emailAdapter: BusinessEmailAdapter;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.WHATSAPP) waAdapter?: WhatsAppEmbeddedSignupAdapter,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.EMAIL) emailAdapter?: BusinessEmailAdapter,
  ) {
    this.waAdapter = waAdapter ?? new MetaWhatsAppSandboxAdapter();
    this.emailAdapter = emailAdapter ?? new OAuthSesEmailSandboxAdapter();
  }

  async createTemplate(params: {
    workspaceId: string;
    channelType: 'whatsapp' | 'email';
    name: string;
    subject?: string;
    bodyContent: string;
    isHtml?: boolean;
    metaApprovalStatus?: 'not_applicable' | 'pending' | 'approved' | 'rejected';
  }) {
    return this.prisma.communicationTemplate.create({
      data: {
        workspaceId: params.workspaceId,
        channelType: params.channelType,
        name: params.name,
        subject: params.subject ?? null,
        bodyContent: params.bodyContent,
        isHtml: Boolean(params.isHtml),
        metaApprovalStatus:
          params.channelType === 'whatsapp' ? (params.metaApprovalStatus ?? 'pending') : 'not_applicable',
      },
    });
  }

  /**
   * Dispatches or schedules a campaign over an independent connected business channel.
   * Enforces Meta approved-template gate for WhatsApp bulk campaigns (MSG-04).
   * Dynamically resolves Event Guest Companion URLs when `audienceType === 'dynamic'`.
   */
  async createAndDispatchCampaign(params: {
    workspaceId: string;
    eventId?: string;
    channelId: string;
    templateId: string;
    name: string;
    audienceType: 'static' | 'dynamic';
    triggerType?: 'manual' | 'scheduled' | 'rsvp_confirmed' | 'checkin_completed';
    scheduledAt?: Date;
    staticRecipients?: string[];
    appPublicBaseUrl?: string;
  }) {
    const [channel, template] = await Promise.all([
      this.prisma.connectedChannel.findUnique({ where: { id: params.channelId } }),
      this.prisma.communicationTemplate.findUnique({ where: { id: params.templateId } }),
    ]);
    if (!channel) throw new NotFoundException('CONNECTED_CHANNEL_NOT_FOUND');
    if (!template) throw new NotFoundException('COMMUNICATION_TEMPLATE_NOT_FOUND');

    if (channel.channelType === 'whatsapp' && template.metaApprovalStatus !== 'approved') {
      throw new ForbiddenException('META_APPROVED_TEMPLATE_REQUIRED_FOR_WHATSAPP_CAMPAIGN');
    }

    const baseUrl = params.appPublicBaseUrl ?? (process.env.EV8NT_WEB_PUBLIC_URL || 'http://localhost:3000');
    let recipients: Array<{ recipientRef: string; dynamicQrLink: string | null }> = [];

    if (params.audienceType === 'dynamic' && params.eventId) {
      const regs = await this.prisma.eventRegistration.findMany({
        where: { eventId: params.eventId },
        include: { guest: true },
      });
      recipients = regs.map((r) => ({
        recipientRef: channel.channelType === 'whatsapp' ? r.guest.mobileE164 : (r.guest.email ?? r.guest.mobileE164),
        dynamicQrLink: `${baseUrl}/g/${r.companionToken}`,
      }));
    } else {
      recipients = (params.staticRecipients ?? []).map((ref) => ({ recipientRef: ref, dynamicQrLink: null }));
    }

    if (recipients.length === 0) throw new BadRequestException('CAMPAIGN_RECIPIENTS_REQUIRED');

    const isScheduledFuture = Boolean(params.scheduledAt && params.scheduledAt.getTime() > Date.now());
    const dispatchResults: Array<{ recipientRef: string; providerMessageId: string; status: 'accepted' | 'failed' | 'queued' }> = [];

    if (!isScheduledFuture) {
      for (const r of recipients) {
        if (channel.channelType === 'whatsapp') {
          const sent = await this.waAdapter.sendApprovedTemplate({
            phoneNumberId: channel.senderIdentifier,
            recipientE164: r.recipientRef,
            templateName: template.name,
            variables: r.dynamicQrLink ? [r.dynamicQrLink] : [],
          });
          dispatchResults.push({ recipientRef: r.recipientRef, ...sent });
        } else {
          const sent = await this.emailAdapter.sendHtmlEmail({
            senderAddress: channel.senderIdentifier,
            recipientEmail: r.recipientRef,
            subject: template.subject ?? template.name,
            htmlBody: r.dynamicQrLink ? `${template.bodyContent}<p><a href="${r.dynamicQrLink}">Open Guest Pass</a></p>` : template.bodyContent,
          });
          dispatchResults.push({ recipientRef: r.recipientRef, ...sent });
        }
      }
    }

    const activeAdapterName = channel.channelType === 'whatsapp' ? this.waAdapter.providerName : this.emailAdapter.providerName;

    return this.prisma.$transaction(async (tx) => {
      const campaign = await tx.communicationCampaign.create({
        data: {
          workspaceId: params.workspaceId,
          eventId: params.eventId ?? null,
          channelId: channel.id,
          templateId: template.id,
          name: params.name,
          audienceType: params.audienceType,
          triggerType: params.triggerType ?? 'manual',
          scheduledAt: params.scheduledAt ?? null,
          status: isScheduledFuture ? 'scheduled' : 'completed',
        },
      });

      await tx.campaignRecipientLog.createMany({
        data: recipients.map((r, idx) => {
          const res = dispatchResults[idx];
          const status = isScheduledFuture ? 'queued' : res?.status === 'failed' ? 'failed' : 'delivered';
          return {
            campaignId: campaign.id,
            recipientRef: r.recipientRef,
            dynamicQrLink: r.dynamicQrLink,
            deliveryStatus: status,
            sentAt: isScheduledFuture ? null : new Date(),
            failureReason: res?.status === 'failed' ? 'PROVIDER_DISPATCH_FAILED' : null,
          };
        }),
      });

      return {
        campaign,
        recipientCount: recipients.length,
        directThirdPartyBilling: true,
        providerAdapter: activeAdapterName,
        sandboxDispatchMode: activeAdapterName.includes('sandbox'),
      };
    });
  }

  /** Record provider delivery webhook status updates (sent/delivered/read/clicked/replied/failed) */
  async recordRecipientStatus(logId: string, deliveryStatus: 'sent' | 'delivered' | 'read' | 'clicked' | 'replied' | 'failed', failureReason?: string) {
    return this.prisma.campaignRecipientLog.update({
      where: { id: logId },
      data: { deliveryStatus, failureReason: failureReason ?? null },
    });
  }

  async listWorkspaceCampaignsAndTemplates(workspaceId: string) {
    const [templates, campaigns] = await Promise.all([
      this.prisma.communicationTemplate.findMany({ where: { workspaceId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.communicationCampaign.findMany({
        where: { workspaceId },
        include: { recipientLogs: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return { templates, campaigns };
  }
}
