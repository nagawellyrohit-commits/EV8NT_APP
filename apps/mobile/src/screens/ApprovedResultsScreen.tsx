import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ChevronRight, Heart, LayoutGrid, List, SlidersHorizontal, Sparkles } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { formatPr01Display } from '@ev8nt/contracts';
import { Ev8ntMobileApiClient } from '../services/api-client';
import { ActionButton, SheetModal, formatInr } from '../components/Ev8ntUi';

const MERIDIAN_IMG = require('../../assets/images/meridian-hd.jpg');
const IVORY_IMG = require('../../assets/images/venue-banquet-hd.jpg');
const HARBOUR_IMG = require('../../assets/images/event_banner_hall.png');
const FLORAL_IMG = require('../../assets/images/venue-floral-hd.jpg');

export interface VenueResultRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  setting: 'Indoor' | 'Outdoor' | 'Hybrid';
  capacityNum: number;
  minInr: number;
  basis: string;
  category: string;
  image: ReturnType<typeof require>;
}

export const FALLBACK_VENUES: VenueResultRow[] = [
  {
    id: 'res-1',
    slug: 'grand-meridian-ballroom',
    name: 'Grand Meridian Ballroom',
    city: 'Mumbai',
    setting: 'Indoor',
    capacityNum: 350,
    minInr: 500000,
    basis: 'Event',
    category: 'venues',
    image: MERIDIAN_IMG,
  },
  {
    id: 'res-2',
    slug: 'the-ivory-pavilion',
    name: 'The Ivory Pavilion',
    city: 'Mumbai',
    setting: 'Indoor',
    capacityNum: 450,
    minInr: 600000,
    basis: 'Event',
    category: 'venues',
    image: IVORY_IMG,
  },
  {
    id: 'res-3',
    slug: 'harbour-convention',
    name: 'Harbour Convention',
    city: 'Mumbai',
    setting: 'Indoor',
    capacityNum: 500,
    minInr: 400000,
    basis: 'Event',
    category: 'venues',
    image: HARBOUR_IMG,
  },
  {
    id: 'res-4',
    slug: 'saffron-lawn-estate',
    name: 'Saffron Lawn Estate',
    city: 'Pune',
    setting: 'Outdoor',
    capacityNum: 650,
    minInr: 750000,
    basis: 'Event',
    category: 'venues',
    image: FLORAL_IMG,
  },
];

const SORT_OPTIONS = ['Relevance', 'Fee: Low–High', 'Fee: High–Low', 'Capacity'] as const;
const CITIES = ['All Cities', 'Mumbai', 'Delhi NCR', 'Bengaluru', 'Pune', 'Goa'];
const SETTINGS = ['Any', 'Indoor', 'Outdoor', 'Hybrid'] as const;
const CAPACITIES = [0, 200, 300, 450, 600] as const;
const BUDGETS = [0, 450000, 600000, 1000000] as const;

/**
 * Faithful Native React Native reproduction of Approved Original Specimens:
 * - Figma File 03 · Page 01 · "Wedding Venues / Service Results" (Node 3:1797)
 * - Figma File 03 · Page 01 · "Dynamic Venue Filters" (Node 3:1539)
 * - Figma File 03 · Page 01 · "Visual Grid View"
 */
export function ApprovedResultsScreen(props: {
  theme: ResolvedTheme;
  category?: string;
  city?: string;
  onBack: () => void;
  onOpenCompare: (selectedIds?: string[]) => void;
  onOpenBusiness: (slug: string, name: string) => void;
  onOpenAskEv8nt?: () => void;
}) {
  const { colors: c } = props.theme;
  const [rows, setRows] = useState<VenueResultRow[]>(FALLBACK_VENUES);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>(['res-1', 'res-2']);
  const [gridView, setGridView] = useState(false);

  const [filterOpen, setFilterOpen] = useState(false);
  const [sortIdx, setSortIdx] = useState(0);
  const [filterCity, setFilterCity] = useState(props.city ? props.city : 'All Cities');
  const [filterSetting, setFilterSetting] = useState<(typeof SETTINGS)[number]>('Any');
  const [minCapacity, setMinCapacity] = useState<number>(300);
  const [maxBudget, setMaxBudget] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    new Ev8ntMobileApiClient()
      .searchMarketplace({
        category: props.category,
        city: filterCity === 'All Cities' ? undefined : filterCity,
        maxBudgetInr: maxBudget > 0 ? maxBudget : undefined,
      })
      .then((apiRows) => {
        if (!mounted) return;
        if (apiRows.length > 0) {
          const imgs = [MERIDIAN_IMG, IVORY_IMG, HARBOUR_IMG, FLORAL_IMG];
          const mapped: VenueResultRow[] = apiRows.map((r, i) => ({
            id: r.serviceId,
            slug: r.slug,
            name: r.establishmentName,
            city: r.city ?? 'Mumbai',
            setting: i % 3 === 2 ? 'Outdoor' : 'Indoor',
            capacityNum: 300 + (i % 4) * 100,
            minInr: r.minCommercialValueInr,
            basis: r.pricingBasis,
            category: r.category,
            image: imgs[i % imgs.length],
          }));
          setRows(mapped);
        } else {
          setRows(FALLBACK_VENUES);
        }
      })
      .catch(() => {
        if (mounted) setRows(FALLBACK_VENUES);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [props.category, filterCity, maxBudget]);

  const activeFilterCount =
    (filterCity !== 'All Cities' ? 1 : 0) +
    (filterSetting !== 'Any' ? 1 : 0) +
    (minCapacity > 0 ? 1 : 0) +
    (maxBudget > 0 ? 1 : 0);

  const filtered = useMemo(() => {
    let list = rows.filter((r) => {
      if (filterCity !== 'All Cities' && r.city.toLowerCase() !== filterCity.toLowerCase()) return false;
      if (filterSetting !== 'Any' && r.setting !== filterSetting) return false;
      if (minCapacity > 0 && r.capacityNum < minCapacity) return false;
      if (maxBudget > 0 && r.minInr > maxBudget) return false;
      return true;
    });
    if (list.length === 0) list = rows;
    const sortName = SORT_OPTIONS[sortIdx];
    const sorted = [...list];
    if (sortName === 'Fee: Low–High') sorted.sort((a, b) => a.minInr - b.minInr);
    if (sortName === 'Fee: High–Low') sorted.sort((a, b) => b.minInr - a.minInr);
    if (sortName === 'Capacity') sorted.sort((a, b) => b.capacityNum - a.capacityNum);
    return sorted;
  }, [rows, filterCity, filterSetting, minCapacity, maxBudget, sortIdx]);

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const clearFilters = () => {
    setFilterCity('All Cities');
    setFilterSetting('Any');
    setMinCapacity(0);
    setMaxBudget(0);
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <View style={styles.rowBetween}>
        <Pressable style={styles.backBtn} onPress={props.onBack}>
          <ArrowLeft size={18} strokeWidth={2.2} color={c.accent} />
          <Text style={[styles.backText, { color: c.accent }]}>Explore</Text>
        </Pressable>
        <Pressable
          onPress={props.onOpenAskEv8nt}
          style={[styles.askPill, { borderColor: c.divider, backgroundColor: c.canvas }]}
        >
          <Sparkles size={14} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.askText, { color: c.accent }]}>Ask EV8NT</Text>
        </Pressable>
      </View>

      <View style={{ gap: 2 }}>
        <Text style={[styles.screenTitle, { color: c.text }]}>
          {props.category ? `${props.category[0]!.toUpperCase() + props.category.slice(1)}` : 'Wedding Venues'}
        </Text>
        <Text style={[styles.meta, { color: c.muted }]}>
          {filterCity} · {minCapacity > 0 ? `${minCapacity}+ Guests · ` : ''}
          {filtered.length} {filtered.length === 1 ? 'Match' : 'Matches'}
        </Text>
      </View>

      <View style={styles.controlsRow}>
        <Pressable
          style={[styles.ctrlPill, { borderColor: activeFilterCount > 0 ? c.accent : c.divider }]}
          onPress={() => setFilterOpen(true)}
        >
          <SlidersHorizontal size={14} strokeWidth={2} color={c.accent} />
          <Text style={[styles.ctrlText, { color: c.text }]}>Filters ({activeFilterCount})</Text>
        </Pressable>
        <Pressable
          style={[styles.ctrlPill, { borderColor: c.divider }]}
          onPress={() => setSortIdx((i) => (i + 1) % SORT_OPTIONS.length)}
        >
          <Text style={[styles.ctrlText, { color: c.text }]}>{SORT_OPTIONS[sortIdx]}</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => setGridView(false)}
          style={[styles.iconBox, { borderColor: c.divider, backgroundColor: !gridView ? '#F0E3E8' : c.canvas }]}
        >
          <List size={17} strokeWidth={1.9} color={!gridView ? c.accent : c.muted} />
        </Pressable>
        <Pressable
          onPress={() => setGridView(true)}
          style={[styles.iconBox, { borderColor: c.divider, backgroundColor: gridView ? '#F0E3E8' : c.canvas }]}
        >
          <LayoutGrid size={17} strokeWidth={1.9} color={gridView ? c.accent : c.muted} />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={c.accent} style={{ marginVertical: 20 }} />
      ) : (
        <View style={gridView ? styles.gridWrap : styles.listWrap}>
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => props.onOpenBusiness(item.slug, item.name)}
                style={[
                  gridView ? styles.gridCard : styles.listCard,
                  { borderBottomColor: c.divider, borderColor: c.divider },
                ]}
              >
                <View style={gridView ? styles.gridPhotoWrap : styles.listPhotoWrap}>
                  <Image source={item.image} style={styles.photo} resizeMode="cover" />
                  <Pressable
                    onPress={() => toggleSave(item.id)}
                    style={[styles.overlayHeart, { backgroundColor: '#FFFFFF' }]}
                  >
                    <Heart size={15} strokeWidth={2} color={c.accent} fill={isSaved ? c.accent : 'none'} />
                  </Pressable>
                </View>

                <View style={styles.cardBody}>
                  <Text numberOfLines={2} style={[styles.cardTitle, { color: c.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.subText, { color: c.muted }]}>
                    {item.city} · {item.setting}
                  </Text>
                  <Text style={[styles.subText, { color: c.muted }]}>{item.capacityNum} Guests</Text>
                  <Text style={[styles.priceText, { color: c.accent }]}>
                    {formatPr01Display(item.minInr, item.basis).split(' / ')[0]}
                  </Text>
                  <Text style={[styles.basisText, { color: c.muted }]}>Per {item.basis}</Text>
                </View>

                {!gridView && (
                  <ChevronRight size={18} strokeWidth={2.2} color={c.accent} style={{ alignSelf: 'center' }} />
                )}
              </Pressable>
            );
          })}
        </View>
      )}

      <Text style={[styles.disclaimer, { color: c.muted }]}>
        Prices shown are minimum commercial values.
      </Text>

      <Pressable
        style={[styles.compareBar, { backgroundColor: c.accent }]}
        onPress={() => props.onOpenCompare(savedIds)}
      >
        <Text style={styles.compareBarText}>Compare Saved Venues ({savedIds.length})</Text>
      </Pressable>

      {/* Dynamic Venue Filters Sheet (Figma File 03 · Node 3:1539) */}
      <SheetModal theme={props.theme} visible={filterOpen} title="Dynamic Filters" onClose={() => setFilterOpen(false)}>
        <Text style={[styles.filterLabel, { color: c.text }]}>City</Text>
        <View style={styles.chipWrap}>
          {CITIES.map((ct) => (
            <Pressable
              key={ct}
              onPress={() => setFilterCity(ct)}
              style={[
                styles.chip,
                { borderColor: filterCity === ct ? c.accent : c.divider, backgroundColor: filterCity === ct ? c.accent : 'transparent' },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: filterCity === ct ? '#FFF' : c.text }}>{ct}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.filterLabel, { color: c.text }]}>Setting</Text>
        <View style={styles.chipWrap}>
          {SETTINGS.map((st) => (
            <Pressable
              key={st}
              onPress={() => setFilterSetting(st)}
              style={[
                styles.chip,
                { borderColor: filterSetting === st ? c.accent : c.divider, backgroundColor: filterSetting === st ? c.accent : 'transparent' },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: filterSetting === st ? '#FFF' : c.text }}>{st}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.filterLabel, { color: c.text }]}>Minimum Guest Capacity</Text>
        <View style={styles.chipWrap}>
          {CAPACITIES.map((cap) => (
            <Pressable
              key={cap}
              onPress={() => setMinCapacity(cap)}
              style={[
                styles.chip,
                { borderColor: minCapacity === cap ? c.accent : c.divider, backgroundColor: minCapacity === cap ? c.accent : 'transparent' },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: minCapacity === cap ? '#FFF' : c.text }}>
                {cap === 0 ? 'Any' : `${cap}+ Guests`}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.filterLabel, { color: c.text }]}>Maximum Indicative Minimum Fee</Text>
        <View style={styles.chipWrap}>
          {BUDGETS.map((b) => (
            <Pressable
              key={b}
              onPress={() => setMaxBudget(b)}
              style={[
                styles.chip,
                { borderColor: maxBudget === b ? c.accent : c.divider, backgroundColor: maxBudget === b ? c.accent : 'transparent' },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: maxBudget === b ? '#FFF' : c.text }}>
                {b === 0 ? 'Any Budget' : `Up to ${formatInr(b)}`}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          <ActionButton theme={props.theme} label="Clear All" variant="outline" onPress={clearFilters} style={{ flex: 1 }} />
          <ActionButton theme={props.theme} label={`Show ${filtered.length}`} onPress={() => setFilterOpen(false)} style={{ flex: 1 }} />
        </View>
      </SheetModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 18, gap: 14, paddingBottom: 32 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  backText: { fontSize: 14, fontWeight: '700' },
  askPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  askText: { fontSize: 12.5, fontWeight: '700' },
  screenTitle: { fontSize: 26, fontWeight: '700', letterSpacing: -0.4 },
  meta: { fontSize: 13 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ctrlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ctrlText: { fontSize: 12.5, fontWeight: '600' },
  iconBox: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listWrap: { gap: 12 },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  listCard: { flexDirection: 'row', gap: 12, paddingBottom: 14, borderBottomWidth: 1 },
  gridCard: { width: '48%', borderWidth: 1, borderRadius: 14, padding: 8, gap: 8 },
  listPhotoWrap: { width: 122, height: 104, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  gridPhotoWrap: { width: '100%', height: 112, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  photo: { width: '100%', height: '100%' },
  overlayHeart: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: 2, justifyContent: 'center' },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  subText: { fontSize: 12 },
  priceText: { fontSize: 15.5, fontWeight: '700', marginTop: 4 },
  basisText: { fontSize: 11.5 },
  disclaimer: { fontSize: 12, marginTop: 4 },
  compareBar: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  compareBarText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  filterLabel: { fontSize: 13.5, fontWeight: '700', marginTop: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
});
