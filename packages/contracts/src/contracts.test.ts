import { describe, expect, it } from 'vitest';
import {
  calculateEventGuestCheckinBilling,
  calculatePaidAssociationCharge,
  calculatePrimarySubscriptionCharge,
  canApproveTaskCompletion,
  canContinueDisassociatedPaTask,
  canDiscloseSeatToGuest,
  canMarkLicenceObtained,
  checkPassportSixMonthWarning,
  estimateEventDepositInr,
  evaluateOperationalPermissionGate,
  formatPr01Display,
  validateBoundedDelegation,
  validateGiftRedemptionEligibility,
} from './index.js';

describe('@ev8nt/contracts — Commercial Governance (File 01 §01, §05, §12)', () => {
  it('calculates Primary Subscription annual charge accurately (₹3,600 + 18% GST = ₹4,248)', () => {
    const res = calculatePrimarySubscriptionCharge();
    expect(res.baseInr).toBe(3600);
    expect(res.gstInr).toBe(648);
    expect(res.grossInr).toBe(4248);
  });

  it('calculates Paid Association whole-month charges accurately (₹150 + 18% GST = ₹177/mo)', () => {
    const oneMonth = calculatePaidAssociationCharge(1);
    expect(oneMonth.baseInr).toBe(150);
    expect(oneMonth.gstInr).toBe(27);
    expect(oneMonth.grossInr).toBe(177);

    const threeMonths = calculatePaidAssociationCharge(3);
    expect(threeMonths.grossInr).toBe(531);

    expect(() => calculatePaidAssociationCharge(0)).toThrow();
    expect(() => calculatePaidAssociationCharge(1.5)).toThrow();
  });

  it('enforces Event Guest Check-In 50-free + ₹10 distinct rule (50/51/100 checkpoints)', () => {
    expect(estimateEventDepositInr(50)).toBe(0);
    expect(estimateEventDepositInr(51)).toBe(10);
    expect(estimateEventDepositInr(100)).toBe(500);

    const at50 = calculateEventGuestCheckinBilling({ confirmedDistinctMainCheckins: 50, depositBalanceInr: 0 });
    expect(at50.chargeableDistinctCount).toBe(0);
    expect(at50.baseChargeInr).toBe(0);

    const at51 = calculateEventGuestCheckinBilling({ confirmedDistinctMainCheckins: 51, depositBalanceInr: 0 });
    expect(at51.chargeableDistinctCount).toBe(1);
    expect(at51.baseChargeInr).toBe(10);
    expect(at51.shortfallInr).toBe(10);
    expect(at51.taxConfigured).toBe(false);

    const at100 = calculateEventGuestCheckinBilling({ confirmedDistinctMainCheckins: 100, depositBalanceInr: 800 });
    expect(at100.baseChargeInr).toBe(500);
    expect(at100.surplusInr).toBe(300);
  });

  it('enforces WS-05 earlier-of-two rule on disassociated PA tasks', () => {
    const now = new Date('2027-02-01T10:00:00Z');
    const future = new Date('2027-03-01T00:00:00Z');
    const past = new Date('2027-01-15T00:00:00Z');

    expect(
      canContinueDisassociatedPaTask({
        now,
        psActive: true,
        paExpiresAt: future,
        taskExplicitlyRetained: true,
        taskCompleted: false,
      }).allowed,
    ).toBe(true);

    // Fails if PS expires even when PA is valid
    expect(
      canContinueDisassociatedPaTask({
        now,
        psActive: false,
        paExpiresAt: future,
        taskExplicitlyRetained: true,
        taskCompleted: false,
      }).reason,
    ).toBe('PRIMARY_SUBSCRIPTION_INACTIVE');

    // Fails if PA expires first
    expect(
      canContinueDisassociatedPaTask({
        now,
        psActive: true,
        paExpiresAt: past,
        taskExplicitlyRetained: true,
        taskCompleted: false,
      }).reason,
    ).toBe('PA_TERM_EXPIRED');

    // Fails if task completed first
    expect(
      canContinueDisassociatedPaTask({
        now,
        psActive: true,
        paExpiresAt: future,
        taskExplicitlyRetained: true,
        taskCompleted: true,
      }).reason,
    ).toBe('RETAINED_TASK_COMPLETED');
  });
});

describe('@ev8nt/contracts — 5-Layer Server-Side Operational Permission Gate (NAV-06)', () => {
  const baseCtx = {
    now: new Date('2027-02-18T12:00:00Z'),
    authenticated: true,
    userId: 'u-1',
    userStatus: 'active' as const,
    currentLegalConsentAccepted: true,
    psActive: true,
    isExternalAssociationContext: false,
    membershipState: 'active' as const,
    requiredPermission: 'events:view' as const,
    effectivePermissions: new Set(['events:view', 'scanning:scan_entry_exit'] as const),
    requestedWorkspaceId: 'ws-1',
    authorizedWorkspaceIds: new Set(['ws-1']),
    requestedEventId: 'ev-1',
    authorizedEventIds: new Set(['ev-1']),
  };

  it('allows valid 5-layer request and denies each failing layer accurately', () => {
    expect(evaluateOperationalPermissionGate(baseCtx).allowed).toBe(true);
    expect(evaluateOperationalPermissionGate({ ...baseCtx, currentLegalConsentAccepted: false }).httpStatus).toBe(451);
    expect(evaluateOperationalPermissionGate({ ...baseCtx, psActive: false }).code).toBe('ENTITLEMENT_EXPIRED');
    expect(
      evaluateOperationalPermissionGate({ ...baseCtx, isExternalAssociationContext: true, paActive: false }).code,
    ).toBe('PA_REQUIRED');
    expect(evaluateOperationalPermissionGate({ ...baseCtx, membershipState: 'info_only' }).code).toBe(
      'MEMBERSHIP_INACTIVE',
    );
    expect(evaluateOperationalPermissionGate({ ...baseCtx, requestedWorkspaceId: 'ws-other' }).code).toBe(
      'SCOPE_DENIED',
    );
  });

  it('honors SCAN-05 restricted live scanning continuity during mid-event PS expiry and stops at scheduled end or revocation', () => {
    const liveScanCtx = {
      ...baseCtx,
      psActive: false,
      isLiveScanningAction: true,
      requiredPermission: 'scanning:scan_entry_exit' as const,
      liveEventActive: true,
      liveEventScheduledEndAt: new Date('2027-02-18T22:00:00Z'),
      scannerAuthorityRevoked: false,
    };
    const allowedRes = evaluateOperationalPermissionGate(liveScanCtx);
    expect(allowedRes.allowed).toBe(true);
    expect(allowedRes.code).toBe('ALLOWED_SCAN05_LIVE_CONTINUITY');

    // Revocation stops immediately
    expect(evaluateOperationalPermissionGate({ ...liveScanCtx, scannerAuthorityRevoked: true }).allowed).toBe(false);

    // Past scheduled conclusion stops immediately
    expect(
      evaluateOperationalPermissionGate({ ...liveScanCtx, now: new Date('2027-02-18T22:01:00Z') }).allowed,
    ).toBe(false);
  });

  it('enforces bounded delegation (grantor cannot exceed own permissions)', () => {
    const check = validateBoundedDelegation(new Set(['events:view']), ['events:view', 'workspace:manage_succession']);
    expect(check.valid).toBe(false);
    expect(check.exceeded).toEqual(['workspace:manage_succession']);
  });
});

describe('@ev8nt/contracts — Operational Invariants (PR01, GST-07, SCAN-03, MOB-04, LIC-01, TSK-03)', () => {
  it('formats PR01 minimum commercial value without price range', () => {
    expect(formatPr01Display(500000, 'Event')).toBe('Above ₹5,00,000 / Event');
  });

  it('conceals guest seat until both checked in AND host-released (GST-07)', () => {
    const seat = { seatSetNumber: 'T-01', seatSetName: 'VIP Table 1' };
    expect(canDiscloseSeatToGuest({ guestCheckedIn: false, hostReleasedSeatDisclosure: true, seatAssignment: seat }).disclosed).toBe(false);
    expect(canDiscloseSeatToGuest({ guestCheckedIn: true, hostReleasedSeatDisclosure: false, seatAssignment: seat }).disclosed).toBe(false);
    expect(canDiscloseSeatToGuest({ guestCheckedIn: true, hostReleasedSeatDisclosure: true, seatAssignment: seat }).disclosed).toBe(true);
  });

  it('enforces check-in prerequisite for gift redemption & duplicate block with admin override', () => {
    expect(validateGiftRedemptionEligibility({ guestCheckedIn: false, alreadyRedeemed: false, adminOverrideAuthorized: false, stationStockAvailable: 10 }).reason).toBe('GUEST_NOT_CHECKED_IN');
    expect(validateGiftRedemptionEligibility({ guestCheckedIn: true, alreadyRedeemed: true, adminOverrideAuthorized: false, stationStockAvailable: 10 }).reason).toBe('DUPLICATE_GIFT_REDEMPTION_BLOCKED');
    expect(validateGiftRedemptionEligibility({ guestCheckedIn: true, alreadyRedeemed: true, adminOverrideAuthorized: true, stationStockAvailable: 10 }).allowed).toBe(true);
  });

  it('flags passports with < 6 months validity before travel date (MOB-04)', () => {
    const warn = checkPassportSixMonthWarning({
      passportExpiryDate: new Date('2027-07-01'),
      referenceTravelDate: new Date('2027-02-18'),
    });
    expect(warn.warningRequired).toBe(true);

    const ok = checkPassportSixMonthWarning({
      passportExpiryDate: new Date('2028-02-18'),
      referenceTravelDate: new Date('2027-02-18'),
    });
    expect(ok.warningRequired).toBe(false);
  });

  it('blocks marking licence Obtained without mandatory copy & restricts task approval to original assigner', () => {
    expect(canMarkLicenceObtained(null)).toBe(false);
    expect(canMarkLicenceObtained('media-lic-001')).toBe(true);

    expect(
      canApproveTaskCompletion({
        actorUserId: 'u-other',
        originalAssignerUserId: 'u-assigner',
        currentStatus: 'submitted',
      }).allowed,
    ).toBe(false);
    expect(
      canApproveTaskCompletion({
        actorUserId: 'u-assigner',
        originalAssignerUserId: 'u-assigner',
        currentStatus: 'submitted',
      }).allowed,
    ).toBe(true);
  });
});
