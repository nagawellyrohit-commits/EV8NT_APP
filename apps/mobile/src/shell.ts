/**
 * EV8NT Mobile Foundation Shell (Expo React Native + TypeScript)
 * Implements DEC-01 Marketplace-First Navigation, Theme Studio Resolver, and Offline Scan Queue contract.
 */
import {
  EV8NT_NAVIGATION,
  resolveTheme,
  type CriticalSurfaceType,
  type PaletteName,
  type SurfaceTreatment,
  type ThemeMode,
} from '@ev8nt/design-tokens';

export type ActiveDomain = 'marketplace' | 'workspace' | 'guest_companion';

export interface OfflineScanQueueItem {
  clientTxId: string;
  eventId: string;
  qrRawToken: string;
  gateLabel: string;
  scanMode: 'entry' | 'exit' | 'reentry' | 'gift' | 'activity';
  activityId?: string;
  scannedAtIso: string;
  synced: boolean;
}

export class MobileShellController {
  private activeDomain: ActiveDomain = 'marketplace';
  private palette: PaletteName = 'control';
  private mode: ThemeMode = 'light';
  private treatment: SurfaceTreatment = 'control-deck';
  private readonly offlineQueue: OfflineScanQueueItem[] = [];

  getInitialDomain(): ActiveDomain {
    return this.activeDomain; // Opens directly into public Marketplace Home (NAV-01)
  }

  switchDomain(target: ActiveDomain): readonly { id: string; label: string }[] {
    this.activeDomain = target;
    if (target === 'marketplace') return EV8NT_NAVIGATION.marketplaceTabs;
    if (target === 'workspace') return EV8NT_NAVIGATION.workspaceTabs;
    return EV8NT_NAVIGATION.guestCompanionTabs;
  }

  getActiveTheme(criticalSurface?: CriticalSurfaceType) {
    return resolveTheme({
      palette: this.palette,
      mode: this.mode,
      treatment: this.treatment,
      criticalSurface,
    });
  }

  /** Local durable queue guard (SCAN-04) — prevents duplicate local entry writes without claiming cross-device offline dedupe */
  enqueueOfflineScan(item: Omit<OfflineScanQueueItem, 'synced'>): { queued: boolean; localDuplicate: boolean } {
    if (
      item.scanMode === 'entry' &&
      this.offlineQueue.some(
        (q) => q.eventId === item.eventId && q.qrRawToken === item.qrRawToken && q.scanMode === 'entry',
      )
    ) {
      return { queued: false, localDuplicate: true };
    }
    this.offlineQueue.push({ ...item, synced: false });
    return { queued: true, localDuplicate: false };
  }

  getPendingOfflineCount(): number {
    return this.offlineQueue.filter((i) => !i.synced).length;
  }

  setThemePreference(opts: { palette?: PaletteName; mode?: ThemeMode; treatment?: SurfaceTreatment }) {
    if (opts.palette) this.palette = opts.palette;
    if (opts.mode) this.mode = opts.mode;
    if (opts.treatment) this.treatment = opts.treatment;
  }

  /**
   * Flushes pending offline scans in idempotent batches to `POST /v1/events/:eventId/scans/sync`
   * using clientTxId deduplication (SCAN-04). Marks items synced only upon HTTP 2xx server confirmation.
   */
  async flushOfflineScansToServer(
    eventId: string,
    scannerUserId: string,
    poster: (url: string, body: unknown) => Promise<{ ok: boolean; inserted: number; duplicatesIgnored: number }>,
    apiBase = 'http://localhost:4000',
  ): Promise<{ attempted: number; synced: number; duplicatesIgnored: number }> {
    const pending = this.offlineQueue.filter((q) => !q.synced && q.eventId === eventId && q.scanMode !== 'gift');
    if (pending.length === 0) return { attempted: 0, synced: 0, duplicatesIgnored: 0 };

    const res = await poster(`${apiBase}/v1/events/${encodeURIComponent(eventId)}/scans/sync`, {
      scans: pending.map((p) => ({
        clientTxId: p.clientTxId,
        eventRegistrationId: p.qrRawToken,
        scannerUserId,
        gateLabel: p.gateLabel,
        scanMode: p.scanMode,
        activityId: p.activityId,
        scannedAt: p.scannedAtIso,
      })),
    });

    if (res.ok) {
      for (const item of pending) {
        item.synced = true;
      }
      return { attempted: pending.length, synced: res.inserted, duplicatesIgnored: res.duplicatesIgnored };
    }
    return { attempted: pending.length, synced: 0, duplicatesIgnored: 0 };
  }
}
