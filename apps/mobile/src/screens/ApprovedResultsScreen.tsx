import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ChevronRight, Heart, LayoutGrid, List, SlidersHorizontal, Sparkles } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';

const MERIDIAN_IMG = require('../../assets/images/meridian-hd.jpg');
const IVORY_IMG = require('../../assets/images/venue-banquet-hd.jpg');
const HARBOUR_IMG = require('../../assets/images/event_banner_hall.png');

const RESULTS = [
  {
    id: 'res-1',
    name: 'Grand Meridian Ballroom',
    subtitle: 'Mumbai · Indoor',
    capacity: '350 Guests',
    price: 'Above ₹5,00,000',
    basis: 'Per Event',
    image: MERIDIAN_IMG,
  },
  {
    id: 'res-2',
    name: 'The Ivory Pavilion',
    subtitle: 'Mumbai · Indoor',
    capacity: '450 Guests',
    price: 'Above ₹6,00,000',
    basis: 'Per Event',
    image: IVORY_IMG,
  },
  {
    id: 'res-3',
    name: 'Harbour Convention',
    subtitle: 'Mumbai · Indoor',
    capacity: '500 Guests',
    price: 'Above ₹4,00,000',
    basis: 'Per Event',
    image: HARBOUR_IMG,
  },
];

/**
 * Faithful Native React Native reproduction of Approved Original Specimen:
 * Figma File 03 · Page 01 · "Wedding Venues / Service Results" (Node 3:1797)
 */
export function ApprovedResultsScreen(props: {
  theme: ResolvedTheme;
  onBack: () => void;
  onOpenCompare: () => void;
  onOpenBusiness: (slug: string, name: string) => void;
}) {
  const { colors: c } = props.theme;
  const [savedIds, setSavedIds] = useState<string[]>(['res-1', 'res-2']);
  const [gridView, setGridView] = useState(false);

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      {/* Back + Ask EV8NT Top Row */}
      <View style={styles.rowBetween}>
        <Pressable style={styles.backBtn} onPress={props.onBack}>
          <ArrowLeft size={18} strokeWidth={2.2} color={c.accent} />
          <Text style={[styles.backText, { color: c.accent }]}>Explore</Text>
        </Pressable>
        <View style={[styles.askPill, { borderColor: c.divider, backgroundColor: c.canvas }]}>
          <Sparkles size={14} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.askText, { color: c.accent }]}>Ask EV8NT</Text>
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <Text style={[styles.screenTitle, { color: c.text }]}>Wedding Venues</Text>
        <Text style={[styles.meta, { color: c.muted }]}>Mumbai · 300 Guests · 12 Matches</Text>
      </View>

      {/* Filters / Sort / View Toggle Row */}
      <View style={styles.controlsRow}>
        <Pressable style={[styles.ctrlPill, { borderColor: c.divider }]} onPress={() => {}}>
          <SlidersHorizontal size={14} strokeWidth={2} color={c.accent} />
          <Text style={[styles.ctrlText, { color: c.text }]}>Filters (3)</Text>
        </Pressable>
        <Pressable style={[styles.ctrlPill, { borderColor: c.divider }]} onPress={() => {}}>
          <Text style={[styles.ctrlText, { color: c.text }]}>Relevance</Text>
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

      {/* Cards matching original approved proportions */}
      <View style={gridView ? styles.gridWrap : styles.listWrap}>
        {RESULTS.map((item) => {
          const isSaved = savedIds.includes(item.id);
          return (
            <Pressable
              key={item.id}
              onPress={() => props.onOpenBusiness(item.id, item.name)}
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
                <Text style={[styles.subText, { color: c.muted }]}>{item.subtitle}</Text>
                <Text style={[styles.subText, { color: c.muted }]}>{item.capacity}</Text>
                <Text style={[styles.priceText, { color: c.accent }]}>{item.price}</Text>
                <Text style={[styles.basisText, { color: c.muted }]}>{item.basis}</Text>
              </View>

              {!gridView && (
                <ChevronRight size={18} strokeWidth={2.2} color={c.accent} style={{ alignSelf: 'center' }} />
              )}
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.disclaimer, { color: c.muted }]}>
        Prices shown are minimum commercial values.
      </Text>

      <Pressable style={[styles.compareBar, { backgroundColor: c.accent }]} onPress={props.onOpenCompare}>
        <Text style={styles.compareBarText}>Compare Saved Venues ({savedIds.length})</Text>
      </Pressable>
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
  listCard: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  gridCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 8,
    gap: 8,
  },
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
});
