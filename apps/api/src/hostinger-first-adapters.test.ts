/**
 * Hostinger-First Replacement Adapters Verification Suite
 * Tests Hostinger SMTP, Cloudflare R2, Tesseract OCR, Piper TTS, Google Gemini
 * and Local MIT AI NSFW Moderation path (zero paid external network calls!).
 */
import 'reflect-metadata';
import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  CloudflareR2StorageAdapter,
  GoogleGeminiLlmAdapter,
  HostingerSmtpEmailAdapter,
  PiperTtsPolicyAudioAdapter,
  TesseractOcrAdapter,
} from './integrations/hostinger-first-adapters.js';
import { MediaSecurityService } from './integrations/media-security.service.js';

describe('Hostinger-First Architecture Replacement Adapters', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.LOCAL_NSFW_MODERATION_URL;
    delete process.env.R2_PUBLIC_BASE_URL;
  });

  it('exposes exact provider names & clean contracts for all 5 Hostinger-first adapters', async () => {
    const smtp = new HostingerSmtpEmailAdapter();
    expect(smtp.providerName).toBe('hostinger_smtp_live');

    process.env.R2_PUBLIC_BASE_URL = 'https://media.ev8nt.com';
    const r2 = new CloudflareR2StorageAdapter();
    expect(r2.providerName).toBe('cloudflare_r2_live');
    const pubUrl = await r2.createPresignedReadUrl({
      bucket: 'ev8nt-prod-media',
      key: 'public/portfolio/stage.webp',
      expiresInSeconds: 300,
    });
    expect(pubUrl.readUrl).toBe('https://media.ev8nt.com/public/portfolio/stage.webp');

    const ocr = new TesseractOcrAdapter();
    expect(ocr.providerName).toBe('tesseract_ocr_local');
    const ticket = await ocr.extractTicketFields({
      fileName: 'AI202_BOM-DEL_2026-12-28_PNR9AB.pdf',
      mimeType: 'application/pdf',
    });
    expect(ticket.origin).toBe('BOM');
    expect(ticket.destination).toBe('DEL');
    expect(ticket.carrier).toBe('AI202');

    const tts = new PiperTtsPolicyAudioAdapter();
    expect(tts.providerName).toBe('piper_tts_local');
    const audio = await tts.synthesizeVersionAudio({
      documentVersionId: 'terms-v2',
      kind: 'synopsis',
      text: 'Plain language EV8NT legal synopsis for Indian English read aloud.',
    });
    expect(audio.audioS3Key).toContain('public/legal-audio/terms-v2-synopsis.mp3');
    expect(audio.durationSec).toBeGreaterThanOrEqual(5);

    const gemini = new GoogleGeminiLlmAdapter();
    expect(gemini.providerName).toBe('google_gemini_live');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'Grounded summary from PG16 report E15.' }] } }],
        }),
      }),
    );
    const ans = await gemini.generateReadOnlyAnswer({
      systemPolicyPrompt: 'Read-only policy',
      userQuery: 'Summarize check-ins',
      authorizedContextJson: '{"checkedIn":42}',
    });
    expect(ans.answerText).toContain('PG16 report E15');
  });

  it('routes image uploads through LOCAL_NSFW_MODERATION_URL and fails safe to quarantine if flagged or unreachable', async () => {
    process.env.LOCAL_NSFW_MODERATION_URL = 'http://127.0.0.1:9999/moderate';
    const svc = new MediaSecurityService();

    // Flagged unsafe -> quarantined (malware clean, safety quarantined)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ safe: false, label: 'explicit', nsfwScore: 0.91 }),
      }),
    );
    const flagged = await svc.evaluateUpload({
      s3Bucket: 'ev8nt-prod-media',
      s3Key: 'quarantine/ws1/photo.jpg',
      mimeType: 'image/jpeg',
      visibility: 'public',
    });
    expect(flagged.malwareStatus).toBe('clean');
    expect(flagged.moderationStatus).toBe('quarantined');
    expect(flagged.moderationEngine).toBe('tier1_plus_local_ai_nsfw');

    // Unreachable local AI moderation -> fail-safe quarantine (never silently publish!)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
    const down = await svc.evaluateUpload({
      s3Bucket: 'ev8nt-prod-media',
      s3Key: 'quarantine/ws1/photo2.jpg',
      mimeType: 'image/jpeg',
      visibility: 'public',
    });
    expect(down.moderationStatus).toBe('quarantined');
    expect(down.reasons[0]).toContain('UNAVAILABLE');
  });
});
