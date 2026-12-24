import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { parseEv8ntQrCode } from '../services/device-services';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function WorkspaceDirectoryHierarchyScreen(props: { theme: ResolvedTheme; workspaceId?: string; actorUserId?: string }) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [qrInput, setQrInput] = useState('ev8nt://u/dev-qr-scanner-003');
  const [role, setRole] = useState<'team' | 'client' | 'vendor' | 'partner'>('team');
  const [dirName, setDirName] = useState('');
  const [dirMob, setDirMob] = useState('+919820010010');
  const [records, setRecords] = useState<Array<{ id: string; displayName: string; recordType: string; accessState: string }>>([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!props.workspaceId) return;
    api
      .listDirectory(props.workspaceId)
      .then((rows) => setRecords(rows))
      .catch(() => {});
  }, [props.workspaceId]);

  const handleValidateQr = async () => {
    const parsed = parseEv8ntQrCode(qrInput);
    if (!parsed.valid || parsed.scope !== 'U_OP') {
      setMsg('Rejected: Onboarding strictly requires a valid Universal Personal Operational QR (U_OP).');
      return;
    }
    if (props.workspaceId && props.actorUserId) {
      try {
        await api.onboardViaPersonalQr(props.workspaceId, {
          actorUserId: props.actorUserId,
          personalQrUri: qrInput,
          contextualRoleType: role,
          permissions: ['task:execute'],
        });
        setMsg(`Live Onboarded (${parsed.entityId}) as ${role.toUpperCase()} in PostgreSQL!`);
        return;
      } catch (e) {
        setMsg(`Server check: ${String(e)}`);
        return;
      }
    }
    setMsg(`Verified Personal QR (${parsed.entityId}) for ${role.toUpperCase()} onboarding.`);
  };

  const handleAddRecord = async () => {
    if (!dirName.trim() || !props.workspaceId) return;
    try {
      await api.addDirectoryRecord(props.workspaceId, {
        recordType: role === 'partner' ? 'team' : role,
        displayName: dirName.trim(),
        mobileE164: dirMob,
      });
      setDirName('');
      setRecords(await api.listDirectory(props.workspaceId));
      setMsg('Saved directory record to PostgreSQL.');
    } catch (e) {
      setMsg(`Could not save: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Directory, Personal QR & WS-05 Hierarchy</Text>
      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Universal Personal QR Onboarding (ID-02)</Text>
        <TextInput value={qrInput} onChangeText={setQrInput} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <View style={styles.chipRow}>
          {(['team', 'client', 'vendor', 'partner'] as const).map((r) => (
            <Pressable key={r} onPress={() => setRole(r)} style={[styles.chip, { borderColor: c.divider, backgroundColor: role === r ? c.accent : 'transparent' }]}>
              <Text style={{ color: role === r ? '#FFF' : c.text, fontWeight: '700', fontSize: 12 }}>{r}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={handleValidateQr}>
          <Text style={styles.ctaText}>Verify U_OP QR & Onboard</Text>
        </Pressable>
        {Boolean(msg) && <Text style={{ color: c.accent, fontSize: 12.5, fontWeight: '600' }}>{msg}</Text>}
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Add Directory Record (Info-Only Until Activation)</Text>
        <TextInput value={dirName} onChangeText={setDirName} placeholder="Contact / Vendor Name" placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <TextInput value={dirMob} onChangeText={setDirMob} placeholder="+919820010010" placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: '#237A57' }]} onPress={handleAddRecord}>
          <Text style={styles.ctaText}>Save Directory Record</Text>
        </Pressable>
        {records.map((rec) => (
          <Text key={rec.id} style={{ color: c.text, fontSize: 12.5 }}>
            • {rec.displayName} ({rec.recordType.toUpperCase()} · {rec.accessState})
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 20, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13.5 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700' },
});
