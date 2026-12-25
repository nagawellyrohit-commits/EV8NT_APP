/**
 * Centralised Environment Configuration, Fail-Safe Validation, Provider Integration Health,
 * and Local OCR / Malware / Content Moderation / Legal Audio Validation Suite.
 */
import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { isAllowedPublicClientEnvKey } from '@ev8nt/contracts';
import { maskCredential, validateEv8ntEnv } from './config/ev8nt-env.config.js';
import { IntegrationHealthService } from './config/integration-health.service.js';
import { MediaSecurityService } from './integrations/media-security.service.js';
import { PiperTtsPolicyAudioAdapter, TesseractOcrAdapter } from './integrations/hostinger-first-adapters.js';

describe('Centralised Env Config & Fail-Safe Security Validation', () => {
  it('blocks production startup if dev testing bypasses or weak secrets are set', () => {
    const badProd = validateEv8ntEnv({
      NODE_ENV: 'production',
      EV8NT_DEV_TESTING_MODE: 'true',
      EV8NT_DEV_PREVIEW_SEED: 'true',
      JWT_ACCESS_SECRET: 'ev8nt_dev_short',
      QR_SIGNING_SECRET: 'short',
    });
    expect(badProd.valid).toBe(false);
    expect(badProd.errors).toContain('PROD_FORBIDS_EV8NT_DEV_TESTING_MODE');
    expect(badProd.errors).toContain('PROD_FORBIDS_EV8NT_DEV_PREVIEW_SEED');
    expect(badProd.errors).toContain('PROD_WEAK_OR_MISSING:JWT_ACCESS_SECRET');
    expect(badProd.errors).toContain('PROD_WEAK_OR_MISSING:QR_SIGNING_SECRET');
    expect(badProd.errors).toContain('PROD_MISSING:DATABASE_URL');
    expect(badProd.errors).toContain('PROD_MISSING:EV8NT_MASTER_ADMIN_MOBILES');
  });

  it('requires mandatory credentials whenever any live integration flag is enabled', () => {
    const missing = validateEv8ntEnv({
      NODE_ENV: 'staging',
      EV8NT_ENABLE_LIVE_RAZORPAY: 'true',
      EV8NT_ENABLE_LIVE_MSG91: 'true',
      EV8NT_ENABLE_LIVE_R2: 'true',
      EV8NT_ENABLE_LIVE_GEMINI: 'true',
    });
    expect(missing.valid).toBe(false);
    expect(missing.errors).toContain('ENABLED_INTEGRATION_MISSING_KEY:RAZORPAY:RAZORPAY_KEY_ID');
    expect(missing.errors).toContain('ENABLED_INTEGRATION_MISSING_KEY:MSG91:MSG91_DLT_ENTITY_ID');
    expect(missing.errors).toContain('ENABLED_INTEGRATION_MISSING_KEY:CLOUDFLARE_R2:R2_BUCKET');
    expect(missing.errors).toContain('ENABLED_INTEGRATION_MISSING_KEY:GOOGLE_GEMINI:GEMINI_API_KEY');
  });

  it('accepts valid strict production configuration with Hostinger-first defaults', () => {
    const ok = validateEv8ntEnv({
      NODE_ENV: 'production',
      EV8NT_CLOUD_PROFILE: 'hostinger',
      EV8NT_DEV_TESTING_MODE: 'false',
      EV8NT_DEV_PREVIEW_SEED: 'false',
      DATABASE_URL: 'postgresql://ev8nt:strongpass@postgres:5432/ev8nt_prod',
      JWT_ACCESS_SECRET: 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90',
      QR_SIGNING_SECRET: 'f0e1d2c3b4a5968778695a4b3c2d1e0ff0e1d2c3b4a5968778695a4b3c2d1e0f',
      EV8NT_MASTER_ADMIN_MOBILES: '+919900000001',
      EV8NT_WEB_PUBLIC_URL: 'https://ev8nt.com',
    });
    expect(ok.valid).toBe(true);
    expect(ok.errors).toHaveLength(0);
  });

  it('masks all credentials safely and reports integration health without leaking secrets', async () => {
    expect(maskCredential('')).toBe('NOT_SET');
    expect(maskCredential('rzp_live_1234567890abcdef')).toBe('rzp****def');
    expect(maskCredential('short')).toBe('***');

    const healthSvc = new IntegrationHealthService();
    const matrix = healthSvc.getHealthMatrix();
    expect(matrix.items.length).toBeGreaterThanOrEqual(15);
    const json = JSON.stringify(matrix);
    expect(json).not.toContain('local-dev-only-jwt-secret');

    const testClam = await healthSvc.testConnection('clamav');
    expect(testClam.ok).toBe(true);
    expect(testClam.status).toBe('sandbox');
  });

  it('validates representative local OCR, malware, content moderation, and legal audio data', async () => {
    const ocr = new TesseractOcrAdapter();
    const res = await ocr.extractTicketFields({
      fileName: 'flight_ticket_6E512_BOM-GOI_2026-12-30.pdf',
      mimeType: 'application/pdf',
      rawTextHint: 'PNR XY7Z89 Passenger Test',
    });
    expect(res.carrier).toBe('6E512');
    expect(res.origin).toBe('BOM');
    expect(res.destination).toBe('GOI');
    expect(res.travelDate).toBe('2026-12-30');

    const mod = new MediaSecurityService();
    const eicar = await mod.evaluateUpload({
      s3Bucket: 'r2-quarantine',
      s3Key: 'uploads/test.pdf',
      mimeType: 'application/pdf',
      visibility: 'private',
      sampleBase64: Buffer.from('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*').toString('base64'),
    });
    expect(eicar.malwareStatus).toBe('infected');

    const nsfw = await mod.evaluateUpload({
      s3Bucket: 'r2-quarantine',
      s3Key: 'uploads/explicit_demo.jpg',
      mimeType: 'image/jpeg',
      visibility: 'public',
    });
    expect(nsfw.malwareStatus).toBe('clean');
    expect(nsfw.moderationStatus).toBe('quarantined');

    const tts = new PiperTtsPolicyAudioAdapter();
    const syn = await tts.synthesizeVersionAudio({
      documentVersionId: 'privacy-v1',
      kind: 'full',
      text: 'EV8NT DPDP privacy policy read aloud verification text.',
    });
    expect(syn.audioS3Key).toContain('privacy-v1-full.mp3');
    expect(syn.durationSec).toBeGreaterThanOrEqual(5);
  });

  it('enforces client public env allowlist and executes genuine live provider connectivity probes when enabled', async () => {
    expect(isAllowedPublicClientEnvKey('EXPO_PUBLIC_API_URL')).toBe(true);
    expect(isAllowedPublicClientEnvKey('NEXT_PUBLIC_API_URL')).toBe(true);
    expect(isAllowedPublicClientEnvKey('EXPO_PUBLIC_RAZORPAY_KEY_SECRET')).toBe(false);
    expect(isAllowedPublicClientEnvKey('JWT_ACCESS_SECRET')).toBe(false);

    const prevEnv = { ...process.env };
    try {
      process.env.EV8NT_ENABLE_LIVE_RAZORPAY = 'true';
      process.env.RAZORPAY_KEY_ID = 'rzp_test_abc12345';
      process.env.RAZORPAY_KEY_SECRET = 'secret_test_xyz987';
      process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_1234';
      process.env.EV8NT_ENABLE_LIVE_GEMINI = 'true';
      process.env.GEMINI_API_KEY = 'gem_test_key_0001';

      const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
      vi.stubGlobal('fetch', mockFetch);

      const svc = new IntegrationHealthService();
      const rp = await svc.testConnection('razorpay');
      expect(rp.ok).toBe(true);
      expect(rp.status).toBe('connected');
      expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('/payments?count=1'), expect.any(Object));

      const gm = await svc.testConnection('google_gemini');
      expect(gm.ok).toBe(true);
      expect(gm.status).toBe('connected');
      expect(gm.verificationLevel).toBe('live_connectivity');
      expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('generativelanguage.googleapis.com/v1beta/models'), expect.any(Object));
    } finally {
      vi.restoreAllMocks();
      process.env = prevEnv;
    }
  });

  it('covers Google OAuth, Microsoft Entra, Firebase FCM, and Apple APNs with explicit verificationLevel', async () => {
    const prevEnv = { ...process.env };
    try {
      delete process.env.GOOGLE_OAUTH_CLIENT_ID;
      delete process.env.GOOGLE_OAUTH_CLIENT_SECRET;
      delete process.env.AZURE_CLIENT_ID;
      delete process.env.AZURE_CLIENT_SECRET;
      delete process.env.FCM_PROJECT_ID;
      delete process.env.FCM_SERVICE_ACCOUNT_PATH;
      delete process.env.APNS_TEAM_ID;
      delete process.env.APNS_KEY_ID;
      delete process.env.APNS_PRIVATE_KEY_PATH;

      const svc = new IntegrationHealthService();
      const matrix = svc.getHealthMatrix();
      const ids = matrix.items.map((i) => i.id);
      expect(ids).toContain('google_oauth');
      expect(ids).toContain('microsoft_graph');
      expect(ids).toContain('firebase_fcm');
      expect(ids).toContain('apple_apns');

      // Unset credentials safely report sandbox_fallback
      for (const id of ['google_oauth', 'microsoft_graph', 'firebase_fcm', 'apple_apns']) {
        const res = await svc.testConnection(id);
        expect(res.ok).toBe(true);
        expect(res.status).toBe('sandbox');
        expect(res.verificationLevel).toBe('sandbox_fallback');
      }

      // Invalid formats fail explicitly with credential_validation_only
      process.env.GOOGLE_OAUTH_CLIENT_ID = 'not-a-google-client-id';
      process.env.GOOGLE_OAUTH_CLIENT_SECRET = 'secret-value';
      const badGoogle = await svc.testConnection('google_oauth');
      expect(badGoogle.ok).toBe(false);
      expect(badGoogle.verificationLevel).toBe('credential_validation_only');

      process.env.AZURE_CLIENT_ID = 'not-a-uuid';
      process.env.AZURE_CLIENT_SECRET = 'secret-value';
      const badMs = await svc.testConnection('microsoft_graph');
      expect(badMs.ok).toBe(false);
      expect(badMs.verificationLevel).toBe('credential_validation_only');

      process.env.APNS_TEAM_ID = 'bad';
      process.env.APNS_KEY_ID = 'bad';
      process.env.APNS_PRIVATE_KEY_PATH = '/nonexistent/AuthKey.p8';
      const badApns = await svc.testConnection('apple_apns');
      expect(badApns.ok).toBe(false);
      expect(badApns.verificationLevel).toBe('credential_validation_only');

      process.env.FCM_PROJECT_ID = 'ev8nt-android-test';
      process.env.FCM_SERVICE_ACCOUNT_PATH = '/nonexistent/fcm-sa.json';
      const badFcm = await svc.testConnection('firebase_fcm');
      expect(badFcm.ok).toBe(false);
      expect(badFcm.verificationLevel).toBe('credential_validation_only');

      // Valid formats with OpenID discovery distinguish credential validation from full user-consented send
      process.env.GOOGLE_OAUTH_CLIENT_ID = '123456-abcdef.apps.googleusercontent.com';
      process.env.AZURE_CLIENT_ID = '11111111-2222-3333-4444-555555555555';
      process.env.AZURE_TENANT_ID = 'common';
      const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
      vi.stubGlobal('fetch', mockFetch);

      const okGoogle = await svc.testConnection('google_oauth');
      expect(okGoogle.ok).toBe(true);
      expect(okGoogle.verificationLevel).toBe('credential_validation_only');
      expect(okGoogle.message).toContain('interactive user OAuth consent');

      const okMs = await svc.testConnection('microsoft_graph');
      expect(okMs.ok).toBe(true);
      expect(okMs.verificationLevel).toBe('credential_validation_only');
      expect(okMs.message).toContain('interactive subscriber consent');
    } finally {
      vi.restoreAllMocks();
      process.env = prevEnv;
    }
  });
});
