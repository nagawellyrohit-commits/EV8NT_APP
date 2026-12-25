/**
 * Central NestJS DI Module for ALL 9 External Integration Adapters,
 * Cost-Optimized Dual-Mode Cache, Server-Side Media Security Engine & Expo Push Sender.
 * Automatically picks live production adapters ONLY when explicitly enabled + credentials present.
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

const liveAws = () => process.env.EV8NT_ENABLE_LIVE_AWS === 'true';

@Global()
@Module({
  providers: [
    PrismaService,
    Ev8ntCacheService,
    MediaSecurityService,
    PushNotificationService,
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
      useFactory: () =>
        liveAws() && process.env.EV8NT_ENABLE_LIVE_SES === 'true'
          ? new AwsSesProductionEmailAdapter()
          : new OAuthSesEmailSandboxAdapter(),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.POLLY,
      useFactory: () => (liveAws() ? new AwsPollyProductionAudioAdapter() : new AwsPollySandboxAdapter()),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.MODERATION,
      useFactory: () => new QuarantineSafeModerationAdapter(),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.S3_PRESIGN,
      useFactory: () => (liveAws() ? new AwsS3ProductionPresignAdapter() : new S3PresignSandboxAdapter()),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.OCR,
      useFactory: () => (liveAws() ? new AwsTextractProductionOcrAdapter() : new StructuredOcrSandboxAdapter()),
    },
    {
      provide: EV8NT_ADAPTER_TOKENS.LLM,
      useFactory: () =>
        liveAws() && process.env.EV8NT_ENABLE_LIVE_BEDROCK === 'true'
          ? new AwsBedrockProductionLlmAdapter()
          : new ReadOnlyGroundedSandboxLlmAdapter(),
    },
  ],
  exports: [
    PrismaService,
    Ev8ntCacheService,
    MediaSecurityService,
    PushNotificationService,
    ...Object.values(EV8NT_ADAPTER_TOKENS),
  ],
})
export class IntegrationsModule {}
