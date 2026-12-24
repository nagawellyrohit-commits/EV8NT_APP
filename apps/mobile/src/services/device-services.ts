/**
 * Native Device Capability Services:
 * - Strict 4-Scope QR Discriminator Parser (U_OP | B_PUB | E_GST | E_ACT)
 * - Timestamped Task Evidence Media Capture Contract (TSK-02)
 * - Push & Local Notification Payload Formatter
 */
import type { Ev8ntQrScope } from '@ev8nt/contracts';

export interface ParsedEv8ntQr {
  valid: boolean;
  scope?: Ev8ntQrScope;
  entityId?: string;
  rawToken: string;
  error?: string;
}

export function parseEv8ntQrCode(raw: string): ParsedEv8ntQr {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, rawToken: raw, error: 'EMPTY_QR' };

  if (trimmed.startsWith('ev8nt://u/')) {
    return { valid: true, scope: 'U_OP', entityId: trimmed.slice('ev8nt://u/'.length), rawToken: trimmed };
  }
  if (trimmed.startsWith('ev8nt://biz/')) {
    return { valid: true, scope: 'B_PUB', entityId: trimmed.slice('ev8nt://biz/'.length), rawToken: trimmed };
  }
  if (trimmed.startsWith('E_GST:')) {
    return { valid: true, scope: 'E_GST', entityId: trimmed.slice('E_GST:'.length), rawToken: trimmed };
  }
  if (trimmed.startsWith('E_ACT:')) {
    return { valid: true, scope: 'E_ACT', entityId: trimmed.slice('E_ACT:'.length), rawToken: trimmed };
  }
  return { valid: false, rawToken: trimmed, error: 'UNRECOGNIZED_EV8NT_QR_SCOPE' };
}

export interface CapturedTaskMedia {
  localUri: string;
  mimeType: string;
  realCapturedAtIso: string;
  description: string;
}

export function buildTimestampedTaskMedia(uri: string, description: string, mimeType = 'image/jpeg'): CapturedTaskMedia {
  return {
    localUri: uri,
    mimeType,
    realCapturedAtIso: new Date().toISOString(),
    description: description.trim(),
  };
}
