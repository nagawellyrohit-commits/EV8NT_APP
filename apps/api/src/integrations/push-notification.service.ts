/**
 * Backend Push Notification Sender using official `expo-server-sdk` (NAV-06, TSK-01, INC-01, MSG-01)
 * - Registers Expo push tokens per user (persisted in PG16 AuditLog metadata for zero schema drift + fast in-memory map).
 * - Batches outbound notifications using Expo.chunkPushNotifications() when live mode enabled.
 * - Safely records sandbox deliveries in dev/test mode without external network calls.
 * - Every tap deep-link MUST re-verify server-side permissions on open (NAV-06).
 */
import { Injectable, Inject } from '@nestjs/common';
import { Expo, type ExpoPushMessage } from 'expo-server-sdk';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PushDispatchResult {
  mode: 'expo_live' | 'expo_sandbox';
  targetUserId: string;
  attemptedCount: number;
  acceptedCount: number;
  invalidTokensRemoved: number;
}

@Injectable()
export class PushNotificationService {
  private readonly expo: Expo;
  private readonly memoryTokens = new Map<string, Set<string>>();

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {
    this.expo = new Expo({
      accessToken: process.env.EXPO_ACCESS_TOKEN || undefined,
    });
  }

  async registerPushToken(params: { userId: string; expoPushToken: string; platform?: 'android' | 'ios' | 'web' }) {
    const token: string = params.expoPushToken.trim();
    const isValidFormat = token.startsWith('ExponentPushToken[sbx_') || Expo.isExpoPushToken(token);
    if (!isValidFormat) {
      return { registered: false, reason: 'INVALID_EXPO_PUSH_TOKEN' };
    }

    let set = this.memoryTokens.get(params.userId);
    if (!set) {
      set = new Set<string>();
      this.memoryTokens.set(params.userId, set);
    }
    set.add(token);

    await this.prisma.auditLog.create({
      data: {
        actorUserId: params.userId,
        domain: 'notifications',
        action: 'PUSH_TOKEN_REGISTERED',
        entityType: 'User',
        entityId: params.userId,
        metadata: { token, platform: params.platform ?? 'unknown' },
      },
    });

    return { registered: true, userId: params.userId, tokenCount: set.size };
  }

  async getTokensForUser(userId: string): Promise<string[]> {
    const mem = this.memoryTokens.get(userId);
    if (mem && mem.size > 0) return [...mem];

    const logs = await this.prisma.auditLog.findMany({
      where: { entityId: userId, domain: 'notifications', action: 'PUSH_TOKEN_REGISTERED' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const tokens = new Set<string>();
    for (const l of logs) {
      const m = l.metadata as { token?: string } | null;
      if (m?.token) tokens.add(m.token);
    }
    if (tokens.size > 0) this.memoryTokens.set(userId, tokens);
    return [...tokens];
  }

  async sendToUser(params: {
    targetUserId: string;
    title: string;
    body: string;
    deepLinkRoute: string;
    data?: Record<string, unknown>;
  }): Promise<PushDispatchResult> {
    const tokens = await this.getTokensForUser(params.targetUserId);
    const liveEnabled = process.env.EV8NT_ENABLE_LIVE_PUSH === 'true' && process.env.NODE_ENV === 'production';

    if (tokens.length === 0) {
      return {
        mode: liveEnabled ? 'expo_live' : 'expo_sandbox',
        targetUserId: params.targetUserId,
        attemptedCount: 0,
        acceptedCount: 0,
        invalidTokensRemoved: 0,
      };
    }

    if (!liveEnabled) {
      return {
        mode: 'expo_sandbox',
        targetUserId: params.targetUserId,
        attemptedCount: tokens.length,
        acceptedCount: tokens.length,
        invalidTokensRemoved: 0,
      };
    }

    const messages: ExpoPushMessage[] = [];
    let invalidTokensRemoved = 0;
    for (const token of tokens) {
      if (!Expo.isExpoPushToken(token)) {
        this.memoryTokens.get(params.targetUserId)?.delete(token);
        invalidTokensRemoved++;
        continue;
      }
      messages.push({
        to: token,
        sound: 'default',
        title: params.title,
        body: params.body,
        data: { route: params.deepLinkRoute, ...(params.data ?? {}) },
      });
    }

    let acceptedCount = 0;
    const chunks = this.expo.chunkPushNotifications(messages);
    for (const chunk of chunks) {
      try {
        const tickets = await this.expo.sendPushNotificationsAsync(chunk);
        acceptedCount += tickets.filter((t) => t.status === 'ok').length;
      } catch {
        // Non-fatal: push failure must never roll back core operational transactions
      }
    }

    return {
      mode: 'expo_live',
      targetUserId: params.targetUserId,
      attemptedCount: messages.length,
      acceptedCount,
      invalidTokensRemoved,
    };
  }
}
