import { describe, expect, it } from 'vitest';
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

describe('External Integration Sandbox Adapters (Provider-Independent Contracts)', () => {
  it('validates all 9 external adapter contracts cleanly without live paid API calls', async () => {
    const otp = await new Msg91SandboxOtpAdapter().sendOtp({ mobileE164: '+919820000002', otpCode: '123456', purpose: 'login' });
    expect(otp.accepted).toBe(true);

    const upi = new RazorpaySandboxUpiAdapter();
    const qr = await upi.createDynamicUpiQr({ intentId: 'int-1234567890', amountPaise: 424800, description: 'PS Annual', expiresInSeconds: 900 });
    expect(qr.upiUri).toContain('am=4248.00');
    expect(upi.verifyWebhookSignature('{}', 'sbx_valid_sig')).toBe(true);
    expect(upi.verifyWebhookSignature('{}', 'forged')).toBe(false);

    const wa = new MetaWhatsAppSandboxAdapter();
    const waConn = await wa.exchangeEmbeddedSignupCode({ code: '123456', establishmentId: 'est-12345678' });
    expect(waConn.wabaId).toContain('waba_sbx_');
    expect((await wa.sendApprovedTemplate({ phoneNumberId: waConn.phoneNumberId, recipientE164: '+919820000099', templateName: 'ev8nt_invite_v1', variables: ['Riya'] })).status).toBe('accepted');
    expect((await wa.sendApprovedTemplate({ phoneNumberId: waConn.phoneNumberId, recipientE164: '+919820000099', templateName: '', variables: [] })).status).toBe('failed');

    const mail = new OAuthSesEmailSandboxAdapter();
    expect((await mail.sendHtmlEmail({ senderAddress: 'events@ev8nt.in', recipientEmail: 'guest@example.com', subject: 'Pass', htmlBody: '<p>Hi</p>' })).status).toBe('accepted');
    expect((await mail.sendHtmlEmail({ senderAddress: 'events@ev8nt.in', recipientEmail: 'invalid', subject: '', htmlBody: '' })).status).toBe('failed');

    const polly = await new AwsPollySandboxAdapter().synthesizeVersionAudio({ documentVersionId: 'terms-v1', kind: 'synopsis', text: 'Plain language legal synopsis test text.' });
    expect(polly.audioS3Key).toContain('.mp3');

    const s3 = new S3PresignSandboxAdapter();
    const up = await s3.createPresignedUploadUrl({ bucket: 'ev8nt-media-ap-south-1', key: 'a/b.jpg', mimeType: 'image/jpeg', expiresInSeconds: 300 });
    expect(up.uploadUrl).toContain('ap-south-1');

    const ocr = await new StructuredOcrSandboxAdapter().extractTicketFields({ fileName: 'AI-805 DEL-BOM 2026-12-27.pdf', mimeType: 'application/pdf' });
    expect(ocr.carrier).toBe('AI-805');
    expect(ocr.origin).toBe('DEL');
    expect(ocr.destination).toBe('BOM');

    const mod = new QuarantineSafeModerationAdapter();
    expect((await mod.screenAsset({ s3Key: 'x.jpg', mimeType: 'image/jpeg' })).decision).toBe('cleared');
    expect((await mod.screenAsset({ s3Key: 'x.exe', mimeType: 'application/x-msdownload' })).decision).toBe('quarantined');

    const llm = await new ReadOnlyGroundedSandboxLlmAdapter().generateReadOnlyAnswer({
      systemPolicyPrompt: 'read-only',
      userQuery: 'Published supply?',
      authorizedContextJson: '{}',
    });
    expect(llm.citations).toContain('M03');
  });
});
