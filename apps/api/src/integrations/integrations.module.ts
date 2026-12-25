/**
 * Central NestJS DI Module — HOSTINGER-FIRST DEFAULT ARCHITECTURE (Approved 25 Dec 2026)
 *
 * Active Launch Stack (`EV8NT_CLOUD_PROFILE=hostinger`, default):
 *   - Hosting:    Existing Hostinger KVM VPS (Docker Compose + Caddy auto-TLS)
 *   - Email:      Hostinger SMTP (`nodemailer`) + subscriber-owned Google/M365 OAuth
 *   - Storage:    Cloudflare R2 (S3-API compatible, 10 GB free, $0 unlimited egress)
 *   - OCR:        Tesseract OCR (Apache 2.0 local CLI, selective ticket OCR only)
 *   - Legal TTS:  Piper TTS (MIT local neural TTS, cached once per version)
 *   - Moderation: ClamAV (malware) + Local MIT AI NSFW Classifier + Human Review Queue
 *   - Ask EV8NT:  PostgreSQL SQL-first grounder + Google Gemini API (Paid ZDR narrative only)
 *   - Payments:   Razorpay Dynamic UPI QR
 *   - SMS/OTP:    MSG91 (India DLT)
 *   - WhatsApp:   Meta WhatsApp Cloud API (Embedded Signup, subscriber direct billing)
 *   - Push:       Expo Push Service -> Firebase FCM / Apple APNs
 *
 * Archived Scale-Out Stack (`EV8NT_CLOUD_PROFILE=aws`):
 *   All AWS adapters remain intact in `production-adapters.ts` + `infra/terraform/ap-south-1/`.
 */
import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AwsPollySandboxAdapter,
  MetaWhatsAppSandboxAdapter,
  Msg91SandboxOtpAdapter,
  OAuthSesEmailSandboxAdapter,
  QuarantineSafeModerationAdapter,
  RazorpaySandboxUpiAdapter,
  ReadOnlyGroundedSandboxLlmAdapter,
  S3PresignSandboxAdapter,
  StructuredOcrSandboxAdapter,
} from './adapters.js';
import {
  CloudflareR2StorageAdapter,
  GoogleGeminiLlmAdapter,
  HostingerSmtpEmailAdapter,
  PiperTtsPolicyAudioAdapter,
  TesseractOcrAdapter,
} from './hostinger-first-adapters.js';
import {
  AwsBedrockProductionLlmAdapter,
  AwsPollyProductionAudioAdapter,
  AwsS3ProductionPresignAdapter,
  AwsSesProductionEmailAdapter,
  AwsTextractProductionOcrAdapter,
  MetaWhatsAppProductionAdapter,
  Msg91ProductionOtpAdapter,
  RazorpayProductionUpiAdapter,
} from './production-adapters.js';
import { Ev8ntCacheService } from './ev8nt-cache.service.js';
import { MediaSecurityService } from './media-security.service.js';
import { PushNotificationService } from './push-notification.service.js';
import { IntegrationHealthService } from '../config/integration-health.service.js';

export const EV8NT_ADAPTER_TOKENS = {
  OTP: 'EV8NT_OTP_ADAPTER',
  UPI: 'EV8NT_UPI_ADAPTER',
  WHATSAPP: 'EV8NT_WHATSAPP_ADAPTER',
  EMAIL: 'EV8NT_EMAIL_ADAPTER',
  POLLY: 'EV8NT_POLLY_ADAPTER',
  MODERATION: 'EV8NT_MODERATION_ADAPTER',
  S3_PRESIGN: 'EV8NT_S3_PRESIGN_ADAPTER',
  OCR: 'EV8NT_OCR_ADAPTER',
  LLM: 'EV8NT_LLM_ADAPTER',
} as const;

const isAwsScaleProfile = () => process.env.EV8NT_CLOUD_PROFILE === 'aws';

@Global()
@Module({
  providers: [
    PrismaService,
    Ev8ntCacheService,
    MediaSecurityService,
    PushNotificationService,
    IntegrationHealthService,
    {
      provide: EV8NT_ADAPTER_TOKENS.OTP,
      useFactory: () =>
        process.env.EV8NT_ENABLE_LIVE_MSG91 === 'true' && process.env.MSG91_AUTH_KEY
          ? new Msg91ProductionOtpAdapter()
          : new Msg91SandboxOtpAdapter(),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.UPI,
      useFactory: () =>
        process.env.EV8NT_ENABLE_LIVE_RAZORPAY === 'true' && process.env.RAZORPAY_KEY_ID
          ? new RazorpayProductionUpiAdapter()
          : new RazorpaySandboxUpiAdapter(),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.WHATSAPP,
      useFactory: () =>
        process.env.EV8NT_ENABLE_LIVE_META === 'true' && process.env.META_APP_ID
          ? new MetaWhatsAppProductionAdapter()
          : new MetaWhatsAppSandboxAdapter(),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.EMAIL,
      useFactory: () => {
        if (isAwsScaleProfile() && process.env.EV8NT_ENABLE_LIVE_SES === 'true') {
          return new AwsSesProductionEmailAdapter();
        }
        if (process.env.EV8NT_ENABLE_LIVE_SMTP === 'true' && process.env.HOSTINGER_SMTP_USER && process.env.HOSTINGER_SMTP_PASS) {
          return new HostingerSmtpEmailAdapter();
        }
        return new OAuthSesEmailSandboxAdapter();
      },
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.POLLY,
      useFactory: () => {
        if (isAwsScaleProfile() && process.env.EV8NT_ENABLE_LIVE_AWS === 'true') {
          return new AwsPollyProductionAudioAdapter();
        }
        if (process.env.EV8NT_ENABLE_PIPER_TTS === 'true') {
          return new PiperTtsPolicyAudioAdapter();
        }
        return new AwsPollySandboxAdapter();
      },
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.MODERATION,
      useFactory: () => new QuarantineSafeModerationAdapter(),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.S3_PRESIGN,
      useFactory: () => {
        if (isAwsScaleProfile() && process.env.EV8NT_ENABLE_LIVE_AWS === 'true') {
          return new AwsS3ProductionPresignAdapter();
        }
        if (process.env.EV8NT_ENABLE_LIVE_R2 === 'true' && process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID) {
          return new CloudflareR2StorageAdapter();
        }
        return new S3PresignSandboxAdapter();
      },
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.OCR,
      useFactory: () => {
        if (isAwsScaleProfile() && process.env.EV8NT_ENABLE_LIVE_AWS === 'true') {
          return new AwsTextractProductionOcrAdapter();
        }
        if (process.env.EV8NT_ENABLE_TESSERACT_OCR === 'true') {
          return new TesseractOcrAdapter();
        }
        return new StructuredOcrSandboxAdapter();
      },
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.LLM,
      useFactory: () => {
        if (isAwsScaleProfile() && process.env.EV8NT_ENABLE_LIVE_BEDROCK === 'true') {
          return new AwsBedrockProductionLlmAdapter();
        }
        if (process.env.EV8NT_ENABLE_LIVE_GEMINI === 'true' && process.env.GEMINI_API_KEY) {
          return new GoogleGeminiLlmAdapter();
        }
        return new ReadOnlyGroundedSandboxLlmAdapter();
      },
    },
  ],
  exports: [
    PrismaService,
    Ev8ntCacheService,
    MediaSecurityService,
    PushNotificationService,
    IntegrationHealthService,
    ...Object.values(EV8NT_ADAPTER_TOKENS),
  ],
})
export class IntegrationsModule {}
