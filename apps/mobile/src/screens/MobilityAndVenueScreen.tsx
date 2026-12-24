import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import {
  generateZoneSeating,
  projectLayoutToBasic3DTopView,
  type VenueLayoutDocument,
} from '@ev8nt/venue-engine';
import { checkPassportSixMonthWarning } from '@ev8nt/contracts';
import { Ev8ntMobileApiClient } from '../services/api-client';

const MOBILE_DEMO_LAYOUT: VenueLayoutDocument = {
  layoutId: 'mob-ballroom-v1',
  eventId: 'demo-event-001',
  spaceName: 'Grand Meridian Ballroom',
  version: 1,
  unit: 'feet',
  widthFt: 60,
  lengthFt: 80,
  ceilingHeightFt: 20,
  orientation: 'portrait',
  rotationDeg: 0,
  infrastructure: [
    { id: 'st-1', type: 'stage', label: 'Main Stage', xFt: 16, yFt: 4, widthFt: 28, depthFt: 12, heightFt: 3.5, rotationDeg: 0 },
  ],
  clusters: [],
  published: true,
};

export function MobilityAndVenueScreen(props: {
  theme: ResolvedTheme;
  eventId: string;
  ownerUserId: string;
}) {
  const { colors: c } = props.theme;
  const [subTab, setSubTab] = useState<'venue' | 'mobility'>('venue');
  const [view3D, setView3D] = useState(false);
  const [activityName, setActivityName] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('2027-03-15');
  const [statusMsg, setStatusMsg] = useState('');

  const seating = useMemo(() => {
    const generated = generateZoneSeating({
      layout: MOBILE_DEMO_LAYOUT,
      zoneId: 'vip-zone',
      seatingType: 'round_table_6',
      zoneBounds: { left: 6, top: 32, width: 48, height: 32 },
    });
    const fullLayout: VenueLayoutDocument = { ...MOBILE_DEMO_LAYOUT, clusters: generated.clusters };
    return {
      layout: fullLayout,
      scene3D: projectLayoutToBasic3DTopView(fullLayout),
    };
  }, []);

  const passportCheck = useMemo(() => {
    const exp = new Date(passportExpiry);
    const travel = new Date('2026-12-27T00:00:00Z');
    if (Number.isNaN(exp.getTime())) return null;
    return checkPassportSixMonthWarning({ passportExpiryDate: exp, referenceTravelDate: travel });
  }, [passportExpiry]);

  const handleAddActivity = async () => {
    if (!activityName.trim()) return;
    setStatusMsg('Saving named activity to PostgreSQL 16...');
    try {
      await new Ev8ntMobileApiClient().createNamedActivity(props.eventId, {
        actualName: activityName.trim(),
        category: 'Plenary',
        startsAt: '2026-12-27T14:00:00Z',
        endsAt: '2026-12-27T15:30:00Z',
        ownerUserId: props.ownerUserId,
        qrEnabled: true,
      });
      setActivityName('');
      setStatusMsg('Named itinerary activity persisted in PostgreSQL 16 (MOB-01)!');
    } catch (e) {
      setStatusMsg(`Offline/API Error: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <View style={styles.toggleRow}>
        <Pressable
          onPress={() => setSubTab('venue')}
          style={[styles.tabPill, { borderColor: c.divider, backgroundColor: subTab === 'venue' ? c.accent : 'transparent' }]}
        >
          <Text style={{ color: subTab === 'venue' ? '#FFF' : c.text, fontWeight: '700', fontSize: 12.5 }}>2D / Basic 3D Venue</Text>
        </Pressable>
        <Pressable
          onPress={() => setSubTab('mobility')}
          style={[styles.tabPill, { borderColor: c.divider, backgroundColor: subTab === 'mobility' ? c.accent : 'transparent' }]}
        >
          <Text style={{ color: subTab === 'mobility' ? '#FFF' : c.text, fontWeight: '700', fontSize: 12.5 }}>Mobility, Passport & Stay</Text>
        </Pressable>
      </View>

      {subTab === 'venue' ? (
        <View style={[styles.card, { borderColor: c.divider }]}>
          <Text style={[styles.h2, { color: c.text }]}>{seating.layout.spaceName} ({seating.layout.widthFt}ft × {seating.layout.lengthFt}ft)</Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            {seating.layout.clusters.length} Cabaret Tables · {seating.layout.clusters.length * 6} Stable Seats · 15ft Stage Clearance
          </Text>
          <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={() => setView3D((v) => !v)}>
            <Text style={styles.ctaText}>{view3D ? 'Show Authoritative 2D Geometry' : 'Show Synchronized Basic 3D Top View'}</Text>
          </Pressable>
          {!view3D ? (
            seating.layout.clusters.slice(0, 6).map((cl) => (
              <View key={cl.clusterId} style={[styles.rowItem, { borderColor: c.divider }]}>
                <Text style={{ color: c.text, fontWeight: '700' }}>{cl.seatSetNumber} · {cl.seatSetName}</Text>
                <Text style={{ color: c.muted, fontSize: 11.5 }}>
                  Pos ({cl.rect.left.toFixed(1)}ft, {cl.rect.top.toFixed(1)}ft) · {cl.seats.length} Seats
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.dark3D}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 }}>
                Basic 3D Top View ({seating.scene3D.meshes.length} Extruded Meshes · Ceiling {seating.scene3D.boundsFt.ceilingHeight}ft)
              </Text>
              <Text style={{ color: '#E7A8C1', fontSize: 11.5 }}>
                Strictly synchronized 1:1 with authoritative 2D coordinates (VP-Q002 H).
              </Text>
            </View>
          )}
        </View>
      ) : (
        <>
          <View style={[styles.card, { borderColor: c.divider }]}>
            <Text style={[styles.h2, { color: c.text }]}>Named Activity Itinerary (MOB-01)</Text>
            <TextInput
              value={activityName}
              onChangeText={setActivityName}
              placeholder="Actual Activity Name (never AM/PM bucket)"
              placeholderTextColor={c.muted}
              style={[styles.input, { borderColor: c.divider, color: c.text }]}
            />
            <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={handleAddActivity}>
              <Text style={styles.ctaText}>Add Named Activity</Text>
            </Pressable>
            {Boolean(statusMsg) && <Text style={{ color: c.accent, fontSize: 12, fontWeight: '600' }}>{statusMsg}</Text>}
          </View>

          <View style={[styles.card, { borderColor: c.divider }]}>
            <Text style={[styles.h2, { color: c.text }]}>6-Month Passport Readiness Check (MOB-04)</Text>
            <TextInput
              value={passportExpiry}
              onChangeText={setPassportExpiry}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={c.muted}
              style={[styles.input, { borderColor: c.divider, color: c.text }]}
            />
            {passportCheck && (
              <Text style={{ color: passportCheck.warningRequired ? '#996100' : '#237A57', fontWeight: '700', fontSize: 12.5 }}>
                {passportCheck.warningRequired
                  ? `WARNING: Only ${passportCheck.daysRemaining} days remaining (< 183-day threshold · E28 flagged)`
                  : `OK: ${passportCheck.daysRemaining} days validity from travel date`}
              </Text>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 40 },
  toggleRow: { flexDirection: 'row', gap: 10 },
  tabPill: { flex: 1, paddingVertical: 10, borderRadius: 999, borderWidth: 1, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  h2: { fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 12 },
  input: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13.5 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  rowItem: { borderTopWidth: 1, paddingTop: 8, gap: 2 },
  dark3D: { backgroundColor: '#1F181C', borderRadius: 10, padding: 14, gap: 6 },
});
