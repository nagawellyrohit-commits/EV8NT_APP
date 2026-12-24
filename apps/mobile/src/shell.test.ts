import { describe, expect, it } from 'vitest';
import { MobileShellController } from './shell.js';
import { buildTimestampedTaskMedia, parseEv8ntQrCode } from './services/device-services.js';

describe('@ev8nt/mobile — Marketplace-First Shell, DEC-01 Switch & Offline Scan Queue', () => {
  it('opens in Marketplace, switches cleanly to Workspace with Marketplace bottom-right tab, and enforces local offline dedupe', () => {
    const shell = new MobileShellController();
    expect(shell.getInitialDomain()).toBe('marketplace');

    const mTabs = shell.switchDomain('marketplace');
    expect(mTabs.at(-1)?.label).toBe('My Workspace');

    const wTabs = shell.switchDomain('workspace');
    expect(wTabs.at(-1)?.label).toBe('Marketplace');

    // High-contrast QR scanner override
    expect(shell.getActiveTheme('qr-scanner').isCriticalSurfaceOverride).toBe(true);

    // Offline durable scan queue local duplicate guard
    const first = shell.enqueueOfflineScan({
      clientTxId: 'tx-1',
      eventId: 'ev-1',
      qrRawToken: 'E_GST:reg-1',
      gateLabel: 'Gate 1-A',
      scanMode: 'entry',
      scannedAtIso: new Date().toISOString(),
    });
    expect(first.queued).toBe(true);

    const dup = shell.enqueueOfflineScan({
      clientTxId: 'tx-2',
      eventId: 'ev-1',
      qrRawToken: 'E_GST:reg-1',
      gateLabel: 'Gate 1-A',
      scanMode: 'entry',
      scannedAtIso: new Date().toISOString(),
    });
    expect(dup.localDuplicate).toBe(true);
    expect(shell.getPendingOfflineCount()).toBe(1);
  });

  it('enforces Theme Studio opaque critical-surface override and flushes offline queue idempotently on server 2xx', async () => {
    const shell = new MobileShellController();
    shell.setThemePreference({ palette: 'royal', mode: 'dark', treatment: 'glassmorphism' });

    const scannerTheme = shell.getActiveTheme('qr-scanner');
    expect(scannerTheme.isCriticalSurfaceOverride).toBe(true);

    shell.enqueueOfflineScan({
      clientTxId: 'tx-sync-1',
      eventId: 'ev-sync',
      qrRawToken: 'reg-101',
      gateLabel: 'VIP Gate',
      scanMode: 'entry',
      scannedAtIso: '2026-12-26T09:00:00Z',
    });

    const synced = await shell.flushOfflineScansToServer('ev-sync', 'scanner-1', async () => ({
      ok: true,
      inserted: 1,
      duplicatesIgnored: 0,
    }));
    expect(synced.synced).toBe(1);
    expect(shell.getPendingOfflineCount()).toBe(0);
  });

  it('parses all 4 strict EV8NT QR scopes (U_OP, B_PUB, E_GST, E_ACT), rejects invalid QR, and stamps captured task media', () => {
    expect(parseEv8ntQrCode('ev8nt://u/abc123').scope).toBe('U_OP');
    expect(parseEv8ntQrCode('ev8nt://biz/grand-meridian').scope).toBe('B_PUB');
    expect(parseEv8ntQrCode('E_GST:reg-99').scope).toBe('E_GST');
    expect(parseEv8ntQrCode('E_ACT:act-42').scope).toBe('E_ACT');
    expect(parseEv8ntQrCode('https://evil.example/phish').valid).toBe(false);

    const media = buildTimestampedTaskMedia('file:///photo.jpg', ' Stage truss check ');
    expect(media.description).toBe('Stage truss check');
    expect(media.realCapturedAtIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
