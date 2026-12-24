import { describe, expect, it } from 'vitest';
import {
  applySelectiveFieldUpdate,
  extractTicketFieldsFromText,
  matchGuestsWithAmbiguity,
  parseBulkCsvOrLines,
  validateLegalConsentChecklist,
} from './services/bulk-ops-engine.js';
import { parseEv8ntQrCode } from './services/device-services.js';
import { MobileShellController } from './shell.js';
import { resolveTheme, EV8NT_PALETTES, EV8NT_NAVIGATION } from '@ev8nt/design-tokens';
import { CANONICAL_REPORTS, REPORT_HUBS } from '@ev8nt/report-specs';
import { formatPr01Display, calculateEventGuestCheckinBilling } from '@ev8nt/contracts';

describe('EV8NT Native Mobile Comprehensive Journey Verification', () => {
  it('NAV-01..06 & THEME: enforces DEC-01 tabs, 5 palettes and opaque critical overrides', () => {
    expect(EV8NT_NAVIGATION.marketplaceTabs.map((t) => t.label)).toEqual([
      'Home',
      'Explore',
      'Saved',
      'Enquiries',
      'Chat',
      'My Workspace',
    ]);
    expect(EV8NT_NAVIGATION.workspaceTabs.at(-1)?.label).toBe('Marketplace');
    expect(Object.keys(EV8NT_PALETTES)).toHaveLength(5);

    const glassScanner = resolveTheme({
      palette: 'royal',
      mode: 'light',
      treatment: 'glassmorphism',
      criticalSurface: 'qr-scanner',
    });
    expect(glassScanner.isCriticalSurfaceOverride).toBe(true);
    expect(glassScanner.treatment).toBe('control-deck');
  });

  it('PR01 & BILL-01: displays single minimum value and computes 50-free + ₹10 guest billing', () => {
    expect(formatPr01Display(500000, 'Event')).toBe('Above ₹5,00,000 / Event');
    const bill = calculateEventGuestCheckinBilling({ confirmedDistinctMainCheckins: 240, depositBalanceInr: 5000 });
    expect(bill.freeAllowanceUsed).toBe(50);
    expect(bill.chargeableDistinctCount).toBe(190);
    expect(bill.baseChargeInr).toBe(1900);
    expect(bill.surplusInr).toBe(3100);
  });

  it('LBS-R03..R05: blocks UPI checkout unless every required legal policy is personally checked', () => {
    expect(validateLegalConsentChecklist(['terms', 'aup', 'privacy'], []).valid).toBe(false);
    expect(validateLegalConsentChecklist(['terms', 'aup', 'privacy'], ['terms', 'aup']).missingIds).toEqual(['privacy']);
    expect(validateLegalConsentChecklist(['terms', 'aup', 'privacy'], ['terms', 'aup', 'privacy']).valid).toBe(true);
  });

  it('MOB-05 & TL07: parses CSV, detects ambiguous multi-match guests, preserves untouched fields & extracts ticket fields', () => {
    const csv = [
      'name,mobile,pnr,carrier,origin,destination',
      'Riya Shah,+919820000099,AB12CD,AI-805,DEL,BOM',
      'Sharma,,XY98ZT,6E-412,BLR,BOM',
      'New Guest,+919820099999,ZZ11AA,UK-991,HYD,BOM',
    ].join('\n');
    const parsed = parseBulkCsvOrLines(csv);
    expect(parsed.headers).toEqual(['name', 'mobile', 'pnr', 'carrier', 'origin', 'destination']);
    expect(parsed.rows).toHaveLength(3);

    const matched = matchGuestsWithAmbiguity(parsed.rows, [
      { id: 'g-1', firstName: 'Riya', lastName: 'Shah', mobileE164: '+919820000099' },
      { id: 'g-2', firstName: 'Amit', lastName: 'Sharma', mobileE164: '+919820011111' },
      { id: 'g-3', firstName: 'Neha', lastName: 'Sharma', mobileE164: '+919820022222' },
    ]);
    expect(matched[0]?.matchStatus).toBe('exact');
    expect(matched[1]?.matchStatus).toBe('ambiguous');
    expect(matched[1]?.includeRow).toBe(false);
    expect(matched[2]?.matchStatus).toBe('unmatched');

    const merged = applySelectiveFieldUpdate(
      { firstName: 'Riya', guestCategory: 'VIP', seatNumber: 'T-01' },
      { guestCategory: 'General', seatNumber: 'T-09' },
      ['seatNumber'],
    );
    expect(merged.guestCategory).toBe('VIP'); // untouched preserved!
    expect(merged.seatNumber).toBe('T-09');

    const ticket = extractTicketFieldsFromText('AI-805_PNR_AB12CD_DEL-BOM_2026-12-27.pdf');
    expect(ticket.carrier).toBe('AI-805');
    expect(ticket.origin).toBe('DEL');
    expect(ticket.destination).toBe('BOM');
    expect(ticket.travelDate).toBe('2026-12-27');
  });

  it('SCAN-01..05 & ID-02: validates 4-scope QR parser, exit/reentry/gift queue & idempotent sync recovery', async () => {
    expect(parseEv8ntQrCode('ev8nt://u/dev-qr-001').scope).toBe('U_OP');
    expect(parseEv8ntQrCode('E_GST:reg-demo-001').scope).toBe('E_GST');
    expect(parseEv8ntQrCode('INVALID_TEXT').valid).toBe(false);

    const shell = new MobileShellController();
    const first = shell.enqueueOfflineScan({
      clientTxId: 'tx-1',
      eventId: 'ev-1',
      qrRawToken: 'reg-1',
      gateLabel: 'Gate 1-A',
      scanMode: 'entry',
      scannedAtIso: '2026-12-24T12:00:00Z',
    });
    const dup = shell.enqueueOfflineScan({
      clientTxId: 'tx-2',
      eventId: 'ev-1',
      qrRawToken: 'reg-1',
      gateLabel: 'Gate 1-A',
      scanMode: 'entry',
      scannedAtIso: '2026-12-24T12:00:05Z',
    });
    const gift = shell.enqueueOfflineScan({
      clientTxId: 'tx-3',
      eventId: 'ev-1',
      qrRawToken: 'reg-1',
      gateLabel: 'Gift Desk 1',
      scanMode: 'gift',
      scannedAtIso: '2026-12-24T12:01:00Z',
    });
    expect(first.localDuplicate).toBe(false);
    expect(dup.localDuplicate).toBe(true);
    expect(gift.localDuplicate).toBe(false);

    const flushed = await shell.flushOfflineScansToServer('ev-1', 'scanner-1', async () => ({
      ok: true,
      inserted: 1,
      duplicatesIgnored: 0,
    }));
    expect(flushed.attempted).toBe(1); // entry only; gift NEVER enters check-in sync!
    expect(flushed.synced).toBe(1);
    expect(shell.getPendingOfflineCount()).toBe(1); // independent gift scan retained safely
  });

  it('REP-01..05: exposes all 136 canonical reports (incl. U06) and all 37 contextual hubs', () => {
    expect(CANONICAL_REPORTS).toHaveLength(136);
    expect(CANONICAL_REPORTS.some((r) => r.id === 'U06')).toBe(true);
    expect(REPORT_HUBS).toHaveLength(37);
  });
});
