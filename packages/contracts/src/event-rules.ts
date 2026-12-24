/**
 * EV8NT Operational Domain Rules — File 01 (02, 05, 06, 07) & File 02
 */
import { z } from 'zod';

/** PR01 Price Discovery: Single Above ₹X minimum commercial value only (no range, no upper bound) */
export const pr01MinimumValueSchema = z.object({
  minCommercialValueInr: z.number().positive('Minimum commercial value must be > 0'),
  pricingBasis: z.string().min(2).max(80),
});

export function formatPr01Display(minCommercialValueInr: number, pricingBasis: string): string {
  const formatted = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(
    Math.round(minCommercialValueInr),
  );
  return `Above ₹${formatted} / ${pricingBasis}`;
}

/** EVT-01: 5-Field Event Draft Creation */
export const eventDraftSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    isOwnEvent: z.boolean(),
    clientDirectoryId: z.string().uuid().nullable(),
    eventType: z.string().trim().min(2).max(80),
    startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use ISO date YYYY-MM-DD'),
    endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use ISO date YYYY-MM-DD'),
  })
  .refine((d) => d.isOwnEvent || Boolean(d.clientDirectoryId), {
    message: 'Client ID is required unless marked Own Event (EVT-01).',
  })
  .refine((d) => d.endsOn >= d.startsOn, {
    message: 'Event end date cannot precede start date.',
  });

/** GST-07 / G05: Host-controlled seat disclosure gate */
export function canDiscloseSeatToGuest(params: {
  guestCheckedIn: boolean;
  hostReleasedSeatDisclosure: boolean;
  seatAssignment: { seatSetNumber: string; seatSetName: string; zoneName?: string } | null;
}): { disclosed: boolean; seat: { seatSetNumber: string; seatSetName: string; zoneName?: string } | null } {
  if (!params.guestCheckedIn || !params.hostReleasedSeatDisclosure || !params.seatAssignment) {
    return { disclosed: false, seat: null };
  }
  return { disclosed: true, seat: params.seatAssignment };
}

/** SCAN-03: Gift redemption strictly requires prior valid event check-in & independent from billing */
export function validateGiftRedemptionEligibility(params: {
  guestCheckedIn: boolean;
  alreadyRedeemed: boolean;
  adminOverrideAuthorized: boolean;
  stationStockAvailable: number;
}): { allowed: boolean; reason: string } {
  if (!params.guestCheckedIn) {
    return { allowed: false, reason: 'GUEST_NOT_CHECKED_IN' };
  }
  if (params.alreadyRedeemed && !params.adminOverrideAuthorized) {
    return { allowed: false, reason: 'DUPLICATE_GIFT_REDEMPTION_BLOCKED' };
  }
  if (params.stationStockAvailable <= 0) {
    return { allowed: false, reason: 'STATION_STOCK_EXHAUSTED' };
  }
  return { allowed: true, reason: 'ELIGIBLE' };
}

/** MOB-04 / TL02: Six-month passport validity warning check relative to travel date */
export function checkPassportSixMonthWarning(params: {
  passportExpiryDate: Date;
  referenceTravelDate: Date;
}): { warningRequired: boolean; daysRemaining: number } {
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemaining = Math.floor(
    (params.passportExpiryDate.getTime() - params.referenceTravelDate.getTime()) / msPerDay,
  );
  // 6 calendar months approximated safely at 183 days
  return { warningRequired: daysRemaining < 183, daysRemaining };
}

/** LIC-01 / LP-Q001: Mandatory obtained licence copy gate before marking Obtained */
export function canMarkLicenceObtained(obtainedCopyMediaId: string | null | undefined): boolean {
  return typeof obtainedCopyMediaId === 'string' && obtainedCopyMediaId.trim().length > 0;
}

/** TSK-02 / TSK-03: Original assigner approval & post-completion edit reapproval rule */
export function canApproveTaskCompletion(params: {
  actorUserId: string;
  originalAssignerUserId: string;
  exceptionalTransferredApproverId?: string | null;
  currentStatus: 'unassigned' | 'assigned' | 'in_progress' | 'submitted' | 'approved' | 'returned' | 'cancelled';
}): { allowed: boolean; reason: string } {
  if (params.currentStatus !== 'submitted') {
    return { allowed: false, reason: 'TASK_NOT_SUBMITTED' };
  }
  const authorizedApprover = params.exceptionalTransferredApproverId ?? params.originalAssignerUserId;
  if (params.actorUserId !== authorizedApprover) {
    return { allowed: false, reason: 'ONLY_ORIGINAL_ASSIGNER_MAY_APPROVE' };
  }
  return { allowed: true, reason: 'AUTHORIZED_APPROVER' };
}

/** Four Strictly Segmented Cryptographic QR Scope Discriminators */
export type Ev8ntQrScope = 'U_OP' | 'B_PUB' | 'E_GST' | 'E_ACT';

export interface Ev8ntQrPayload {
  scope: Ev8ntQrScope;
  entityId: string;
  eventId?: string;
  activityId?: string;
  nonce: string;
  issuedAt: number;
  expiresAt?: number;
}
