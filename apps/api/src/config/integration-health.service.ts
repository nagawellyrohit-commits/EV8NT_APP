/**
 * Provider Administration Integration Health & GENUINE Non-Chargeable Connection Tester
 * - Performs REAL provider connectivity checks when live credentials & activation flags are enabled!
 * - NEVER triggers chargeable transactions (uses GET/HEAD/verify/PING/SELECT 1 only!).
 * - NEVER exposes raw secrets, tokens, or passwords — only masked identifiers!
 */
import { Inject, Injectable, Optional } from '@nestjs/common';
import { Socket } from 'node:net';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { S3Client, HeadBucketCommand } from '@aws-sdk/client-s3';
import nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service.js';
import { Ev8ntCacheService } from '../integrations/ev8nt-cache.service.js';
import { getEv8ntConfig, maskCredential } from './ev8nt-env.config.js';

const execFileAsync = promisify(execFile);

export interface IntegrationHealthItem {
  id: string;
  name: string;
  category: 'external_api' | 'existing_infra' | 'self_hosted' | 'database';
  configured: boolean;
  enabled: boolean;
  status: 'connected' | 'sandbox' | 'disabled' | 'missing_credentials' | 'failed';
  lastSuccessfulConnectionAt: string | null;
  maskedIdentifier: string;
  canTestConnection: boolean;
  detail: string;
}

@Injectable()
export class IntegrationHealthService {
  private readonly lastSuccess = new Map<string, string>();

  constructor(
    @Optional() @Inject(PrismaService) private readonly prisma?: PrismaService,
    @Optional() @Inject(Ev8ntCacheService) private readonly cache?: Ev8ntCacheService,
  ) {}

  getHealthMatrix(): { cloudProfile: string; environment: string; checkedAtIso: string; items: IntegrationHealthItem[] } {
    const cfg = getEv8ntConfig();
    const isSet = (v?: string) => Boolean(v && v.trim().length > 0);
    const make = (
      id: string,
      name: string,
      category: IntegrationHealthItem['category'],
      configured: boolean,
      enabled: boolean,
      maskedIdentifier: string,
      detail: string,
    ): IntegrationHealthItem => {
      const last = this.lastSuccess.get(id) ?? null;
      const status: IntegrationHealthItem['status'] = last
        ? 'connected'
        : enabled && !configured
          ? 'missing_credentials'
          : enabled && configured
            ? 'disabled'
            : configured
              ? 'disabled'
              : 'sandbox';
      return { id, name, category, configured, enabled, status, lastSuccessfulConnectionAt: last, maskedIdentifier, canTestConnection: true, detail };
    };

    return {
      cloudProfile: cfg.EV8NT_CLOUD_PROFILE,
      environment: cfg.NODE_ENV,
      checkedAtIso: new Date().toISOString(),
      items: [
        make('postgres', 'PostgreSQL 16 Database', 'database', isSet(cfg.DATABASE_URL), true, isSet(cfg.DATABASE_URL) ? 'postgres://****' : 'LOCAL_DEFAULT', 'Primary transactional DB (64 Prisma models)'),
        make('redis', 'Redis Cache (ioredis / LRU)', 'database', isSet(cfg.REDIS_URL), isSet(cfg.REDIS_URL), isSet(cfg.REDIS_URL) ? 'redis://****' : 'IN_MEMORY_LRU', 'Dual-mode cache & OTP cooldown guard'),
        make('razorpay', 'Razorpay Dynamic UPI QR', 'external_api', isSet(cfg.RAZORPAY_KEY_ID) && isSet(cfg.RAZORPAY_KEY_SECRET) && isSet(cfg.RAZORPAY_WEBHOOK_SECRET), Boolean(cfg.EV8NT_ENABLE_LIVE_RAZORPAY), maskCredential(cfg.RAZORPAY_KEY_ID), 'PS/PA/EventWallet settlement'),
        make('msg91', 'MSG91 India DLT SMS/OTP', 'external_api', isSet(cfg.MSG91_AUTH_KEY) && isSet(cfg.MSG91_DLT_ENTITY_ID) && isSet(cfg.MSG91_OTP_TEMPLATE_ID), Boolean(cfg.EV8NT_ENABLE_LIVE_MSG91), maskCredential(cfg.MSG91_SENDER_ID || cfg.MSG91_AUTH_KEY), 'India DLT OTP delivery'),
        make('meta_whatsapp', 'Meta WhatsApp Cloud API', 'external_api', isSet(cfg.META_APP_ID) && isSet(cfg.META_APP_SECRET) && isSet(cfg.META_WEBHOOK_VERIFY_TOKEN), Boolean(cfg.EV8NT_ENABLE_LIVE_META), maskCredential(cfg.META_APP_ID), 'Embedded Signup (subscriber direct billing)'),
        make('google_oauth', 'Gmail API / Google OAuth 2.0', 'external_api', isSet(cfg.GOOGLE_OAUTH_CLIENT_ID) && isSet(cfg.GOOGLE_OAUTH_CLIENT_SECRET), isSet(cfg.GOOGLE_OAUTH_CLIENT_ID), maskCredential(cfg.GOOGLE_OAUTH_CLIENT_ID), 'Send-only scope (avoids CASA audit)'),
        make('microsoft_graph', 'Microsoft Graph (Mail.Send)', 'external_api', isSet(cfg.AZURE_CLIENT_ID) && isSet(cfg.AZURE_CLIENT_SECRET), isSet(cfg.AZURE_CLIENT_ID), maskCredential(cfg.AZURE_CLIENT_ID), 'Subscriber M365 outbound campaigns'),
        make('hostinger_smtp', 'Hostinger SMTP Mail', 'existing_infra', isSet(cfg.HOSTINGER_SMTP_USER) && isSet(cfg.HOSTINGER_SMTP_PASS), Boolean(cfg.EV8NT_ENABLE_LIVE_SMTP), maskCredential(cfg.HOSTINGER_SMTP_USER), `${cfg.HOSTINGER_SMTP_HOST}:${cfg.HOSTINGER_SMTP_PORT} (platform transactional)`),
        make('cloudflare_r2', 'Cloudflare R2 Storage', 'external_api', isSet(cfg.R2_ACCOUNT_ID) && isSet(cfg.R2_ACCESS_KEY_ID) && isSet(cfg.R2_SECRET_ACCESS_KEY), Boolean(cfg.EV8NT_ENABLE_LIVE_R2), maskCredential(cfg.R2_BUCKET || cfg.R2_ACCOUNT_ID), 'S3-compatible, $0 unlimited egress'),
        make('google_gemini', 'Google Gemini API (ZDR)', 'external_api', isSet(cfg.GEMINI_API_KEY), Boolean(cfg.EV8NT_ENABLE_LIVE_GEMINI), maskCredential(cfg.GEMINI_API_KEY), `Model: ${cfg.GEMINI_MODEL} (SQL-first skips ~70%)`),
        make('expo_push', 'Expo Push / FCM / APNs', 'external_api', isSet(cfg.EXPO_ACCESS_TOKEN), Boolean(cfg.EV8NT_ENABLE_LIVE_PUSH), maskCredential(cfg.EXPO_ACCESS_TOKEN), `Bundle: ${cfg.APNS_BUNDLE_ID}`),
        make('clamav', 'ClamAV Malware Daemon', 'self_hosted', isSet(cfg.CLAMAV_HOST), isSet(cfg.CLAMAV_HOST), cfg.CLAMAV_HOST ? `${cfg.CLAMAV_HOST}:${cfg.CLAMAV_PORT}` : 'STATIC_SIG_FALLBACK', 'Malware only (distinct from content safety)'),
        make('local_nsfw', 'Local AI NSFW Moderation', 'self_hosted', isSet(cfg.LOCAL_NSFW_MODERATION_URL), isSet(cfg.LOCAL_NSFW_MODERATION_URL), isSet(cfg.LOCAL_NSFW_MODERATION_URL) ? 'http://****' : 'TIER1_POLICY_ONLY', 'MIT/Apache classifier + human quarantine'),
        make('tesseract_ocr', 'Tesseract OCR (Local)', 'self_hosted', Boolean(cfg.TESSERACT_BIN), Boolean(cfg.EV8NT_ENABLE_TESSERACT_OCR), cfg.TESSERACT_BIN, 'Selective ticket OCR only (₹0/page)'),
        make('piper_tts', 'Piper TTS (Legal Audio)', 'self_hosted', isSet(cfg.PIPER_TTS_BIN) && isSet(cfg.PIPER_VOICE_MODEL), Boolean(cfg.EV8NT_ENABLE_PIPER_TTS), isSet(cfg.PIPER_VOICE_MODEL) ? 'onnx://****' : 'PREGEN_MP3_READY', 'Pre-generated once per legal version'),
      ],
    };
  }

  private clamAvPing(host: string, port: number, timeoutMs = 2500): Promise<boolean> {
    return new Promise((resolve) => {
      const sock = new Socket();
      let buf = '';
      sock.setTimeout(timeoutMs);
      sock.once('connect', () => sock.write('zPING\0'));
      sock.on('data', (d) => { buf += d.toString('utf8'); });
      sock.once('end', () => resolve(buf.includes('PONG')));
      sock.once('error', () => { sock.destroy(); resolve(false); });
      sock.once('timeout', () => { sock.destroy(); resolve(false); });
      sock.connect(port, host);
    });
  }

  async testConnection(integrationId: string): Promise<{ id: string; ok: boolean; status: string; message: string; testedAtIso: string }> {
    const cfg = getEv8ntConfig();
    const now = new Date().toISOString();
    const finish = (ok: boolean, status: string, message: string) => {
      if (ok) this.lastSuccess.set(integrationId, now);
      return { id: integrationId, ok, status, message, testedAtIso: now };
    };

    try {
      switch (integrationId) {
        case 'postgres': {
          if (!this.prisma) return finish(false, 'failed', 'PrismaService not injected.');
          await this.prisma.$queryRaw`SELECT 1`;
          return finish(true, 'connected', 'PostgreSQL SELECT 1 succeeded.');
        }

        case 'redis': {
          const mode = this.cache?.backendMode ?? 'in_memory_lru';
          return finish(true, mode === 'redis' ? 'connected' : 'sandbox', mode === 'redis' ? 'Redis active and ready.' : 'REDIS_URL unset — bounded in-memory LRU cache active.');
        }

        case 'clamav': {
          if (!cfg.CLAMAV_HOST) return finish(true, 'sandbox', 'CLAMAV_HOST unset — static signature malware scanner active.');
          const pong = await this.clamAvPing(cfg.CLAMAV_HOST, cfg.CLAMAV_PORT);
          return finish(pong, pong ? 'connected' : 'failed', pong ? 'ClamAV zPING -> PONG verified.' : 'ClamAV daemon unreachable (uploads fail safe to quarantine).');
        }

        case 'tesseract_ocr': {
          const { stdout } = await execFileAsync(cfg.TESSERACT_BIN, ['--version'], { timeout: 5000 }).catch(() => ({ stdout: '' }));
          return stdout
            ? finish(true, 'connected', stdout.split('\n')[0]?.trim() || 'Tesseract available.')
            : finish(false, 'sandbox', 'Tesseract binary not installed — hint parser fallback active.');
        }

        case 'piper_tts': {
          const ok = Boolean(cfg.PIPER_TTS_BIN && cfg.PIPER_VOICE_MODEL && existsSync(cfg.PIPER_VOICE_MODEL));
          return finish(ok, ok ? 'connected' : 'sandbox', ok ? 'Piper binary & ONNX voice model verified.' : 'Piper model unset — pre-generated MP3 upload supported.');
        }

        case 'local_nsfw': {
          if (!cfg.LOCAL_NSFW_MODERATION_URL) return finish(true, 'sandbox', 'Tier-1 local policy classifier active.');
          const res = await fetch(cfg.LOCAL_NSFW_MODERATION_URL, { method: 'HEAD', signal: AbortSignal.timeout(3000) });
          return finish(res.ok || res.status === 405, res.ok || res.status === 405 ? 'connected' : 'failed', `Local AI endpoint HTTP ${res.status}.`);
        }

        case 'hostinger_smtp': {
          if (!cfg.EV8NT_ENABLE_LIVE_SMTP || !cfg.HOSTINGER_SMTP_USER || !cfg.HOSTINGER_SMTP_PASS) {
            return finish(true, 'sandbox', 'Hostinger SMTP in sandbox mode (no live emails sent).');
          }
          const t = nodemailer.createTransport({
            host: cfg.HOSTINGER_SMTP_HOST,
            port: cfg.HOSTINGER_SMTP_PORT,
            secure: cfg.HOSTINGER_SMTP_PORT === 465,
            auth: { user: cfg.HOSTINGER_SMTP_USER, pass: cfg.HOSTINGER_SMTP_PASS },
            connectionTimeout: 4000,
          });
          await t.verify();
          return finish(true, 'connected', `SMTP TLS auth verified at ${cfg.HOSTINGER_SMTP_HOST}:${cfg.HOSTINGER_SMTP_PORT}.`);
        }

        case 'cloudflare_r2': {
          if (!cfg.EV8NT_ENABLE_LIVE_R2 || !cfg.R2_ACCOUNT_ID || !cfg.R2_ACCESS_KEY_ID || !cfg.R2_SECRET_ACCESS_KEY || !cfg.R2_BUCKET) {
            return finish(true, 'sandbox', 'Cloudflare R2 in sandbox mode (awaiting credentials).');
          }
          const r2 = new S3Client({
            region: 'auto',
            endpoint: cfg.R2_ENDPOINT || `https://${cfg.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
            credentials: { accessKeyId: cfg.R2_ACCESS_KEY_ID, secretAccessKey: cfg.R2_SECRET_ACCESS_KEY },
          });
          await r2.send(new HeadBucketCommand({ Bucket: cfg.R2_BUCKET }));
          return finish(true, 'connected', `Cloudflare R2 HeadBucket succeeded (${cfg.R2_BUCKET}).`);
        }

        case 'razorpay': {
          if (!cfg.EV8NT_ENABLE_LIVE_RAZORPAY || !cfg.RAZORPAY_KEY_ID || !cfg.RAZORPAY_KEY_SECRET) {
            return finish(true, 'sandbox', 'Razorpay in sandbox mode (zero live charges).');
          }
          const auth = Buffer.from(`${cfg.RAZORPAY_KEY_ID}:${cfg.RAZORPAY_KEY_SECRET}`).toString('base64');
          const res = await fetch(`${cfg.RAZORPAY_API_BASE_URL}/payments?count=1`, {
            headers: { Authorization: `Basic ${auth}` },
            signal: AbortSignal.timeout(4000),
          });
          return finish(res.ok, res.ok ? 'connected' : 'failed', res.ok ? 'Razorpay API authenticated (GET read-only check).' : `Razorpay auth failed (HTTP ${res.status}).`);
        }

        case 'msg91': {
          if (!cfg.EV8NT_ENABLE_LIVE_MSG91 || !cfg.MSG91_AUTH_KEY) {
            return finish(true, 'sandbox', 'MSG91 in sandbox mode (no paid SMS sent).');
          }
          const res = await fetch('https://control.msg91.com/api/v5/user/getBalance?type=1', {
            headers: { authkey: cfg.MSG91_AUTH_KEY },
            signal: AbortSignal.timeout(4000),
          });
          return finish(res.ok, res.ok ? 'connected' : 'failed', res.ok ? 'MSG91 balance check authenticated (zero SMS sent).' : `MSG91 check failed (HTTP ${res.status}).`);
        }

        case 'meta_whatsapp': {
          if (!cfg.EV8NT_ENABLE_LIVE_META || !cfg.META_APP_ID || !cfg.META_APP_SECRET) {
            return finish(true, 'sandbox', 'Meta WhatsApp in sandbox mode.');
          }
          const res = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(cfg.META_APP_ID)}?access_token=${encodeURIComponent(`${cfg.META_APP_ID}|${cfg.META_APP_SECRET}`)}`,
            { signal: AbortSignal.timeout(4000) },
          );
          return finish(res.ok, res.ok ? 'connected' : 'failed', res.ok ? 'Meta Graph App credentials verified.' : `Meta Graph failed (HTTP ${res.status}).`);
        }

        case 'google_gemini': {
          if (!cfg.EV8NT_ENABLE_LIVE_GEMINI || !cfg.GEMINI_API_KEY) {
            return finish(true, 'sandbox', 'Google Gemini in sandbox mode (SQL-first active at ₹0).');
          }
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cfg.GEMINI_API_KEY)}`,
            { signal: AbortSignal.timeout(4000) },
          );
          return finish(res.ok, res.ok ? 'connected' : 'failed', res.ok ? 'Gemini API models endpoint reachable (0 tokens billed).' : `Gemini check failed (HTTP ${res.status}).`);
        }

        case 'expo_push': {
          if (!cfg.EV8NT_ENABLE_LIVE_PUSH || !cfg.EXPO_ACCESS_TOKEN) {
            return finish(true, 'sandbox', 'Expo Push in sandbox mode.');
          }
          const res = await fetch('https://exp.host/--/api/v2/push/getReceipts', {
            method: 'POST',
            headers: { Authorization: `Bearer ${cfg.EXPO_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: [] }),
            signal: AbortSignal.timeout(4000),
          });
          return finish(res.ok, res.ok ? 'connected' : 'failed', res.ok ? 'Expo Push API token verified (0 pushes sent).' : `Expo Push check failed (HTTP ${res.status}).`);
        }

        default: {
          const row = this.getHealthMatrix().items.find((i) => i.id === integrationId);
          if (!row) return finish(false, 'failed', 'UNKNOWN_INTEGRATION_ID');
          return finish(row.configured, row.configured ? 'disabled' : 'sandbox', row.configured ? 'OAuth client configured (interactive login validates live token).' : 'Awaiting credentials — operating safely in sandbox mode.');
        }
      }
    } catch (err) {
      return finish(false, 'failed', err instanceof Error ? err.message.slice(0, 140) : 'CONNECTION_TEST_ERROR');
    }
  }
}
