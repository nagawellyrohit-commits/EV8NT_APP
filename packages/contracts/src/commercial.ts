/**
 * EV8NT Commercial & Entitlement Pure Rules — File 01 (01, 05, 12) & File 02 (COM-01..06, BILL-01, WS-05)
 * Configurable tariffs — never hardcode commercial values outside defaults/config records.
 */

export interface CommercialTariffConfig {
  psAnnualBaseInr: number;      // Default approved: 3600 (₹300/mo × 12)
  psGstRate: number;            // Default approved: 0.18 (₹648 GST => ₹4,248)
  paMonthlyBaseInr: number;     // Default approved: 150
  paGstRate: number;            // Default approved: 0.18 (₹27 GST => ₹177/mo)
  guestFreeThreshold: number;   // Default approved: 50 unique main-event check-ins
  guestPerCheckinBaseInr: number; // Default approved: 10
  guestGstRate: number | null;  // Configurable pending CA confirmation (DEC-03)
  guestSacCode: string | null;  // Configurable pending CA confirmation (DEC-03)
}

export const DEFAULT_COMMERCIAL_TARIFF: CommercialTariffConfig = {
  psAnnualBaseInr: 3600,
  psGstRate: 0.18,
  paMonthlyBaseInr: 150,
  paGstRate: 0.18,
  guestFreeThreshold: 50,
  guestPerCheckinBaseInr: 10,
  guestGstRate: null,
  guestSacCode: null,
};

export interface ChargeBreakdown {
  baseInr: number;
  gstRate: number | null;
  gstInr: number | null;
  grossInr: number;
  taxConfigured: boolean;
}

export function calculatePrimarySubscriptionCharge(
  config: CommercialTariffConfig = DEFAULT_COMMERCIAL_TARIFF,
): ChargeBreakdown {
  const baseInr = config.psAnnualBaseInr;
  const gstInr = Math.round(baseInr * config.psGstRate * 100) / 100;
  return {
    baseInr,
    gstRate: config.psGstRate,
    gstInr,
    grossInr: Math.round((baseInr + gstInr) * 100) / 100,
    taxConfigured: true,
  };
}

export function calculatePaidAssociationCharge(
  wholeMonths: number,
  config: CommercialTariffConfig = DEFAULT_COMMERCIAL_TARIFF,
): ChargeBreakdown {
  if (!Number.isInteger(wholeMonths) || wholeMonths < 1) {
    throw new Error('Paid Association tenure must be a whole integer of at least 1 month (BB03-Q004).');
  }
  const baseInr = config.paMonthlyBaseInr * wholeMonths;
  const gstInr = Math.round(baseInr * config.paGstRate * 100) / 100;
  return {
    baseInr,
    gstRate: config.paGstRate,
    gstInr,
    grossInr: Math.round((baseInr + gstInr) * 100) / 100,
    taxConfigured: true,
  };
}

export interface EventWalletCalculation {
  totalDistinctMainCheckins: number;
  freeAllowanceUsed: number;
  chargeableDistinctCount: number;
  baseChargeInr: number;
  gstInr: number | null;
  totalChargeInr: number;
  taxConfigured: boolean;
  depositBalanceInr: number;
  shortfallInr: number;
  surplusInr: number;
  isLowBalanceWarning: boolean;
}

/**
 * BILL-01 / P15 / E19:
 * First 50 confirmed unique main-event check-ins free; ₹10 per additional distinct guest.
 * Repeat scans, exit/re-entry, gifts, named activity QRs, and retries are NEVER included.
 * Low or exhausted deposit warns only — NEVER blocks authorized live scanning.
 */
export function calculateEventGuestCheckinBilling(params: {
  confirmedDistinctMainCheckins: number;
  depositBalanceInr: number;
  lowBalanceThresholdInr?: number;
  config?: CommercialTariffConfig;
}): EventWalletCalculation {
  const cfg = params.config ?? DEFAULT_COMMERCIAL_TARIFF;
  const distinct = Math.max(0, Math.floor(params.confirmedDistinctMainCheckins));
  const freeAllowanceUsed = Math.min(distinct, cfg.guestFreeThreshold);
  const chargeableDistinctCount = Math.max(0, distinct - cfg.guestFreeThreshold);
  const baseChargeInr = chargeableDistinctCount * cfg.guestPerCheckinBaseInr;
  const taxConfigured = cfg.guestGstRate !== null;
  const gstInr = taxConfigured ? Math.round(baseChargeInr * (cfg.guestGstRate as number) * 100) / 100 : null;
  const totalChargeInr = Math.round((baseChargeInr + (gstInr ?? 0)) * 100) / 100;
  const delta = Math.round((params.depositBalanceInr - totalChargeInr) * 100) / 100;
  const threshold = params.lowBalanceThresholdInr ?? 500;

  return {
    totalDistinctMainCheckins: distinct,
    freeAllowanceUsed,
    chargeableDistinctCount,
    baseChargeInr,
    gstInr,
    totalChargeInr,
    taxConfigured,
    depositBalanceInr: params.depositBalanceInr,
    shortfallInr: delta < 0 ? Math.abs(delta) : 0,
    surplusInr: delta > 0 ? delta : 0,
    isLowBalanceWarning: delta <= threshold,
  };
}

export function estimateEventDepositInr(
  expectedPax: number,
  config: CommercialTariffConfig = DEFAULT_COMMERCIAL_TARIFF,
): number {
  return Math.max(0, Math.floor(expectedPax) - config.guestFreeThreshold) * config.guestPerCheckinBaseInr;
}

/**
 * WS-05 / BB04-Q004 Earlier-of-Two Rule:
 * After relationship disassociation, an explicitly retained PA assignment may continue
 * ONLY until the earlier of: (a) retained task completion OR (b) PA original expiry,
 * AND ONLY while the user's independent Primary Subscription (PS) remains active.
 */
export function canContinueDisassociatedPaTask(params: {
  now: Date;
  psActive: boolean;
  paExpiresAt: Date;
  taskExplicitlyRetained: boolean;
  taskCompleted: boolean;
}): { allowed: boolean; reason: string } {
  if (!params.psActive) {
    return { allowed: false, reason: 'PRIMARY_SUBSCRIPTION_INACTIVE' };
  }
  if (!params.taskExplicitlyRetained) {
    return { allowed: false, reason: 'NO_RETAINED_ASSIGNMENT' };
  }
  if (params.taskCompleted) {
    return { allowed: false, reason: 'RETAINED_TASK_COMPLETED' };
  }
  if (params.now.getTime() > params.paExpiresAt.getTime()) {
    return { allowed: false, reason: 'PA_TERM_EXPIRED' };
  }
  return { allowed: true, reason: 'EARLIER_OF_TWO_ACTIVE' };
}
