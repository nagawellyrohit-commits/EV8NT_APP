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

export interface MediaStoragePresignAdapter {
  readonly providerName: string;
  createPresignedUploadUrl(params: {
    bucket: string;
    key: string;
    mimeType: string;
    expiresInSeconds: number;
  }): Promise<{ uploadUrl: string; s3Key: string; expiresAt: string }>;
  createPresignedReadUrl(params: {
    bucket: string;
    key: string;
    expiresInSeconds: number;
  }): Promise<{ readUrl: string; expiresAt: string }>;
}

export interface TicketDocumentOcrAdapter {
  readonly providerName: string;
  extractTicketFields(params: {
    fileName: string;
    mimeType: string;
    rawTextHint?: string;
  }): Promise<{
    passengerName: string | null;
    pnr: string | null;
    carrier: string | null;
    origin: string | null;
    destination: string | null;
    travelDate: string | null;
    confidence: number;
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

export class MetaWhatsAppSandboxAdapter implements WhatsAppEmbeddedSignupAdapter {
  readonly providerName = 'meta_whatsapp_sandbox';
  async exchangeEmbeddedSignupCode(params: { code: string; establishmentId: string }) {
    return {
      wabaId: `waba_sbx_${params.establishmentId.slice(0, 8)}`,
      phoneNumberId: `pn_sbx_${params.code.slice(0, 6)}`,
      displayPhoneNumber: '+91 22 0000 0000',
    };
  }
  async sendApprovedTemplate(params: { phoneNumberId: string; recipientE164: string; templateName: string; variables: string[] }) {
    if (!params.templateName.trim()) {
      return { providerMessageId: '', status: 'failed' as const };
    }
    return { providerMessageId: `wamid.sbx.${Date.now()}`, status: 'accepted' as const };
  }
}

export class OAuthSesEmailSandboxAdapter implements BusinessEmailAdapter {
  readonly providerName = 'oauth_ses_email_sandbox';
  async sendHtmlEmail(params: { senderAddress: string; recipientEmail: string; subject: string; htmlBody: string }) {
    if (!params.recipientEmail.includes('@') || !params.subject.trim()) {
      return { providerMessageId: '', status: 'failed' as const };
    }
    return { providerMessageId: `ses-sbx-${Date.now()}`, status: 'accepted' as const };
  }
}

export class AwsPollySandboxAdapter implements PolicyAudioAdapter {
  readonly providerName = 'aws_polly_sandbox';
  async synthesizeVersionAudio(params: { documentVersionId: string; kind: 'full' | 'synopsis'; text: string }) {
    const words = params.text.trim().split(/\s+/).filter(Boolean).length;
    return {
      audioS3Key: `legal-audio/${params.documentVersionId}-${params.kind}.mp3`,
      durationSec: Math.max(5, Math.round(words / 2.4)),
    };
  }
}

export class S3PresignSandboxAdapter implements MediaStoragePresignAdapter {
  readonly providerName = 'aws_s3_ap_south_1_sandbox';
  async createPresignedUploadUrl(params: { bucket: string; key: string; mimeType: string; expiresInSeconds: number }) {
    const expiresAt = new Date(Date.now() + params.expiresInSeconds * 1000).toISOString();
    return {
      uploadUrl: `https://${params.bucket}.s3.ap-south-1.amazonaws.com/${encodeURIComponent(params.key)}?sandbox-upload=1`,
      s3Key: params.key,
      expiresAt,
    };
  }
  async createPresignedReadUrl(params: { bucket: string; key: string; expiresInSeconds: number }) {
    const expiresAt = new Date(Date.now() + params.expiresInSeconds * 1000).toISOString();
    return {
      readUrl: `https://${params.bucket}.s3.ap-south-1.amazonaws.com/${encodeURIComponent(params.key)}?sandbox-read=1`,
      expiresAt,
    };
  }
}

export class StructuredOcrSandboxAdapter implements TicketDocumentOcrAdapter {
  readonly providerName = 'aws_textract_sandbox';
  async extractTicketFields(params: { fileName: string; mimeType: string; rawTextHint?: string }) {
    const text = `${params.fileName} ${params.rawTextHint ?? ''}`.replace(/_/g, ' ');
    const pnrMatch = text.match(/\b([A-Z0-9]{6})\b/);
    const routeMatch = text.match(/\b([A-Z]{3})\s*(?:->|to|-)\s*([A-Z]{3})\b/i);
    const carrierMatch = text.match(/\b(AI|6E|UK|SG|QP|IX)[- ]?\d{2,4}\b/i);
    return {
      passengerName: null,
      pnr: pnrMatch?.[1] ?? null,
      carrier: carrierMatch?.[0]?.toUpperCase() ?? null,
      origin: routeMatch?.[1]?.toUpperCase() ?? null,
      destination: routeMatch?.[2]?.toUpperCase() ?? null,
      travelDate: text.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null,
      confidence: routeMatch || carrierMatch ? 0.82 : 0.45,
    };
  }
}

export class ReadOnlyGroundedSandboxLlmAdapter implements AskEv8ntLlmAdapter {
  readonly providerName = 'deterministic_sql_grounder_sandbox';
  async generateReadOnlyAnswer(params: { systemPolicyPrompt: string; userQuery: string; authorizedContextJson: string }) {
    return {
      answerText: `Read-only grounded answer for "${params.userQuery}" using authorized report context.`,
      citations: ['M03'],
    };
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
