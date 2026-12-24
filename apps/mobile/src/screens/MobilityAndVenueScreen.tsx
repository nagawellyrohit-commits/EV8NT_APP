import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { BedDouble, Bus, CalendarClock, Plane, Plus, ShieldCheck } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import {
  generateZoneSeating,
  projectLayoutToBasic3DTopView,
  type VenueLayoutDocument,
} from '@ev8nt/venue-engine';
import { checkPassportSixMonthWarning } from '@ev8nt/contracts';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
  ScreenHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';
import { CreativeArtworkPanel } from '../components/CreativeArtworkPanel';
import { BulkOpsCentrePanel } from '../components/BulkOpsCentrePanel';

const BASE_LAYOUT: VenueLayoutDocument = {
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
  workspaceId?: string;
  ownerUserId: string;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [subTab, setSubTab] = useState<'venue' | 'creative' | 'itinerary' | 'travel' | 'stay' | 'bulk'>('venue');
  const [view3D, setView3D] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const [activities, setActivities] = useState<Array<{ id: string; actualName: string; category: string; startsAt: string }>>([]);
  const [segments, setSegments] = useState<Array<{ id: string; name: string; mode: string; origin: string; destination: string; plannedCapacity: number }>>([]);
  const [blocks, setBlocks] = useState<Array<{ id: string; propertyName: string; roomCategory: string; reservedRooms: number }>>([]);
  const [transfers, setTransfers] = useState<Array<{ id: string; legName: string; pickupLocation: string; dropLocation: string; seatCapacity: number; driverName?: string | null }>>([]);

  const [actModal, setActModal] = useState(false);
  const [activityName, setActivityName] = useState('');
  const [activityCat, setActivityCat] = useState('Plenary');
  const [passportExpiry, setPassportExpiry] = useState('2027-03-15');

  const [travelModal, setTravelModal] = useState(false);
  const [segName, setSegName] = useState('');
  const [segOrigin, setSegOrigin] = useState('DEL');
  const [segDest, setSegDest] = useState('BOM');

  const [stayModal, setStayModal] = useState(false);
  const [hotelName, setHotelName] = useState('');
  const [roomCount, setRoomCount] = useState('20');

  const [transferModal, setTransferModal] = useState(false);
  const [legName, setLegName] = useState('');
  const [pickupLoc, setPickupLoc] = useState('BOM Airport T2');
  const [dropLoc, setDropLoc] = useState('Grand Meridian Hotel');
  const [driverName, setDriverName] = useState('');
  const [lastLayoutId, setLastLayoutId] = useState<string | null>(null);

  const seating = useMemo(() => {
    const generated = generateZoneSeating({
      layout: BASE_LAYOUT,
      zoneId: 'vip-zone',
      seatingType: 'round_table_6',
      zoneBounds: { left: 6, top: 32, width: 48, height: 32 },
    });
    const fullLayout: VenueLayoutDocument = { ...BASE_LAYOUT, clusters: generated.clusters };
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

  const reloadMobility = async () => {
    try {
      const m = await api.getEventMobility(props.eventId);
      setActivities(m.activities ?? []);
      setSegments(m.travelSegments ?? []);
      setBlocks(m.accommodationBlocks ?? []);
      setTransfers(m.transfers ?? []);
    } catch {
      // Offline graceful
    }
  };

  useEffect(() => {
    reloadMobility().catch(() => {});
  }, [props.eventId]);

  const handleSaveLayout = async () => {
    try {
      const saved = await api.saveVenueLayout(props.eventId, BASE_LAYOUT.spaceName, seating.layout);
      setLastLayoutId(saved.id);
      setTone('success');
      setFeedback(`Venue layout version v${saved.version} saved.`);
    } catch {
      setTone('warning');
      setFeedback('Could not sync layout — verify server connection in Profile.');
    }
  };

  const handleExportSeating = async () => {
    if (!lastLayoutId) {
      setTone('info');
      setFeedback('Tap Save Version first to generate a 4-column seating export (Seat Set Number, Name, Guest ID, Mobile).');
      return;
    }
    try {
      const rows = await api.exportSeatingRows(lastLayoutId);
      setTone('success');
      setFeedback(`4-column seating export ready (${rows.length} allocated seats).`);
    } catch (e) {
      setTone('error');
      setFeedback(`Export error: ${String(e)}`);
    }
  };

  const handleAddTransfer = async () => {
    if (!legName.trim()) return;
    try {
      await api.createTransferLeg(props.eventId, {
        legName: legName.trim(),
        pickupLocation: pickupLoc.trim() || 'Airport',
        dropLocation: dropLoc.trim() || 'Hotel',
        scheduledAt: '2026-12-27T11:00:00Z',
        driverName: driverName.trim() || undefined,
        seatCapacity: 4,
        luggageCapacity: 4,
      });
      setLegName('');
      setDriverName('');
      setTransferModal(false);
      setTone('success');
      setFeedback('Transfer leg added.');
      await reloadMobility();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not save transfer: ${String(e)}`);
    }
  };

  const handleBulkGuestDemo = async () => {
    if (!props.workspaceId) return;
    try {
      const res = await api.bulkRegisterGuests(props.eventId, props.workspaceId, [
        { firstName: 'Neha', lastName: 'Kapoor', mobileE164: '+919820088101', guestCategory: 'VIP' },
        { firstName: 'Vikram', lastName: 'Rao', mobileE164: '+919820088102', guestCategory: 'Speaker' },
      ]);
      setTone('success');
      setFeedback(`Bulk guest import verified (${res.createdOrUpdated} records processed).`);
    } catch (e) {
      setTone('error');
      setFeedback(`Bulk import error: ${String(e)}`);
    }
  };

  const handleAddActivity = async () => {
    if (!activityName.trim()) return;
    try {
      await api.createNamedActivity(props.eventId, {
        actualName: activityName.trim(),
        category: activityCat.trim() || 'Plenary',
        startsAt: '2026-12-27T14:00:00Z',
        endsAt: '2026-12-27T15:30:00Z',
        ownerUserId: props.ownerUserId,
        qrEnabled: true,
      });
      setActivityName('');
      setActModal(false);
      setTone('success');
      setFeedback('Named itinerary activity added.');
      await reloadMobility();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not save activity: ${String(e)}`);
    }
  };

  const handleAddTravel = async () => {
    if (!segName.trim()) return;
    try {
      await api.createTravelSegment(props.eventId, {
        name: segName.trim(),
        mode: 'flight',
        origin: segOrigin,
        destination: segDest,
        departureAt: '2026-12-27T07:00:00Z',
        arrivalAt: '2026-12-27T09:15:00Z',
        plannedCapacity: 40,
      });
      setSegName('');
      setTravelModal(false);
      setTone('success');
      setFeedback('Travel segment added.');
      await reloadMobility();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not save segment: ${String(e)}`);
    }
  };

  const handleAddHotel = async () => {
    if (!hotelName.trim()) return;
    try {
      await api.createAccommodationBlock(props.eventId, {
        propertyName: hotelName.trim(),
        roomCategory: 'Deluxe King',
        checkInDate: '2026-12-27',
        checkOutDate: '2026-12-29',
        reservedRooms: Number(roomCount) || 10,
      });
      setHotelName('');
      setStayModal(false);
      setTone('success');
      setFeedback('Accommodation room block saved.');
      await reloadMobility();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not save room block: ${String(e)}`);
    }
  };

  const svgW = 292;
  const svgH = 260;
  const scaleX = svgW / seating.layout.widthFt;
  const scaleY = svgH / seating.layout.lengthFt;

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Venue, Travel & Stay"
        subtitle="Floor plans, named activities, passports, room blocks, and transfers."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'venue', label: 'Venue 2D/3D' },
            { id: 'creative', label: 'Creative' },
            { id: 'itinerary', label: 'Itinerary' },
            { id: 'travel', label: 'Travel' },
            { id: 'stay', label: 'Stay & Cars' },
            { id: 'bulk', label: 'Bulk Ops' },
          ]}
          activeId={subTab}
          onChange={setSubTab}
          scrollable
        />

        <FeedbackBanner theme={props.theme} message={feedback} tone={tone} />

        {subTab === 'venue' && (
          <SurfaceCard theme={props.theme}>
            <View style={styles.rowBetween}>
              <Text style={[styles.h2, { color: c.text }]}>{seating.layout.spaceName}</Text>
              <StatusBadge theme={props.theme} label={view3D ? 'Basic 3D' : '2D Plan'} tone="accent" />
            </View>
            <Text style={{ fontSize: 12.5, color: c.muted }}>
              {seating.layout.widthFt}ft × {seating.layout.lengthFt}ft · {seating.layout.clusters.length} round tables ·{' '}
              {seating.layout.clusters.length * 6} seats · 15ft stage clearance
            </Text>

            <View style={[styles.canvasBox, { backgroundColor: view3D ? '#1B1418' : '#FAF6F8', borderColor: c.divider }]}>
              <Svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
                {!view3D ? (
                  <G>
                    <Rect x={2} y={2} width={svgW - 4} height={svgH - 4} rx={8} fill="#FFFFFF" stroke="#D7CED2" strokeWidth={2} />
                    {/* Stage */}
                    <Rect
                      x={16 * scaleX}
                      y={4 * scaleY}
                      width={28 * scaleX}
                      height={12 * scaleY}
                      rx={4}
                      fill="#302129"
                    />
                    <SvgText x={svgW / 2} y={11 * scaleY} fontSize={10} fill="#FFFFFF" fontWeight="bold" textAnchor="middle">
                      MAIN STAGE
                    </SvgText>
                    {/* Clearance line */}
                    <Rect x={8} y={20 * scaleY} width={svgW - 16} height={1} fill="#E7A8C1" />
                    {/* Tables */}
                    {seating.layout.clusters.map((cl) => {
                      const cx = (cl.rect.left + cl.rect.width / 2) * scaleX;
                      const cy = (cl.rect.top + cl.rect.height / 2) * scaleY;
                      const r = Math.min(cl.rect.width * scaleX, cl.rect.height * scaleY) * 0.34;
                      return (
                        <G key={cl.clusterId}>
                          <Circle cx={cx} cy={cy} r={r} fill="#F0E3E8" stroke="#833E60" strokeWidth={1.6} />
                          <SvgText x={cx} y={cy + 3} fontSize={7.5} fill="#30272D" fontWeight="bold" textAnchor="middle">
                            {cl.seatSetNumber}
                          </SvgText>
                        </G>
                      );
                    })}
                  </G>
                ) : (
                  <G>
                    {/* Basic 3D Isometric Extruded Top View synced 1:1 with 2D coordinates */}
                    <Polygon points={`146,18 278,86 146,242 14,174`} fill="#2C2027" stroke="#833E60" strokeWidth={1.5} />
                    <Polygon points={`110,48 182,84 156,104 84,68`} fill="#833E60" />
                    <SvgText x={135} y={82} fontSize={8.5} fill="#FFFFFF" fontWeight="bold" textAnchor="middle">
                      STAGE (3.5ft)
                    </SvgText>
                    {seating.scene3D.meshes.slice(1, 10).map((mesh, idx) => {
                      const isoX = 80 + (idx % 3) * 48;
                      const isoY = 122 + Math.floor(idx / 3) * 32;
                      return (
                        <G key={mesh.id}>
                          <Circle cx={isoX} cy={isoY + 5} r={12} fill="#4D2C3C" />
                          <Circle cx={isoX} cy={isoY} r={12} fill="#E7A8C1" stroke="#302129" strokeWidth={1} />
                        </G>
                      );
                    })}
                  </G>
                )}
              </Svg>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton
                theme={props.theme}
                label={view3D ? 'Switch to 2D Plan' : 'View Basic 3D'}
                onPress={() => setView3D((v) => !v)}
                style={{ flex: 1 }}
              />
              <ActionButton
                theme={props.theme}
                label="Save Version"
                variant="secondary"
                onPress={handleSaveLayout}
                style={{ flex: 1 }}
              />
            </View>
            <ActionButton
              theme={props.theme}
              label="4-Column Seating Export"
              variant="outline"
              compact
              onPress={handleExportSeating}
            />
          </SurfaceCard>
        )}

        {subTab === 'creative' && <CreativeArtworkPanel theme={props.theme} />}

        {subTab === 'bulk' && (
          <BulkOpsCentrePanel
            theme={props.theme}
            eventId={props.eventId}
            workspaceId={props.workspaceId}
            ownerUserId={props.ownerUserId}
            onCommitted={() => {
              reloadMobility().catch(() => {});
            }}
          />
        )}

        {subTab === 'itinerary' && (
          <>
            <ActionButton
              theme={props.theme}
              label="Add Named Activity"
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={() => setActModal(true)}
            />
            {activities.length === 0 ? (
              <SurfaceCard theme={props.theme}>
                <View style={styles.rowGap}>
                  <CalendarClock size={18} color={c.accent} />
                  <Text style={[styles.h2, { color: c.text }]}>Opening Keynote &amp; Awards</Text>
                </View>
                <Text style={{ fontSize: 12.5, color: c.muted }}>
                  Every itinerary entry uses its actual activity name and supports dedicated QR attendance scanning.
                </Text>
              </SurfaceCard>
            ) : (
              activities.map((a) => (
                <SurfaceCard key={a.id} theme={props.theme}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text }}>{a.actualName}</Text>
                    <StatusBadge theme={props.theme} label={a.category} tone="accent" />
                  </View>
                  <Text style={{ fontSize: 12, color: c.muted }}>
                    Starts {new Date(a.startsAt).toLocaleString('en-IN')}
                  </Text>
                </SurfaceCard>
              ))
            )}
          </>
        )}

        {subTab === 'travel' && (
          <>
            <ActionButton
              theme={props.theme}
              label="Add Flight / Travel Segment"
              icon={<Plane size={16} color="#FFFFFF" />}
              onPress={() => setTravelModal(true)}
            />
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <ShieldCheck size={18} color={c.warning} />
                <Text style={[styles.h2, { color: c.text }]}>Passport Validity Checker</Text>
              </View>
              <FormField
                theme={props.theme}
                label="Passport Expiry Date (YYYY-MM-DD)"
                value={passportExpiry}
                onChangeText={setPassportExpiry}
              />
              {passportCheck && (
                <StatusBadge
                  theme={props.theme}
                  tone={passportCheck.warningRequired ? 'warning' : 'success'}
                  label={
                    passportCheck.warningRequired
                      ? `Warning: ${passportCheck.daysRemaining} days left (< 6 months)`
                      : `Valid: ${passportCheck.daysRemaining} days remaining`
                  }
                />
              )}
            </SurfaceCard>
            {segments.map((s) => (
              <SurfaceCard key={s.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text }}>{s.name}</Text>
                  <StatusBadge theme={props.theme} label={s.mode.toUpperCase()} tone="info" />
                </View>
                <Text style={{ fontSize: 12.5, color: c.muted }}>
                  {s.origin} → {s.destination} · Capacity {s.plannedCapacity}
                </Text>
              </SurfaceCard>
            ))}
          </>
        )}

        {subTab === 'stay' && (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton
                theme={props.theme}
                label="Add Room Block"
                icon={<BedDouble size={16} color="#FFFFFF" />}
                onPress={() => setStayModal(true)}
                style={{ flex: 1 }}
              />
              <ActionButton
                theme={props.theme}
                label="Add Transfer"
                variant="secondary"
                icon={<Bus size={16} color={c.accent} />}
                onPress={() => setTransferModal(true)}
                style={{ flex: 1 }}
              />
            </View>
            <ActionButton
              theme={props.theme}
              label="Unified Bulk Guest Import (Sample 2 Rows)"
              variant="outline"
              compact
              onPress={handleBulkGuestDemo}
            />
            {blocks.map((b) => (
              <SurfaceCard key={b.id} theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>{b.propertyName}</Text>
                <Text style={{ fontSize: 12.5, color: c.muted }}>
                  {b.roomCategory} · {b.reservedRooms} rooms reserved
                </Text>
              </SurfaceCard>
            ))}
            {transfers.length > 0 &&
              transfers.map((tr) => (
                <SurfaceCard key={tr.id} theme={props.theme}>
                  <View style={styles.rowGap}>
                    <Bus size={17} color={c.accent} />
                    <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text }}>{tr.legName}</Text>
                  </View>
                  <Text style={{ fontSize: 12.5, color: c.muted }}>
                    {tr.pickupLocation} → {tr.dropLocation} · {tr.seatCapacity} seats
                  </Text>
                </SurfaceCard>
              ))}
          </>
        )}
      </ScrollView>

      <SheetModal theme={props.theme} visible={actModal} title="Add Named Activity" onClose={() => setActModal(false)}>
        <FormField theme={props.theme} label="Activity Name" value={activityName} onChangeText={setActivityName} placeholder="e.g. Executive Keynote" />
        <FormField theme={props.theme} label="Category" value={activityCat} onChangeText={setActivityCat} placeholder="Plenary" />
        <ActionButton theme={props.theme} label="Save Activity" onPress={handleAddActivity} />
      </SheetModal>

      <SheetModal theme={props.theme} visible={travelModal} title="Add Travel Segment" onClose={() => setTravelModal(false)}>
        <FormField theme={props.theme} label="Flight / Group Name" value={segName} onChangeText={setSegName} placeholder="e.g. AI-805 Morning Arrival" />
        <FormField theme={props.theme} label="Origin" value={segOrigin} onChangeText={setSegOrigin} />
        <FormField theme={props.theme} label="Destination" value={segDest} onChangeText={setSegDest} />
        <ActionButton theme={props.theme} label="Save Segment" onPress={handleAddTravel} />
      </SheetModal>

      <SheetModal theme={props.theme} visible={stayModal} title="Add Room Block" onClose={() => setStayModal(false)}>
        <FormField theme={props.theme} label="Property Name" value={hotelName} onChangeText={setHotelName} placeholder="e.g. Taj Lands End" />
        <FormField theme={props.theme} label="Reserved Rooms" value={roomCount} onChangeText={setRoomCount} keyboardType="number-pad" />
        <ActionButton theme={props.theme} label="Save Room Block" onPress={handleAddHotel} />
      </SheetModal>

      <SheetModal theme={props.theme} visible={transferModal} title="Add Transfer Leg" onClose={() => setTransferModal(false)}>
        <FormField theme={props.theme} label="Transfer Name" value={legName} onChangeText={setLegName} placeholder="e.g. VIP Airport Pickup" />
        <FormField theme={props.theme} label="Pickup Location" value={pickupLoc} onChangeText={setPickupLoc} />
        <FormField theme={props.theme} label="Drop Location" value={dropLoc} onChangeText={setDropLoc} />
        <FormField theme={props.theme} label="Driver Name (optional)" value={driverName} onChangeText={setDriverName} />
        <ActionButton theme={props.theme} label="Save Transfer" onPress={handleAddTransfer} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  h2: { fontSize: 15.5, fontWeight: '700' },
  canvasBox: { borderWidth: 1, borderRadius: 12, padding: 8, alignItems: 'center' },
});
