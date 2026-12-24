import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import type { MobileShellController } from '../shell';
import { parseEv8ntQrCode } from '../services/device-services';
import { Ev8ntMobileApiClient } from '../services/api-client';

/**
 * Native High-Contrast Live QR Scanner Screen (SCAN-01..05):
 * Enforces opaque critical surface override regardless of Theme Studio treatment.
 * Uses real expo-camera CameraView on Android/iOS with local offline queue dedupe & idempotent batch sync.
 */
export function LiveQrScannerScreen(props: {
  theme: ResolvedTheme;
  shell: MobileShellController;
  eventId: string;
  scannerUserId: string;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraActive, setCameraActive] = useState(false);
  const [scanMode, setScanMode] = useState<'entry' | 'gift' | 'activity'>('entry');
  const [qrInput, setQrInput] = useState('E_GST:reg-demo-001');
  const [pendingCount, setPendingCount] = useState(props.shell.getPendingOfflineCount());
  const [feedback, setFeedback] = useState('Camera QR Ready · Strictly Opaque High-Contrast Mode');

  const handleDecodedQr = (rawQr: string) => {
    const parsed = parseEv8ntQrCode(rawQr);
    if (!parsed.valid) {
      setFeedback(`Rejected Invalid QR: ${parsed.error}`);
      return;
    }
    const res = props.shell.enqueueOfflineScan({
      clientTxId: `mob-tx-${Date.now()}`,
      eventId: props.eventId,
      qrRawToken: parsed.entityId ?? rawQr,
      gateLabel: 'Gate 1-A',
      scanMode,
      scannedAtIso: new Date().toISOString(),
    });
    setPendingCount(props.shell.getPendingOfflineCount());
    if (res.localDuplicate) {
      setFeedback(`Local Duplicate Blocked (SCAN-04): ${parsed.entityId}`);
    } else {
      setFeedback(`Captured ${scanMode.toUpperCase()} (${parsed.scope}) · Queued offline for idempotent sync.`);
    }
  };

  const handleSyncNow = async () => {
    setFeedback('Syncing offline queue to PostgreSQL 16...');
    const api = new Ev8ntMobileApiClient();
    try {
      const result = await props.shell.flushOfflineScansToServer(
        props.eventId,
        props.scannerUserId,
        async (_url, body) => {
          const payload = body as { scans: Parameters<Ev8ntMobileApiClient['syncOfflineScans']>[1] };
          const resp = await api.syncOfflineScans(props.eventId, payload.scans);
          return { ok: true, inserted: resp.inserted, duplicatesIgnored: resp.duplicatesIgnored };
        },
      );
      setPendingCount(props.shell.getPendingOfflineCount());
      setFeedback(`Synced ${result.synced} scans (${result.duplicatesIgnored} duplicates ignored).`);
    } catch (e) {
      setFeedback(`Offline Sync Deferred (Queue Preserved Safely): ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.opaqueContainer}>
      <View style={styles.topRow}>
        <Text style={styles.title}>Live QR Scanner (Opaque Override: {String(props.theme.isCriticalSurfaceOverride)})</Text>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Offline · {pendingCount}</Text>
        </View>
      </View>

      <View style={styles.modeRow}>
        {(['entry', 'gift', 'activity'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setScanMode(m)}
            style={[styles.modeBtn, scanMode === m && styles.modeBtnActive]}
          >
            <Text style={[styles.modeTxt, scanMode === m && styles.modeTxtActive]}>
              {m === 'entry' ? 'Entry (BILL-01)' : m === 'gift' ? 'Gift (₹0)' : 'Activity'}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.viewfinder}>
        {cameraActive && permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFillObject}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => {
              if (data) {
                setCameraActive(false);
                setQrInput(data);
                handleDecodedQr(data);
              }
            }}
          />
        ) : (
          <>
            <Text style={styles.viewfinderText}>expo-camera Native Viewfinder (Android / iOS)</Text>
            <Text style={styles.viewfinderSub}>SCAN-05 Continuity: Never stops on low wallet balance</Text>
            <Pressable
              style={[styles.primaryBtn, { marginTop: 10, paddingHorizontal: 16, paddingVertical: 8 }]}
              onPress={async () => {
                if (!permission?.granted) {
                  const res = await requestPermission();
                  if (res.granted) setCameraActive(true);
                  else setFeedback('Camera permission denied — use manual QR fallback below.');
                } else {
                  setCameraActive(true);
                }
              }}
            >
              <Text style={styles.btnText}>Open Live Hardware QR Camera</Text>
            </Pressable>
          </>
        )}
      </View>

      <TextInput
        value={qrInput}
        onChangeText={setQrInput}
        style={styles.input}
        placeholder="Scanned QR payload (E_GST:... / E_ACT:...)"
      />

      <Pressable style={styles.primaryBtn} onPress={() => handleDecodedQr(qrInput)}>
        <Text style={styles.btnText}>Capture QR Scan Into Durable Offline Queue</Text>
      </Pressable>

      <Pressable style={styles.syncBtn} onPress={handleSyncNow}>
        <Text style={styles.btnText}>Sync Pending Scans to Live PostgreSQL ({pendingCount})</Text>
      </Pressable>

      <Text style={styles.feedback}>{feedback}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  opaqueContainer: { backgroundColor: '#FFFFFF', padding: 20, gap: 14, flexGrow: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#111111', fontSize: 16, fontWeight: '700', flex: 1 },
  pill: { backgroundColor: '#237A57', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#302129', alignItems: 'center' },
  modeBtnActive: { backgroundColor: '#302129' },
  modeTxt: { color: '#302129', fontWeight: '700', fontSize: 12 },
  modeTxtActive: { color: '#FFFFFF' },
  viewfinder: { height: 150, backgroundColor: '#1E1519', borderRadius: 14, justifyContent: 'center', alignItems: 'center', padding: 16 },
  viewfinderText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  viewfinderSub: { color: '#E7A8C1', fontSize: 11.5, marginTop: 6 },
  input: { borderWidth: 1, borderColor: '#CCCCCC', borderRadius: 10, padding: 12, color: '#111111' },
  primaryBtn: { backgroundColor: '#833E60', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  syncBtn: { backgroundColor: '#237A57', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 },
  feedback: { color: '#833E60', fontWeight: '600', fontSize: 13 },
});
