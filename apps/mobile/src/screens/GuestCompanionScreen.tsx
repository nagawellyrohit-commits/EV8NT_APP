import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { canDiscloseSeatToGuest } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';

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
  const [live, setLive] = useState<{
    guestName: string;
    eventName: string;
    rsvpStatus: string;
    checkedIn: boolean;
    seat: { seatSetNumber: string; seatSetName: string } | null;
    roomNumber: string | null;
  } | null>(null);
  const [rsvpMsg, setRsvpMsg] = useState('');

  useEffect(() => {
    const api = new Ev8ntMobileApiClient();
    api
      .getGuestCompanion(props.companionToken)
      .then((res) => setLive(res))
      .catch(() => setLive(null));
  }, [props.companionToken]);

  const fallbackSeat = canDiscloseSeatToGuest({
    guestCheckedIn: props.checkedIn,
    hostReleasedSeatDisclosure: props.hostReleasedSeat,
    seatAssignment: { seatSetNumber: 'T-01', seatSetName: 'Table 01' },
  });

  const displayName = live?.guestName ?? props.guestName;
  const displayEvent = live?.eventName ?? props.eventName;
  const activeRsvp = live?.rsvpStatus ?? 'pending';
  const displayedSeat = live ? live.seat : fallbackSeat.seat;
  const displayedRoom = live ? live.roomNumber : props.roomDisclosed ? '1402 (Disclosed)' : null;

  const updateRsvp = async (rsvpStatus: 'accepted' | 'tentative' | 'declined') => {
    try {
      await new Ev8ntMobileApiClient().recordGuestRsvp(props.companionToken, rsvpStatus);
      setLive((prev) => (prev ? { ...prev, rsvpStatus } : prev));
      setRsvpMsg(`RSVP saved: ${rsvpStatus.toUpperCase()}`);
    } catch (e) {
      setRsvpMsg(`Offline preview: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>{displayName}</Text>
      <Text style={[styles.muted, { color: c.muted }]}>{displayEvent} · RSVP: {activeRsvp.toUpperCase()}</Text>

      <View style={styles.opaqueQr}>
        <Text style={styles.qrLabel}>Gate Entry & Activity QR Credential (Opaque Enforced)</Text>
        <Text style={styles.qrCode}>E_GST::{props.companionToken}</Text>
      </View>

      <View style={styles.rsvpRow}>
        {(['accepted', 'tentative', 'declined'] as const).map((st) => (
          <Pressable
            key={st}
            onPress={() => updateRsvp(st)}
            style={[styles.rsvpBtn, { borderColor: c.divider, backgroundColor: activeRsvp === st ? c.accent : c.canvas }]}
          >
            <Text style={{ color: activeRsvp === st ? '#FFF' : c.text, fontWeight: '700', fontSize: 12 }}>
              {st === 'accepted' ? 'Attending' : st === 'tentative' ? 'Tentative' : 'Decline'}
            </Text>
          </Pressable>
        ))}
      </View>
      {Boolean(rsvpMsg) && <Text style={{ color: c.accent, fontSize: 12, fontWeight: '600' }}>{rsvpMsg}</Text>}

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Seat & Room Privacy (GST-07 / G04–G05)</Text>
        <Text style={{ color: displayedSeat ? c.accent : c.muted, fontWeight: '700', fontSize: 13 }}>
          Seat: {displayedSeat ? `${displayedSeat.seatSetNumber} (${displayedSeat.seatSetName})` : 'Concealed until Check-In & Host Release'}
        </Text>
        <Text style={{ color: displayedRoom ? c.accent : c.muted, fontWeight: '700', fontSize: 13 }}>
          Room: {displayedRoom ?? 'Concealed until Hospitality Check-In'}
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
  rsvpRow: { flexDirection: 'row', gap: 8 },
  rsvpBtn: { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
});
