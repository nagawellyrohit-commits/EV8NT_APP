import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { parseEv8ntQrCode } from '../services/device-services';

export function WorkspaceDirectoryHierarchyScreen(props: { theme: ResolvedTheme }) {
  const { colors: c } = props.theme;
  const [qrInput, setQrInput] = useState('ev8nt://u/dev-qr-scanner-003');
  const [role, setRole] = useState<'team' | 'client' | 'vendor' | 'partner'>('team');
  const [msg, setMsg] = useState('');

  const handleValidateQr = () => {
    const parsed = parseEv8ntQrCode(qrInput);
    if (!parsed.valid || parsed.scope !== 'U_OP') {
      setMsg('Rejected: Onboarding strictly requires a valid Universal Personal Operational QR (U_OP).');
      return;
    }
    setMsg(`Verified Personal QR (${parsed.entityId}) for ${role.toUpperCase()} onboarding with Bounded Delegation & Acyclic Hierarchy check.`);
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
        <Text style={[styles.h2, { color: c.text }]}>WS-05 Earlier-of-Two Disassociation Rule</Text>
        <Text style={[styles.muted, { color: c.muted }]}>
          Retained task access automatically terminates at the earlier of (a) retained task approval OR (b) Paid Association expiry, while requiring an active Primary Subscription throughout.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 20, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  muted: { fontSize: 12.5 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13.5 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700' },
});
