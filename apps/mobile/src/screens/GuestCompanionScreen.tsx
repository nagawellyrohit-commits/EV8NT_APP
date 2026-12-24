import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { canDiscloseSeatToGuest } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';

export function GuestCompanionScreen(props: {
  theme: ResolvedTheme;
  guestName: string;
  eventName: string;
  companionToken: string;
  checkedIn: boolean;
  hostReleasedSeat: boolean;
  roomDisclosed: boolean;
}) {
  const { colors: c } = props.theme;
  const seatView = canDiscloseSeatToGuest({
    guestCheckedIn: props.checkedIn,
    hostReleasedSeatDisclosure: props.hostReleasedSeat,
    seatAssignment: { seatSetNumber: 'T-01', seatSetName: 'Table 01' },
  });

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>{props.guestName}</Text>
      <Text style={[styles.muted, { color: c.muted }]}>{props.eventName} · Zero-Install Free Guest Pass</Text>

      {/* Strictly Opaque Critical QR Pass Surface */}
      <View style={styles.opaqueQr}>
        <Text style={styles.qrLabel}>Gate Entry & Activity QR Credential (Opaque Enforced)</Text>
        <Text style={styles.qrCode}>E_GST::{props.companionToken}</Text>
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Seat & Room Privacy (GST-07 / G04–G05)</Text>
        <Text style={{ color: seatView.seat ? c.accent : c.muted, fontWeight: '700', fontSize: 13 }}>
          Seat: {seatView.seat ? `${seatView.seat.seatSetNumber} (${seatView.seat.seatSetName})` : 'Concealed until Check-In & Host Release'}
        </Text>
        <Text style={{ color: props.roomDisclosed ? c.accent : c.muted, fontWeight: '700', fontSize: 13 }}>
          Room: {props.roomDisclosed ? '1402 (Disclosed)' : 'Concealed until Hospitality Check-In'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 22, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  muted: { fontSize: 12.5 },
  opaqueQr: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#302129', borderRadius: 14, padding: 18, alignItems: 'center', gap: 8 },
  qrLabel: { color: '#111111', fontWeight: '700', fontSize: 13 },
  qrCode: { color: '#30272D', fontFamily: 'monospace', fontSize: 12.5 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
});
