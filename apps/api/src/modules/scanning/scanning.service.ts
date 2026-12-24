/**
 * EV8NT Live QR Scanning, Idempotent Offline Sync, Gift Independence & Event Wallet Service
 * Implements SCAN-01..05, BILL-01, GST-07, P15 & E19.
 */
import { Injectable } from '@nestjs/common';
import {
  calculateEventGuestCheckinBilling,
  canDiscloseSeatToGuest,
  validateGiftRedemptionEligibility,
  type EventWalletCalculation,
} from '@ev8nt/contracts';

export interface OfflineScanBatchItem {
  clientTxId: string;
  eventId: string;
  eventRegistrationId: string;
  scannerUserId: string;
  gateLabel: string;
  scanMode: 'entry' | 'exit' | 'reentry' | 'activity';
  activityId?: string;
  scannedAtIso: string;
}

export interface SyncBatchReport {
  acceptedCount: number;
  duplicateTxIgnored: number;
  repeatMainEntryCount: number;
  distinctMainCheckinsTotal: number;
  walletStatus: EventWalletCalculation;
}

@Injectable()
export class ScanningAndWalletService {
  private readonly processedClientTxIds = new Set<string>();
  private readonly distinctCheckedInRegsByEvent = new Map<string, Set<string>>();
  private readonly giftRedeemedByEvent = new Map<string, Set<string>>();
  private readonly hostSeatReleasedByReg = new Set<string>();
  private readonly walletDepositsInr = new Map<string, number>();

  fundEventWallet(eventId: string, amountInr: number): number {
    const next = (this.walletDepositsInr.get(eventId) ?? 0) + amountInr;
    this.walletDepositsInr.set(eventId, next);
    return next;
  }

  /**
   * SCAN-04 & BILL-01:
   * Idempotently reconciles multi-device offline scan batches.
   * Only FIRST distinct main-event 'entry' increments confirmed distinct check-ins (first 50 free, ₹10 each).
   * Repeat entries, exit/re-entry, named activity QRs, and duplicate clientTxIds NEVER add charges.
   */
  syncOfflineBatch(eventId: string, items: ReadonlyArray<OfflineScanBatchItem>): SyncBatchReport {
    let acceptedCount = 0;
    let duplicateTxIgnored = 0;
    let repeatMainEntryCount = 0;

    let checkedInSet = this.distinctCheckedInRegsByEvent.get(eventId);
    if (!checkedInSet) {
      checkedInSet = new Set<string>();
      this.distinctCheckedInRegsByEvent.set(eventId, checkedInSet);
    }

    for (const item of items) {
      if (this.processedClientTxIds.has(item.clientTxId)) {
        duplicateTxIgnored++;
        continue;
      }
      this.processedClientTxIds.add(item.clientTxId);
      acceptedCount++;

      if (item.scanMode === 'entry') {
        if (checkedInSet.has(item.eventRegistrationId)) {
          repeatMainEntryCount++;
        } else {
          checkedInSet.add(item.eventRegistrationId);
        }
      }
    }

    const walletStatus = calculateEventGuestCheckinBilling({
      confirmedDistinctMainCheckins: checkedInSet.size,
      depositBalanceInr: this.walletDepositsInr.get(eventId) ?? 0,
    });

    return {
      acceptedCount,
      duplicateTxIgnored,
      repeatMainEntryCount,
      distinctMainCheckinsTotal: checkedInSet.size,
      walletStatus,
    };
  }

  /** SCAN-03: Gift redemption strictly requires prior main check-in and NEVER bills ₹10 */
  redeemGift(params: {
    eventId: string;
    eventRegistrationId: string;
    stationStockAvailable: number;
    adminOverrideAuthorized?: boolean;
  }) {
    const checkedIn = this.distinctCheckedInRegsByEvent.get(params.eventId)?.has(params.eventRegistrationId) ?? false;
    let redeemed = this.giftRedeemedByEvent.get(params.eventId);
    if (!redeemed) {
      redeemed = new Set<string>();
      this.giftRedeemedByEvent.set(params.eventId, redeemed);
    }
    const check = validateGiftRedemptionEligibility({
      guestCheckedIn: checkedIn,
      alreadyRedeemed: redeemed.has(params.eventRegistrationId),
      adminOverrideAuthorized: Boolean(params.adminOverrideAuthorized),
      stationStockAvailable: params.stationStockAvailable,
    });
    if (check.allowed) {
      redeemed.add(params.eventRegistrationId);
    }
    return check;
  }

  /** GST-07: Host-controlled seat disclosure strictly at/after check-in */
  releaseSeatForGuest(eventRegistrationId: string): void {
    this.hostSeatReleasedByReg.add(eventRegistrationId);
  }

  getGuestCompanionSeatView(
    eventId: string,
    eventRegistrationId: string,
    seatAssignment: { seatSetNumber: string; seatSetName: string },
  ) {
    const checkedIn = this.distinctCheckedInRegsByEvent.get(eventId)?.has(eventRegistrationId) ?? false;
    const hostReleased = this.hostSeatReleasedByReg.has(eventRegistrationId);
    return canDiscloseSeatToGuest({
      guestCheckedIn: checkedIn,
      hostReleasedSeatDisclosure: hostReleased,
      seatAssignment,
    });
  }
}
