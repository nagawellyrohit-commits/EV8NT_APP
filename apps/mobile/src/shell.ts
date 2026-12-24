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
}
