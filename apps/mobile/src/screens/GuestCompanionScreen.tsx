import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BedDouble, CheckCircle2, Lock, Ticket, UserPlus } from 'lucide-react-native';
import { canDiscloseSeatToGuest } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
  QrMatrixGraphic,
  ScreenHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

export function GuestCompanionScreen(props: {
  theme: ResolvedTheme;
  guestName: string;
  eventName: string;
  companionToken: string;
  checkedIn: boolean;
  hostReleasedSeat: boolean;
  roomDisclosed: boolean;
  eventId?: string;
  workspaceId?: string;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [view, setView] = useState<'pass' | 'host'>('pass');
  const [live, setLive] = useState<{
    guestName: string;
    eventName: string;
    rsvpStatus: string;
    checkedIn: boolean;
    seat: { seatSetNumber: string; seatSetName: string } | null;
    roomNumber: string | null;
    activities?: Array<{ activityId: string; actualName: string; startsAt: string }>;
  } | null>(null);
  const [guests, setGuests] = useState<Array<{ id: string; rsvpStatus?: string; seatRevealedAt?: string | null; roomDisclosedAt?: string | null; guest?: { firstName: string; lastName: string; mobileE164: string } }>>([]);
  const [rsvpMsg, setRsvpMsg] = useState('');
  const [regOpen, setRegOpen] = useState(false);
  const [gFirst, setGFirst] = useState('');
  const [gLast, setGLast] = useState('');
  const [gMob, setGMob] = useState('+919820022233');

  const loadGuests = async () => {
    if (!props.eventId) return;
    try {
      const list = await api.listEventGuests(props.eventId);
      setGuests(list as typeof guests);
    } catch {
      // Offline graceful
    }
  };

  useEffect(() => {
    api
      .getGuestCompanion(props.companionToken)
      .then((res) => setLive(res))
      .catch(() => setLive(null));
    loadGuests().catch(() => {});
  }, [props.companionToken, props.eventId]);

  const fallbackSeat = canDiscloseSeatToGuest({
    guestCheckedIn: props.checkedIn,
    hostReleasedSeatDisclosure: props.hostReleasedSeat,
    seatAssignment: { seatSetNumber: 'T-01', seatSetName: 'Table 01' },
  });

  const displayName = live?.guestName ?? props.guestName;
  const displayEvent = live?.eventName ?? props.eventName;
  const activeRsvp = live?.rsvpStatus ?? 'pending';
  const displayedSeat = live ? live.seat : fallbackSeat.seat;
  const displayedRoom = live ? live.roomNumber : props.roomDisclosed ? '1402' : null;

  const updateRsvp = async (rsvpStatus: 'accepted' | 'tentative' | 'declined') => {
    try {
      await api.recordGuestRsvp(props.companionToken, rsvpStatus);
      setLive((prev) => (prev ? { ...prev, rsvpStatus } : prev));
      setRsvpMsg(`Your RSVP is now marked as ${rsvpStatus.toUpperCase()}.`);
    } catch {
      setLive((prev) =>
        prev ? { ...prev, rsvpStatus } : { guestName: displayName, eventName: displayEvent, rsvpStatus, checkedIn: false, seat: null, roomNumber: null },
      );
      setRsvpMsg(`Saved locally: ${rsvpStatus.toUpperCase()}.`);
    }
  };

  const addGuest = async () => {
    if (!gFirst.trim() || !props.eventId || !props.workspaceId) return;
    try {
      await api.registerGuest(props.eventId, {
        workspaceId: props.workspaceId,
        firstName: gFirst.trim(),
        lastName: gLast.trim() || 'Guest',
        mobileE164: gMob.trim(),
        guestCategory: 'VIP',
      });
      setGFirst('');
      setGLast('');
      setRegOpen(false);
      setRsvpMsg('Guest registered and personal pass link issued.');
      await loadGuests();
    } catch (e) {
      setRsvpMsg(`Could not register guest: ${String(e)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Guest Companion Pass"
        subtitle={displayEvent}
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'pass', label: 'My Pass' },
            { id: 'host', label: 'Host Controls' },
          ]}
          activeId={view}
          onChange={setView}
        />

        <FeedbackBanner theme={props.theme} message={rsvpMsg} tone="success" />

        {view === 'pass' ? (
          <>
            <View style={styles.opaquePass}>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Ticket size={18} color="#833E60" />
                  <Text style={styles.passName}>{displayName}</Text>
                </View>
                <StatusBadge theme={props.theme} label={activeRsvp.toUpperCase()} tone={activeRsvp === 'accepted' ? 'success' : 'accent'} />
              </View>
              <QrMatrixGraphic value={`E_GST::${props.companionToken}`} size={168} />
              <Text style={styles.passHint}>Present this high-contrast QR at main entry and activity desks.</Text>
              <Text style={styles.passCode}>E_GST::{props.companionToken}</Text>
            </View>

            <View style={styles.rsvpRow}>
              {(['accepted', 'tentative', 'declined'] as const).map((st) => (
                <Pressable
                  key={st}
                  onPress={() => updateRsvp(st)}
                  style={[
                    styles.rsvpBtn,
                    {
                      borderColor: activeRsvp === st ? c.accent : c.divider,
                      backgroundColor: activeRsvp === st ? c.accent : c.canvas,
                    },
                  ]}
                >
                  <Text style={{ color: activeRsvp === st ? '#FFF' : c.text, fontWeight: '700', fontSize: 12.5 }}>
                    {st === 'accepted' ? 'Attending' : st === 'tentative' ? 'Maybe' : 'Decline'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                {displayedSeat ? <CheckCircle2 size={18} color={c.success} /> : <Lock size={18} color={c.muted} />}
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Seating &amp; Hospitality</Text>
              </View>
              <Text style={{ fontSize: 13, color: displayedSeat ? c.accent : c.muted, fontWeight: '600' }}>
                Seat: {displayedSeat ? `${displayedSeat.seatSetNumber} (${displayedSeat.seatSetName})` : 'Revealed after check-in & host release'}
              </Text>
              <View style={styles.rowGap}>
                <BedDouble size={15} color={displayedRoom ? c.accent : c.muted} />
                <Text style={{ fontSize: 13, color: displayedRoom ? c.accent : c.muted, fontWeight: '600' }}>
                  Room: {displayedRoom ?? 'Revealed after hotel check-in'}
                </Text>
              </View>
            </SurfaceCard>

            {live?.activities && live.activities.length > 0 && (
              <SurfaceCard theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>My Named Itinerary</Text>
                {live.activities.map((a) => (
                  <View key={a.activityId} style={styles.rowBetween}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: c.text }}>{a.actualName}</Text>
                    <Text style={{ fontSize: 11.5, color: c.muted }}>
                      {new Date(a.startsAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                ))}
              </SurfaceCard>
            )}
          </>
        ) : (
          <>
            <SurfaceCard theme={props.theme}>
              <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>Guest Registration &amp; Privacy</Text>
              <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
                Seat numbers and hotel room allocations remain concealed from guests until check-in is completed and released by the host team.
              </Text>
              <ActionButton
                theme={props.theme}
                label="Register Single Guest"
                icon={<UserPlus size={16} color="#FFFFFF" />}
                onPress={() => setRegOpen(true)}
              />
            </SurfaceCard>
            {guests.map((g) => (
              <SurfaceCard key={g.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>
                    {g.guest ? `${g.guest.firstName} ${g.guest.lastName}` : g.id.slice(0, 8)}
                  </Text>
                  <StatusBadge theme={props.theme} label={(g.rsvpStatus ?? 'pending').toUpperCase()} tone="accent" />
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <ActionButton
                    theme={props.theme}
                    label={g.seatRevealedAt ? 'Hide Seat' : 'Release Seat'}
                    variant="outline"
                    compact
                    onPress={async () => {
                      if (!props.eventId) return;
                      await api.toggleSeatDisclosure(props.eventId, g.id, !g.seatRevealedAt);
                      await loadGuests();
                    }}
                    style={{ flex: 1 }}
                  />
                  <ActionButton
                    theme={props.theme}
                    label={g.roomDisclosedAt ? 'Hide Room' : 'Release Room'}
                    variant="outline"
                    compact
                    onPress={async () => {
                      if (!props.eventId) return;
                      await api.toggleRoomDisclosure(props.eventId, g.id, !g.roomDisclosedAt);
                      await loadGuests();
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </SurfaceCard>
            ))}
          </>
        )}
      </ScrollView>

      <SheetModal theme={props.theme} visible={regOpen} title="Register Guest" onClose={() => setRegOpen(false)}>
        <FormField theme={props.theme} label="First Name" value={gFirst} onChangeText={setGFirst} placeholder="Aarav" />
        <FormField theme={props.theme} label="Last Name" value={gLast} onChangeText={setGLast} placeholder="Mehta" />
        <FormField theme={props.theme} label="Mobile Number" value={gMob} onChangeText={setGMob} keyboardType="phone-pad" />
        <ActionButton theme={props.theme} label="Add Guest & Issue Pass" onPress={addGuest} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  opaquePass: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#302129',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    gap: 12,
  },
  passName: { fontSize: 17, fontWeight: '700', color: '#1A1317' },
  passHint: { fontSize: 12, color: '#5A4F55', textAlign: 'center' },
  passCode: { color: '#30272D', fontFamily: 'monospace', fontSize: 11.5 },
  rsvpRow: { flexDirection: 'row', gap: 8 },
  rsvpBtn: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
});
