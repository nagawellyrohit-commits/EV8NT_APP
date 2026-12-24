import { describe, expect, it } from 'vitest';
import { EventsOperationsService } from './events/events.service.js';
import { ScanningAndWalletService, type OfflineScanBatchItem } from './scanning/scanning.service.js';

describe('Stage 05 Core Services — Events, Tasks, Licences, Offline Scan Sync & Event Wallet', () => {
  it('enforces 5-field Event Draft, original-assigner approval, post-edit reapproval, and mandatory licence copy', () => {
    const svc = new EventsOperationsService();
    const draft = svc.createEventDraft('ws-1', {
      name: 'Annual Gala 2027',
      isOwnEvent: true,
      clientDirectoryId: null,
      eventType: 'Corporate',
      startsOn: '2027-02-18',
      endsOn: '2027-02-19',
    });
    expect(draft.lifecycleStatus).toBe('draft');

    const active = svc.activateEvent(draft.id, { city: 'Mumbai', venueName: 'Grand Meridian Ballroom', approxPax: 350 });
    expect(active.lifecycleStatus).toBe('active');

    const task = svc.createTask({
      workspaceId: 'ws-1',
      eventId: draft.id,
      title: 'Stage Rigging',
      assignerUserId: 'u-assigner',
      primaryAssigneeUserId: 'u-assignee',
    });
    expect(() => svc.submitTaskCompletion(task.id, 'u-collab', 10)).toThrow();
    svc.submitTaskCompletion(task.id, 'u-assignee', 10);
    expect(() => svc.approveOrReturnTask(task.id, 'u-someone-else', 'approve')).toThrow();
    const approved = svc.approveOrReturnTask(task.id, 'u-assigner', 'approve');
    expect(approved.status).toBe('approved');

    // Post-completion edit triggers mandatory reapproval
    const edited = svc.editTaskAfterApproval(task.id, 'u-assignee', {
      id: 'med-2',
      realCapturedAtIso: '2027-02-17T16:00:00Z',
      description: 'Updated clamp photo',
    });
    expect(edited.status).toBe('submitted');

    // Licence cannot be marked Obtained without mandatory copy
    expect(() => svc.updateLicenceStatus('lic-1', draft.id, 'Fire NOC', 'obtained', null)).toThrow();
    expect(svc.updateLicenceStatus('lic-1', draft.id, 'Fire NOC', 'obtained', 's3-copy-1').status).toBe('obtained');
  });

  it('reconciles multi-device offline scans idempotently (50 free + ₹10), gates gifts on check-in, and conceals seat until host release', () => {
    const scanSvc = new ScanningAndWalletService();
    const evId = 'ev-gala-2027';
    scanSvc.fundEventWallet(evId, 100);

    // 55 distinct guests + duplicate offline tx + repeat entry + exit + activity QR scan
    const batch: OfflineScanBatchItem[] = Array.from({ length: 55 }, (_, i) => ({
      clientTxId: `tx-guest-${i + 1}`,
      eventId: evId,
      eventRegistrationId: `reg-${i + 1}`,
      scannerUserId: 'u-scan-1',
      gateLabel: 'Gate 1-A',
      scanMode: 'entry',
      scannedAtIso: '2027-02-18T18:00:00Z',
    }));
    // Add duplicate tx, repeat entry from second device, exit, and named activity scan
    batch.push(
      { ...batch[0]! }, // exact duplicate clientTxId
      { ...batch[0]!, clientTxId: 'tx-device2-dup-entry' }, // repeat entry of reg-1 on device 2
      { ...batch[0]!, clientTxId: 'tx-exit-1', scanMode: 'exit' as const },
      { ...batch[0]!, clientTxId: 'tx-act-1', scanMode: 'activity' as const, activityId: 'ACT-01' },
    );

    const res = scanSvc.syncOfflineBatch(evId, batch);
    expect(res.distinctMainCheckinsTotal).toBe(55);
    expect(res.duplicateTxIgnored).toBe(1);
    expect(res.repeatMainEntryCount).toBe(1);
    expect(res.walletStatus.freeAllowanceUsed).toBe(50);
    expect(res.walletStatus.chargeableDistinctCount).toBe(5);
    expect(res.walletStatus.baseChargeInr).toBe(50); // 5 × ₹10 = ₹50
    expect(res.walletStatus.surplusInr).toBe(50);

    // Gift redemption blocked for unchecked-in guest, allowed for checked-in guest, duplicate blocked without override
    expect(scanSvc.redeemGift({ eventId: evId, eventRegistrationId: 'reg-999', stationStockAvailable: 10 }).reason).toBe('GUEST_NOT_CHECKED_IN');
    expect(scanSvc.redeemGift({ eventId: evId, eventRegistrationId: 'reg-1', stationStockAvailable: 10 }).allowed).toBe(true);
    expect(scanSvc.redeemGift({ eventId: evId, eventRegistrationId: 'reg-1', stationStockAvailable: 10 }).reason).toBe('DUPLICATE_GIFT_REDEMPTION_BLOCKED');

    // Seat remains hidden even after check-in until host explicitly releases disclosure (GST-07)
    const seat = { seatSetNumber: 'T-01', seatSetName: 'Table 01' };
    expect(scanSvc.getGuestCompanionSeatView(evId, 'reg-1', seat).disclosed).toBe(false);
    scanSvc.releaseSeatForGuest('reg-1');
    expect(scanSvc.getGuestCompanionSeatView(evId, 'reg-1', seat).disclosed).toBe(true);
  });
});
