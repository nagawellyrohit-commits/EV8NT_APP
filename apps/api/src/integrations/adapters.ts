/**
 * Provider-Independent External Integration Adapters (REF:278 §04)
 * Every external service is abstracted behind a strict interface so providers
 * can be swapped without modifying domain business logic.
 * Zero paid production calls execute until explicit owner production activation.
 */

export interface OtpDispatchAdapter {
  readonly providerName: string;
  sendOtp(params: { mobileE164: string; otpCode: string; purpose: string }): Promise<{ accepted: boolean; providerRef: string }>;
}

export interface UpiQrPaymentAdapter {
  readonly providerName: string;
  createDynamicUpiQr(params: {
    intentId: string;
    amountPaise: number;
    description: string;
    expiresInSeconds: number;
  }): Promise<{ pspQrId: string; upiUri: string; expiresAt: string }>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
}

export interface WhatsAppEmbeddedSignupAdapter {
  readonly providerName: string;
  exchangeEmbeddedSignupCode(params: {
    code: string;
    establishmentId: string;
  }): Promise<{ wabaId: string; phoneNumberId: string; displayPhoneNumber: string }>;
  sendApprovedTemplate(params: {
    phoneNumberId: string;
    recipientE164: string;
    templateName: string;
    variables: string[];
  }): Promise<{ providerMessageId: string; status: 'accepted' | 'failed' }>;
}

export interface BusinessEmailAdapter {
  readonly providerName: string;
  sendHtmlEmail(params: {
    senderAddress: string;
    recipientEmail: string;
    subject: string;
    htmlBody: string;
  }): Promise<{ providerMessageId: string; status: 'accepted' | 'failed' }>;
}

export interface PolicyAudioAdapter {
  readonly providerName: string;
  synthesizeVersionAudio(params: {
    documentVersionId: string;
    kind: 'full' | 'synopsis';
    text: string;
  }): Promise<{ audioS3Key: string; durationSec: number }>;
}

export interface ContentModerationAdapter {
  readonly providerName: string;
  screenAsset(params: { s3Key: string; mimeType: string }): Promise<{
    malwareClean: boolean;
    decision: 'cleared' | 'quarantined' | 'pending_human_review';
    reason?: string;
  }>;
}

export interface AskEv8ntLlmAdapter {
  readonly providerName: string; // e.g. aws_bedrock | google_gemini | sandbox
  generateReadOnlyAnswer(params: {
    systemPolicyPrompt: string;
    userQuery: string;
    authorizedContextJson: string;
  }): Promise<{
    answerText: string;
    citations: string[];
    visualSpec?: { type: 'chart' | 'timeline' | 'map'; payload: unknown };
  }>;
}

/** Sandbox / Local Verification Adapters (Zero external paid API calls until owner activates prod) */
export class Msg91SandboxOtpAdapter implements OtpDispatchAdapter {
  readonly providerName = 'msg91_sandbox';
  async sendOtp(params: { mobileE164: string; otpCode: string; purpose: string }) {
    return { accepted: true, providerRef: `msg91-sbx-${Date.now()}-${params.purpose}` };
  }
}

export class RazorpaySandboxUpiAdapter implements UpiQrPaymentAdapter {
  readonly providerName = 'razorpay_sandbox';
  async createDynamicUpiQr(params: { intentId: string; amountPaise: number; description: string; expiresInSeconds: number }) {
    const expiresAt = new Date(Date.now() + params.expiresInSeconds * 1000).toISOString();
    const rupees = (params.amountPaise / 100).toFixed(2);
    return {
      pspQrId: `qr_sbx_${params.intentId.slice(0, 12)}`,
      upiUri: `upi://pay?pa=ev8nt.sandbox@razorpay&pn=EV8NT%20Storytellers&am=${rupees}&cu=INR&tr=${params.intentId}`,
      expiresAt,
    };
  }
  verifyWebhookSignature(_rawBody: string, signatureHeader: string): boolean {
    return signatureHeader.startsWith('sbx_valid_');
  }
}

export class QuarantineSafeModerationAdapter implements ContentModerationAdapter {
  readonly providerName = 'aws_rekognition_clamav_sandbox';
  async screenAsset(params: { s3Key: string; mimeType: string }) {
    // Explicit rule ADM-05: If suspicious or unknown MIME, hold in quarantine — never silently publish
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'application/pdf'];
    if (!allowed.includes(params.mimeType)) {
      return { malwareClean: false, decision: 'quarantined' as const, reason: 'UNSUPPORTED_MIME_TYPE' };
    }
    return { malwareClean: true, decision: 'cleared' as const };
  }
}
