import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Music2, Package, Plus, Truck, Utensils } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  EmptyState,
  FeedbackBanner,
  FormField,
  ScreenHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

export function ExtendedOpsCampaignsScreen(props: {
  theme: ResolvedTheme;
  workspaceId: string;
  eventId: string;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'vendors' | 'inventory' | 'artists' | 'hospitality'>('vendors');
  const [feedback, setFeedback] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const [vendors, setVendors] = useState<Array<{ id: string; vendorName: string; category: string; title: string; deliveryStatus?: string }>>([]);
  const [items, setItems] = useState<Array<{ id: string; name: string; category: string; unit: string; openingQty: number }>>([]);
  const [artists, setArtists] = useState<Array<{ id: string; artistName: string; riderReady?: boolean; techReady?: boolean; rehearsalDone?: boolean }>>([]);
  const [meals, setMeals] = useState<Array<{ id: string; mealSessionName: string; station: string; menuItem?: string | null; orderStatus?: string }>>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [fieldA, setFieldA] = useState('');
  const [fieldB, setFieldB] = useState('');
  const [qty, setQty] = useState('50');
  const [moveItem, setMoveItem] = useState<{ id: string; name: string } | null>(null);
  const [moveQty, setMoveQty] = useState('5');
  const [moveType, setMoveType] = useState<'issue' | 'consume' | 'return_reusable' | 'damaged'>('issue');

  const reload = async () => {
    try {
      const d = await api.getEventExtendedOps(props.eventId);
      setVendors(d.vendorRequirements ?? []);
      setItems(d.inventoryItems ?? []);
      setArtists(d.artists ?? []);
      setMeals(d.hospitalityOrders ?? []);
    } catch {
      // Graceful empty
    }
  };

  useEffect(() => {
    reload().catch(() => {});
  }, [props.eventId]);

  const submit = async () => {
    if (!fieldA.trim()) return;
    try {
      if (tab === 'vendors') {
        await api.createVendorRequirement(props.eventId, {
          workspaceId: props.workspaceId,
          vendorName: fieldB.trim() || 'SoundCraft Pro',
          category: 'AV & Lighting',
          title: fieldA.trim(),
          informationalDocState: 'approve',
          dueAt: '2026-12-27T18:00:00Z',
        });
        setFeedback('Vendor deliverable logged.');
      } else if (tab === 'inventory') {
        await api.createInventoryItem({
          workspaceId: props.workspaceId,
          eventId: props.eventId,
          name: fieldA.trim(),
          category: fieldB.trim() || 'Production',
          unit: 'units',
          openingQty: Number(qty) || 10,
        });
        setFeedback('Inventory item saved.');
      } else if (tab === 'artists') {
        await api.createArtist(props.eventId, {
          artistName: fieldA.trim(),
          coordinatorUserId: 'dev-owner-001',
          riderReady: true,
          techReady: true,
          rehearsalDone: false,
        });
        setFeedback('Artist readiness checklist created.');
      } else {
        await api.createHospitalityOrder(props.eventId, {
          mealSessionName: fieldB.trim() || 'Gala Dinner',
          station: 'Main Banquet',
          menuItem: fieldA.trim(),
          dietaryPreference: 'Vegetarian',
          orderStatus: 'allocated',
        });
        setFeedback('Hospitality meal order logged.');
      }
      setFieldA('');
      setFieldB('');
      setModalOpen(false);
      setTone('success');
      await reload();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not save: ${String(e)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Production & Hospitality"
        subtitle="Vendor deliverables, inventory stock, artist readiness, and F&B service."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'vendors', label: 'Vendors' },
            { id: 'inventory', label: 'Inventory' },
            { id: 'artists', label: 'Artists' },
            { id: 'hospitality', label: 'F&B' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <FeedbackBanner theme={props.theme} message={feedback} tone={tone} />

        <ActionButton
          theme={props.theme}
          label={
            tab === 'vendors'
              ? 'Add Vendor Deliverable'
              : tab === 'inventory'
                ? 'Add Stock Item'
                : tab === 'artists'
                  ? 'Add Artist / Act'
                  : 'Log Meal Allocation'
          }
          icon={<Plus size={16} color="#FFFFFF" />}
          onPress={() => {
            setFieldA('');
            setFieldB('');
            setModalOpen(true);
          }}
        />

        {tab === 'vendors' &&
          (vendors.length === 0 ? (
            <EmptyState
              theme={props.theme}
              icon={<Truck size={20} color={c.accent} />}
              title="No Vendor Deliverables"
              message="Track requirements and delivery confirmations directly with your event partners."
            />
          ) : (
            vendors.map((v) => (
              <SurfaceCard key={v.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: c.text, flex: 1 }}>{v.title}</Text>
                  <StatusBadge theme={props.theme} label={v.deliveryStatus ?? 'assigned'} tone={v.deliveryStatus === 'accepted' ? 'success' : v.deliveryStatus === 'issue' ? 'error' : 'info'} />
                </View>
                <Text style={{ fontSize: 12.5, color: c.muted }}>
                  {v.vendorName} · {v.category}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(['delivered', 'accepted', 'issue'] as const).map((st) => (
                    <ActionButton
                      key={st}
                      theme={props.theme}
                      label={st[0]!.toUpperCase() + st.slice(1)}
                      variant={st === 'accepted' ? 'success' : st === 'issue' ? 'danger' : 'outline'}
                      compact
                      onPress={async () => {
                        await api.updateVendorDelivery(v.id, st);
                        setTone('success');
                        setFeedback(`Vendor status updated to ${st}.`);
                        await reload();
                      }}
                      style={{ flex: 1 }}
                    />
                  ))}
                </View>
              </SurfaceCard>
            ))
          ))}

        {tab === 'inventory' &&
          (items.length === 0 ? (
            <EmptyState
              theme={props.theme}
              icon={<Package size={20} color={c.accent} />}
              title="No Stock Items Yet"
              message="Track opening quantities and unit-separated stock movements."
            />
          ) : (
            items.map((it) => (
              <SurfaceCard key={it.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>{it.name}</Text>
                  <StatusBadge theme={props.theme} label={`${it.openingQty} ${it.unit}`} tone="accent" />
                </View>
                <Text style={{ fontSize: 12.5, color: c.muted }}>{it.category}</Text>
                <ActionButton
                  theme={props.theme}
                  label="Log Stock Movement"
                  variant="outline"
                  compact
                  onPress={() => setMoveItem({ id: it.id, name: it.name })}
                />
              </SurfaceCard>
            ))
          ))}

        {tab === 'artists' &&
          (artists.length === 0 ? (
            <EmptyState
              theme={props.theme}
              icon={<Music2 size={20} color={c.accent} />}
              title="No Artists Scheduled"
              message="Monitor rider, soundcheck, hospitality, and rehearsal readiness."
            />
          ) : (
            artists.map((ar) => (
              <SurfaceCard key={ar.id} theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>{ar.artistName}</Text>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  <StatusBadge theme={props.theme} label={`Rider: ${ar.riderReady ? 'Ready' : 'Pending'}`} tone={ar.riderReady ? 'success' : 'warning'} />
                  <StatusBadge theme={props.theme} label={`Tech: ${ar.techReady ? 'Ready' : 'Pending'}`} tone={ar.techReady ? 'success' : 'warning'} />
                  <StatusBadge theme={props.theme} label={`Rehearsal: ${ar.rehearsalDone ? 'Done' : 'Pending'}`} tone={ar.rehearsalDone ? 'success' : 'neutral'} />
                </View>
              </SurfaceCard>
            ))
          ))}

        {tab === 'hospitality' &&
          (meals.length === 0 ? (
            <EmptyState
              theme={props.theme}
              icon={<Utensils size={20} color={c.accent} />}
              title="No Meal Orders Logged"
              message="Coordinate dietary preferences, meal sessions, and banquet stations."
            />
          ) : (
            meals.map((m) => (
              <SurfaceCard key={m.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>
                    {m.menuItem ?? m.mealSessionName}
                  </Text>
                  <StatusBadge theme={props.theme} label={m.orderStatus ?? 'allocated'} tone="success" />
                </View>
                <Text style={{ fontSize: 12.5, color: c.muted }}>
                  {m.mealSessionName} · {m.station}
                </Text>
              </SurfaceCard>
            ))
          ))}
      </ScrollView>

      <SheetModal
        theme={props.theme}
        visible={modalOpen}
        title={
          tab === 'vendors'
            ? 'New Vendor Deliverable'
            : tab === 'inventory'
              ? 'New Inventory Item'
              : tab === 'artists'
                ? 'Add Artist / Performer'
                : 'Log Meal Allocation'
        }
        onClose={() => setModalOpen(false)}
      >
        <FormField
          theme={props.theme}
          label={tab === 'artists' ? 'Artist Name' : tab === 'hospitality' ? 'Dish / Dietary Note' : 'Title / Name'}
          value={fieldA}
          onChangeText={setFieldA}
          placeholder="Enter details"
        />
        {tab !== 'artists' && (
          <FormField
            theme={props.theme}
            label={tab === 'vendors' ? 'Vendor Name' : tab === 'inventory' ? 'Category' : 'Meal Session'}
            value={fieldB}
            onChangeText={setFieldB}
          />
        )}
        {tab === 'inventory' && (
          <FormField theme={props.theme} label="Opening Quantity" value={qty} onChangeText={setQty} keyboardType="number-pad" />
        )}
        <ActionButton theme={props.theme} label="Save" onPress={submit} />
      </SheetModal>

      <SheetModal
        theme={props.theme}
        visible={Boolean(moveItem)}
        title={moveItem ? `Stock Movement · ${moveItem.name}` : 'Stock Movement'}
        onClose={() => setMoveItem(null)}
      >
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'issue', label: 'Issue' },
            { id: 'consume', label: 'Consume' },
            { id: 'return_reusable', label: 'Return' },
            { id: 'damaged', label: 'Damaged' },
          ]}
          activeId={moveType}
          onChange={setMoveType}
        />
        <FormField theme={props.theme} label="Quantity" value={moveQty} onChangeText={setMoveQty} keyboardType="number-pad" />
        <ActionButton
          theme={props.theme}
          label="Record Movement"
          onPress={async () => {
            if (!moveItem) return;
            try {
              await api.recordInventoryMovement(moveItem.id, {
                movementType: moveType,
                quantity: Number(moveQty) || 1,
              });
              setMoveItem(null);
              setTone('success');
              setFeedback('Inventory movement recorded.');
              await reload();
            } catch (e) {
              setTone('error');
              setFeedback(`Movement error: ${String(e)}`);
            }
          }}
        />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
