import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera, CheckCircle2, CloudUpload, Gift, ShieldCheck, WifiOff } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import type { MobileShellController } from '../shell';
import { parseEv8ntQrCode } from '../services/device-services';
import { Ev8ntMobileApiClient } from '../services/api-client';

/**
 * High-Contrast Opaque Live QR Scanner Screen:
 * Always stays opaque and high-contrast regardless of Theme Studio treatment
 * to guarantee instant gate scanning reliability in bright or low light.
 */
export function LiveQrScannerScreen(props: {
  theme: ResolvedTheme;
  shell: MobileShellController;
  eventId: string;
  scannerUserId: string;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraActive, setCameraActive] = useState(false);
  const [scanMode, setScanMode] = useState<'entry' | 'exit' | 'reentry' | 'gift' | 'activity'>('entry');
  const [gateLabel, setGateLabel] = useState('Gate 1-A');
  const [giftName, setGiftName] = useState('Welcome Hamper');
  const [overrideGift, setOverrideGift] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [lowWalletBanner, setLowWalletBanner] = useState(false);
  const [qrInput, setQrInput] = useState('E_GST:reg-demo-001');
  const [pendingCount, setPendingCount] = useState(props.shell.getPendingOfflineCount());
  const [history, setHistory] = useState<Array<{ token: string; mode: string; time: string; dup?: boolean }>>([]);
  const [feedback, setFeedback] = useState('Scanner ready. Continues working safely offline.');

  const handleDecodedQr = (rawQr: string) => {
    const parsed = parseEv8ntQrCode(rawQr);
    if (!parsed.valid) {
      setFeedback(`Invalid QR code: ${parsed.error}`);
      return;
    }
    const entity = parsed.entityId ?? rawQr;
    const res = props.shell.enqueueOfflineScan({
      clientTxId: `mob-tx-${Date.now()}`,
      eventId: props.eventId,
      qrRawToken: entity,
      gateLabel,
      scanMode,
      scannedAtIso: new Date().toISOString(),
    });
    setPendingCount(props.shell.getPendingOfflineCount());
    setHistory((prev) => [
      {
        token: entity,
        mode: scanMode,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        dup: res.localDuplicate,
      },
      ...prev.slice(0, 7),
    ]);
    if (res.localDuplicate) {
      setFeedback(`Duplicate blocked: ${entity} was already scanned in this mode.`);
    } else {
      setFeedback(
        scanMode === 'gift'
          ? `Gift "${giftName}" logged for ${entity} (always free).`
          : `Captured ${scanMode.toUpperCase()} for ${entity}. Ready to sync.`,
      );
    }
  };

  const handleSyncNow = async () => {
    setFeedback('Syncing offline scans...');
    const api = new Ev8ntMobileApiClient();
    try {
      const result = await props.shell.flushOfflineScansToServer(
        props.eventId,
        props.scannerUserId,
        async (_url, body) => {
          const payload = body as { scans: Parameters<Ev8ntMobileApiClient['syncOfflineScans']>[1] };
          const resp = await api.syncOfflineScans(props.eventId, payload.scans);
          if ((resp as { billing?: { isLowBalanceWarning?: boolean } }).billing?.isLowBalanceWarning) {
            setLowWalletBanner(true);
          }
          return { ok: true, inserted: resp.inserted, duplicatesIgnored: resp.duplicatesIgnored };
        },
      );
      setPendingCount(props.shell.getPendingOfflineCount());
      setFeedback(`Synced ${result.synced} scans (${result.duplicatesIgnored} duplicates ignored).`);
    } catch {
      setFeedback('Offline — scans stay safely queued on this device until connection returns.');
    }
  };

  const handleGiftRedeem = async () => {
    const parsed = parseEv8ntQrCode(qrInput);
    const regId = parsed.entityId ?? qrInput;
    if (overrideGift && !overrideReason.trim()) {
      setFeedback('Please enter a written reason before authorizing a duplicate gift override.');
      return;
    }
    try {
      await new Ev8ntMobileApiClient().redeemGift(props.eventId, {
        clientTxId: `gift-${Date.now()}`,
        eventRegistrationId: regId,
        stationId: gateLabel,
        giftItemName: giftName,
        scannerUserId: props.scannerUserId,
        stationStockAvailable: 50,
        adminOverrideAuthorized: overrideGift,
        overrideReason: overrideGift ? overrideReason.trim() : undefined,
      });
      setFeedback(`Gift redeemed for ${regId} at ${gateLabel}.`);
    } catch (e) {
      setFeedback(`Gift desk check: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.opaqueContainer}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Live QR Scanner</Text>
          <Text style={styles.subtitle}>High-contrast mode · Works offline</Text>
        </View>
        <View style={styles.pill}>
          <WifiOff size={12} color="#FFFFFF" />
          <Text style={styles.pillText}>Queue: {pendingCount}</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(['entry', 'exit', 'reentry', 'gift', 'activity'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setScanMode(m)}
            style={[styles.modeBtn, { paddingHorizontal: 13 }, scanMode === m && styles.modeBtnActive]}
          >
            <Text style={[styles.modeTxt, scanMode === m && styles.modeTxtActive]}>
              {m === 'entry'
                ? 'Entry'
                : m === 'exit'
                  ? 'Exit'
                  : m === 'reentry'
                    ? 'Re-Entry'
                    : m === 'gift'
                      ? 'Gift Desk'
                      : 'Activity'}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {lowWalletBanner && (
        <View style={{ backgroundColor: '#FDF3E1', borderColor: '#996100', borderWidth: 1, borderRadius: 10, padding: 10 }}>
          <Text style={{ color: '#996100', fontSize: 12, fontWeight: '700' }}>
            Low event wallet balance — authorized live scanning continues uninterrupted. Please top up after peak check-in.
          </Text>
        </View>
      )}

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
          <View style={{ alignItems: 'center', gap: 10 }}>
            <View style={styles.reticle}>
              <Camera size={32} color="#FFFFFF" strokeWidth={1.6} />
            </View>
            <Text style={styles.viewfinderText}>Point camera at Guest or Activity QR</Text>
            <Pressable
              style={styles.camBtn}
              onPress={async () => {
                if (!permission?.granted) {
                  const res = await requestPermission();
                  if (res.granted) setCameraActive(true);
                  else setFeedback('Camera permission denied — enter QR manually below.');
                } else {
                  setCameraActive(true);
                }
              }}
            >
              <Text style={styles.btnText}>Activate Camera</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Gate / Station</Text>
          <TextInput value={gateLabel} onChangeText={setGateLabel} style={styles.input} />
        </View>
        {scanMode === 'gift' && (
          <View style={{ flex: 1.2 }}>
            <Text style={styles.label}>Gift Item</Text>
            <TextInput value={giftName} onChangeText={setGiftName} style={styles.input} />
          </View>
        )}
      </View>

      {scanMode === 'gift' && (
        <View style={{ gap: 6 }}>
          <Pressable
            onPress={() => setOverrideGift((v) => !v)}
            style={{ borderWidth: 1, borderColor: overrideGift ? '#996100' : '#CFC7CB', borderRadius: 9, padding: 10 }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: overrideGift ? '#996100' : '#30272D' }}>
              Admin Duplicate Gift Override: {overrideGift ? 'ENABLED' : 'OFF'}
            </Text>
          </Pressable>
          {overrideGift && (
            <TextInput
              value={overrideReason}
              onChangeText={setOverrideReason}
              placeholder="Required override reason"
              style={styles.input}
              placeholderTextColor="#7A6F75"
            />
          )}
        </View>
      )}

      <View>
        <Text style={styles.label}>Manual QR Fallback</Text>
        <TextInput
          value={qrInput}
          onChangeText={setQrInput}
          style={styles.input}
          placeholder="E_GST:reg-demo-001"
          placeholderTextColor="#7A6F75"
        />
      </View>

      <Pressable
        style={styles.primaryBtn}
        onPress={() => (scanMode === 'gift' ? handleGiftRedeem() : handleDecodedQr(qrInput))}
      >
        {scanMode === 'gift' ? <Gift size={17} color="#FFFFFF" /> : <CheckCircle2 size={17} color="#FFFFFF" />}
        <Text style={styles.btnText}>
          {scanMode === 'gift' ? 'Redeem Gift & Log' : 'Record Scan'}
        </Text>
      </Pressable>

      <Pressable style={styles.syncBtn} onPress={handleSyncNow}>
        <CloudUpload size={17} color="#FFFFFF" />
        <Text style={styles.btnText}>Sync Pending Scans ({pendingCount})</Text>
      </Pressable>

      <View style={styles.feedbackBox}>
        <ShieldCheck size={16} color="#302129" />
        <Text style={styles.feedback}>{feedback}</Text>
      </View>

      {history.length > 0 && (
        <View style={styles.historyCard}>
          <Text style={styles.historyTitle}>Recent Scans</Text>
          {history.map((h, i) => (
            <View key={i} style={styles.historyRow}>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: h.dup ? '#996100' : '#1E1519' }}>
                {h.dup ? 'DUP · ' : ''}{h.token} ({h.mode})
              </Text>
              <Text style={{ fontSize: 11.5, color: '#685E64' }}>{h.time}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  opaqueContainer: { backgroundColor: '#FFFFFF', padding: 20, gap: 13, flexGrow: 1, paddingBottom: 32 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#141117', fontSize: 21, fontWeight: '700' },
  subtitle: { color: '#685E64', fontSize: 12.5 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#237A57',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: '#302129', alignItems: 'center' },
  modeBtnActive: { backgroundColor: '#302129' },
  modeTxt: { color: '#302129', fontWeight: '700', fontSize: 12.5 },
  modeTxtActive: { color: '#FFFFFF' },
  viewfinder: {
    height: 196,
    backgroundColor: '#171115',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  reticle: {
    width: 68,
    height: 68,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E7A8C1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewfinderText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13.5 },
  camBtn: { backgroundColor: '#833E60', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  label: { fontSize: 12, fontWeight: '700', color: '#30272D', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#CFC7CB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: '#111111', fontSize: 13.5 },
  primaryBtn: {
    backgroundColor: '#833E60',
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  syncBtn: {
    backgroundColor: '#237A57',
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F4EFF1',
    borderRadius: 10,
    padding: 12,
  },
  feedback: { color: '#302129', fontWeight: '600', fontSize: 12.5, flex: 1 },
  historyCard: { borderWidth: 1, borderColor: '#E8E2E5', borderRadius: 12, padding: 12, gap: 8 },
  historyTitle: { fontSize: 13.5, fontWeight: '700', color: '#1E1519' },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
