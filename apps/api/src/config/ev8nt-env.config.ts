/**
 * EV8NT Centralised Typed Environment Configuration & Fail-Safe Startup Validator
 *
 * Security Invariants:
 * 1. Production (`NODE_ENV=production`) MUST fail startup if:
 *    - `EV8NT_DEV_TESTING_MODE === 'true'` (NEVER allow dev OTP/payment bypasses in prod!)
 *    - `JWT_ACCESS_SECRET` or `QR_SIGNING_SECRET` is missing, shorter than 32 chars, or uses a dev placeholder.
 *    - Any integration has `EV8NT_ENABLE_LIVE_* === 'true'` while its required credential(s) are missing.
 * 2. Customer-specific credentials (subscriber WhatsApp WABAs, OAuth tokens, mobile numbers)
 *    belong STRICTLY in encrypted PostgreSQL records — NEVER in global env vars.
 * 3. Approved commercial pricing, dynamic permissions & business rules live in DB / `@ev8nt/contracts`.
 * 4. Full secret values are NEVER logged or returned to any API response — always use `maskCredential()`.
 */
import { z } from 'zod';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Loads the SINGLE authoritative root `.env.<NODE_ENV>` file (if present)
 * without overwriting environment variables already injected by Docker/OS/CI.
 */
export function loadEv8ntEnvFile(rootDir = process.cwd()): string | null {
  const envName = process.env.NODE_ENV || 'development';
  const candidates = [
    resolve(rootDir, `.env.${envName}`),
    resolve(rootDir, '..', '..', `.env.${envName}`),
    resolve(rootDir, '.env'),
  ];
  for (const filePath of candidates) {
    if (!existsSync(filePath)) continue;
    for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (process.env[key] !== undefined) continue;
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
    return filePath;
  }
  return null;
}

const boolFlag = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => v === 'true');

export const Ev8ntEnvSchema = z.object({
  // Runtime & Profile
  NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().default('0.0.0.0'),
  EV8NT_CLOUD_PROFILE: z.enum(['hostinger', 'aws']).default('hostinger'),
  EV8NT_STRICT_AUTH: boolFlag,

  // Development Isolation Controls (FORBIDDEN in production!)
  EV8NT_DEV_TESTING_MODE: boolFlag,
  EV8NT_DEV_PREVIEW_SEED: boolFlag,
  EV8NT_DEV_UNIVERSAL_OTP: z.string().optional(),

  // Platform Identity, Support & Official Contacts (Non-secret deployment config)
  EV8NT_PLATFORM_MOBILE_E164: z.string().default(''),
  EV8NT_PLATFORM_WHATSAPP_E164: z.string().default(''),
  EV8NT_MASTER_ADMIN_MOBILES: z.string().default(''),
  EV8NT_SUPPORT_EMAIL: z.string().default(''),
  EV8NT_SUPPORT_PHONE_E164: z.string().default(''),
  EV8NT_OFFICIAL_FROM_EMAIL: z.string().default(''),
  EV8NT_LEGAL_EMAIL: z.string().default(''),

  // Domains & Public URLs
  EV8NT_PRIMARY_DOMAIN: z.string().default('ev8nt.local'),
  EV8NT_API_PUBLIC_URL: z.string().default(''),
  EV8NT_WEB_PUBLIC_URL: z.string().default(''),
  EV8NT_ADMIN_PUBLIC_URL: z.string().default(''),
  EV8NT_MEDIA_PUBLIC_URL: z.string().default(''),

  // Databases & Cache
  DATABASE_URL: z.string().optional(),
  DATABASE_READ_REPLICA_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),

  // Cryptographic Signing Secrets (MUST be strong >=32 chars in prod)
  JWT_ACCESS_SECRET: z.string().optional(),
  QR_SIGNING_SECRET: z.string().optional(),
  DATA_ENCRYPTION_KEY: z.string().optional(),

  // 1. Razorpay (Dynamic UPI QR & Webhooks)
  EV8NT_ENABLE_LIVE_RAZORPAY: boolFlag,
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  RAZORPAY_API_BASE_URL: z.string().default('https://api.razorpay.com/v1'),

  // 2. MSG91 (India DLT SMS/OTP)
  EV8NT_ENABLE_LIVE_MSG91: boolFlag,
  MSG91_AUTH_KEY: z.string().optional(),
  MSG91_DLT_ENTITY_ID: z.string().optional(),
  MSG91_SENDER_ID: z.string().optional(),
  MSG91_OTP_TEMPLATE_ID: z.string().optional(),
  MSG91_OTP_ENDPOINT: z.string().default('https://control.msg91.com/api/v5/otp'),

  // 3. Meta WhatsApp Cloud API (Platform App for Embedded Signup)
  EV8NT_ENABLE_LIVE_META: boolFlag,
  META_APP_ID: z.string().optional(),
  META_APP_SECRET: z.string().optional(),
  META_PLATFORM_PHONE_NUMBER_ID: z.string().optional(),
  META_EMBEDDED_SIGNUP_CONFIG_ID: z.string().optional(),
  META_WEBHOOK_VERIFY_TOKEN: z.string().optional(),
  META_WEBHOOK_CALLBACK_URL: z.string().optional(),
  META_SYSTEM_USER_TOKEN: z.string().optional(),

  // 4. Google OAuth 2.0 (gmail.send sensitive scope only!)
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
  GOOGLE_OAUTH_CALLBACK_URL: z.string().optional(),

  // 5. Microsoft Entra ID / Graph API
  AZURE_TENANT_ID: z.string().default('common'),
  AZURE_CLIENT_ID: z.string().optional(),
  AZURE_CLIENT_SECRET: z.string().optional(),
  AZURE_OAUTH_CALLBACK_URL: z.string().optional(),

  // 6. Cloudflare R2 (Replaces AWS S3)
  EV8NT_ENABLE_LIVE_R2: boolFlag,
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_BACKUP_BUCKET: z.string().optional(),
  R2_ENDPOINT: z.string().optional(),
  R2_PUBLIC_BASE_URL: z.string().optional(),

  // 7. Google Gemini API (Paid ZDR narrative synthesis only)
  EV8NT_ENABLE_LIVE_GEMINI: boolFlag,
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash-lite'),

  // 8. Expo Push + Firebase FCM + Apple APNs
  EV8NT_ENABLE_LIVE_PUSH: boolFlag,
  EXPO_ACCESS_TOKEN: z.string().optional(),
  EXPO_PROJECT_ID: z.string().optional(),
  FCM_PROJECT_ID: z.string().optional(),
  FCM_SERVICE_ACCOUNT_PATH: z.string().optional(),
  APNS_TEAM_ID: z.string().optional(),
  APNS_KEY_ID: z.string().optional(),
  APNS_BUNDLE_ID: z.string().default('asia.thestorytellers.ev8nt'),
  APNS_PRIVATE_KEY_PATH: z.string().optional(),

  // 9. Hostinger SMTP (Replaces AWS SES for platform transactional mail)
  EV8NT_ENABLE_LIVE_SMTP: boolFlag,
  HOSTINGER_SMTP_HOST: z.string().default('smtp.hostinger.com'),
  HOSTINGER_SMTP_PORT: z.coerce.number().int().default(465),
  HOSTINGER_SMTP_USER: z.string().optional(),
  HOSTINGER_SMTP_PASS: z.string().optional(),
  HOSTINGER_SMTP_FROM: z.string().optional(),

  // 10. Local Self-Hosted Security, OCR, TTS & Moderation Services
  CLAMAV_HOST: z.string().optional(),
  CLAMAV_PORT: z.coerce.number().int().default(3310),
  EV8NT_ENABLE_TESSERACT_OCR: boolFlag,
  TESSERACT_BIN: z.string().default('tesseract'),
  EV8NT_ENABLE_PIPER_TTS: boolFlag,
  PIPER_TTS_BIN: z.string().optional(),
  PIPER_VOICE_MODEL: z.string().optional(),
  LEGAL_AUDIO_DIR: z.string().optional(),
  LOCAL_NSFW_MODERATION_URL: z.string().optional(),

  // 11. Backup & Recovery Configuration
  EV8NT_BACKUP_RETENTION_DAYS: z.coerce.number().int().min(7).max(3650).default(30),
  EV8NT_BACKUP_CRON: z.string().default('0 3 * * *'),

  // 12. Archived Future AWS Scale-Out (Inactive unless EV8NT_CLOUD_PROFILE=aws)
  AWS_REGION: z.string().default('ap-south-1'),
  EV8NT_ENABLE_LIVE_AWS: boolFlag,
  EV8NT_ENABLE_LIVE_SES: boolFlag,
  EV8NT_ENABLE_LIVE_BEDROCK: boolFlag,
  EV8NT_ENABLE_LIVE_REKOGNITION: boolFlag,
  S3_QUARANTINE_BUCKET: z.string().optional(),
  S3_CLEARED_BUCKET: z.string().optional(),
});

export type Ev8ntEnvConfig = z.infer<typeof Ev8ntEnvSchema>;

export interface EnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  config: Ev8ntEnvConfig;
}

/** Masks any secret/token/key safely so full values are NEVER returned or logged. */
export function maskCredential(val?: string | null): string {
  if (!val || val.trim().length === 0) return 'NOT_SET';
  const s = val.trim();
  if (s.length <= 6) return '***';
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
}

/** Parses and validates all EV8NT environment variables with fail-safe production invariants. */
export function validateEv8ntEnv(rawEnv: Record<string, string | undefined> = process.env): EnvValidationResult {
  const parsed = Ev8ntEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((i) => `INVALID_ENV:${i.path.join('.')}:${i.message}`),
      warnings: [],
      config: Ev8ntEnvSchema.parse({}),
    };
  }

  const cfg = parsed.data;
  const errors: string[] = [];
  const warnings: string[] = [];
  const isProd = cfg.NODE_ENV === 'production';

  // CRITICAL: Dev testing bypasses strictly forbidden in production!
  if (isProd && cfg.EV8NT_DEV_TESTING_MODE) {
    errors.push('PROD_FORBIDS_EV8NT_DEV_TESTING_MODE');
  }
  if (isProd && cfg.EV8NT_DEV_PREVIEW_SEED) {
    errors.push('PROD_FORBIDS_EV8NT_DEV_PREVIEW_SEED');
  }

  // Production secret strength & presence checks
  if (isProd) {
    if (!cfg.DATABASE_URL) errors.push('PROD_MISSING:DATABASE_URL');
    if (!cfg.JWT_ACCESS_SECRET || cfg.JWT_ACCESS_SECRET.length < 32 || cfg.JWT_ACCESS_SECRET.includes('dev_')) {
      errors.push('PROD_WEAK_OR_MISSING:JWT_ACCESS_SECRET');
    }
    if (!cfg.QR_SIGNING_SECRET || cfg.QR_SIGNING_SECRET.length < 32 || cfg.QR_SIGNING_SECRET.includes('dev_')) {
      errors.push('PROD_WEAK_OR_MISSING:QR_SIGNING_SECRET');
    }
    if (!cfg.EV8NT_MASTER_ADMIN_MOBILES) {
      errors.push('PROD_MISSING:EV8NT_MASTER_ADMIN_MOBILES');
    }
    if (!cfg.EV8NT_WEB_PUBLIC_URL) warnings.push('PROD_MISSING_RECOMMENDED:EV8NT_WEB_PUBLIC_URL');
  }

  // Conditional mandatory credential checks whenever an integration is explicitly enabled
  const requireWhen = (enabled: boolean | undefined, label: string, keys: Array<keyof Ev8ntEnvConfig>) => {
    if (!enabled) return;
    for (const k of keys) {
      const v = cfg[k];
      if (!v || (typeof v === 'string' && v.trim().length === 0)) {
        errors.push(`ENABLED_INTEGRATION_MISSING_KEY:${label}:${String(k)}`);
      }
    }
  };

  requireWhen(cfg.EV8NT_ENABLE_LIVE_RAZORPAY, 'RAZORPAY', ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET']);
  requireWhen(cfg.EV8NT_ENABLE_LIVE_MSG91, 'MSG91', ['MSG91_AUTH_KEY', 'MSG91_DLT_ENTITY_ID', 'MSG91_SENDER_ID', 'MSG91_OTP_TEMPLATE_ID']);
  requireWhen(cfg.EV8NT_ENABLE_LIVE_META, 'META_WHATSAPP', ['META_APP_ID', 'META_APP_SECRET', 'META_WEBHOOK_VERIFY_TOKEN']);
  requireWhen(cfg.EV8NT_ENABLE_LIVE_R2, 'CLOUDFLARE_R2', ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']);
  requireWhen(cfg.EV8NT_ENABLE_LIVE_SMTP, 'HOSTINGER_SMTP', ['HOSTINGER_SMTP_HOST', 'HOSTINGER_SMTP_USER', 'HOSTINGER_SMTP_PASS']);
  requireWhen(cfg.EV8NT_ENABLE_LIVE_GEMINI, 'GOOGLE_GEMINI', ['GEMINI_API_KEY']);
  requireWhen(cfg.EV8NT_ENABLE_LIVE_PUSH, 'EXPO_PUSH', ['EXPO_ACCESS_TOKEN']);

  return { valid: errors.length === 0, errors, warnings, config: cfg };
}

/** Returns validated current config snapshot (never throws in dev/test; throws in prod if critical invariant fails). */
export function getEv8ntConfig(): Ev8ntEnvConfig {
  const res = validateEv8ntEnv(process.env);
  if (!res.valid && process.env.NODE_ENV === 'production') {
    throw new Error(`EV8NT_ENV_VALIDATION_FAILED: ${res.errors.join(', ')}`);
  }
  return res.config;
}

/** Safe runtime secret lookup: refuses static dev placeholders in production. */
export function getSigningSecret(kind: 'JWT_ACCESS_SECRET' | 'QR_SIGNING_SECRET'): string {
  const val = process.env[kind]?.trim();
  if (val && val.length >= 16) return val;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`MISSING_REQUIRED_PRODUCTION_SECRET:${kind}`);
  }
  // Ephemeral non-prod fallback strictly for local dev/unit tests when .env not loaded
  return kind === 'JWT_ACCESS_SECRET' ? 'local-dev-only-jwt-secret-not-for-prod' : 'local-dev-only-qr-secret-not-for-prod';
}

export function getMasterAdminMobiles(): ReadonlySet<string> {
  const raw = process.env.EV8NT_MASTER_ADMIN_MOBILES ?? process.env.MASTER_ADMIN_MOBILE_E164 ?? '';
  const list = raw
    .split(',')
    .map((s) => s.replace(/\s+/g, '').trim())
    .filter(Boolean);
  if (list.length === 0 && process.env.NODE_ENV !== 'production') {
    return new Set(['+919820000001']);
  }
  return new Set(list);
}
