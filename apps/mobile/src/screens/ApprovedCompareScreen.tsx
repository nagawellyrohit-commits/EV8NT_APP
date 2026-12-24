import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Check, Plus, Sparkles } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { FALLBACK_VENUES, type VenueResultRow } from './ApprovedResultsScreen';
import { SheetModal, formatInr } from '../components/Ev8ntUi';

function compactFee(minInr: number): string {
  if (minInr >= 100000) {
    const lakhs = minInr / 100000;
    return `Above ₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
  }
  return `Above ${formatInr(minInr)}`;
}

/**
 * Faithful Native React Native reproduction of Approved Original Specimen:
 * Figma File 03 · Page 01 · "Compare Venues" (Node 3:1421)
 */
export function ApprovedCompareScreen(props: {
  theme: ResolvedTheme;
  initialIds?: string[];
  onBack: () => void;
  onCreateEnquiry: () => void;
  onOpenAskEv8nt?: () => void;
}) {
  const { colors: c } = props.theme;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<VenueResultRow[]>(() => {
    if (props.initialIds && props.initialIds.length >= 2) {
      const matched = FALLBACK_VENUES.filter((v) => props.initialIds!.includes(v.id));
      if (matched.length >= 2) return matched.slice(0, 3);
    }
    return [FALLBACK_VENUES[0]!, FALLBACK_VENUES[1]!];
  });

  const toggleVenue = (v: VenueResultRow) => {
    setSelected((prev) => {
      if (prev.some((x) => x.id === v.id)) {
        return prev.length > 2 ? prev.filter((x) => x.id !== v.id) : prev;
      }
      if (prev.length >= 3) return [prev[0]!, prev[1]!, v];
      return [...prev, v];
    });
  };

  const rows: Array<{ label: string; value: (v: VenueResultRow) => string }> = [
    { label: 'Minimum Fee', value: (v) => compactFee(v.minInr) },
    { label: 'Pricing Basis', value: (v) => `Per ${v.basis}` },
    { label: 'Capacity', value: (v) => `${v.capacityNum} Guests` },
    { label: 'Location', value: (v) => v.city },
    { label: 'Setting', value: (v) => v.setting },
    { label: 'Availability', value: () => 'On Request' },
  ];

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <View style={styles.rowBetween}>
        <Pressable style={styles.backBtn} onPress={props.onBack}>
          <ArrowLeft size={18} strokeWidth={2.2} color={c.accent} />
          <Text style={[styles.backText, { color: c.accent }]}>Saved</Text>
        </Pressable>
        <Pressable
          onPress={props.onOpenAskEv8nt}
          style={[styles.askPill, { borderColor: c.divider, backgroundColor: c.canvas }]}
        >
          <Sparkles size={14} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.askText, { color: c.accent }]}>Ask EV8NT</Text>
        </Pressable>
      </View>

      <View style={styles.rowBetween}>
        <Text style={[styles.screenTitle, { color: c.text }]}>Compare Venues</Text>
        <Pressable onPress={() => setPickerOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Plus size={15} color={c.accent} strokeWidth={2.4} />
          <Text style={[styles.addLink, { color: c.accent }]}>Add Venue</Text>
        </Pressable>
      </View>

      {/* Side-by-Side Photo Header */}
      <View style={styles.headerGrid}>
        <View style={styles.labelCol} />
        {selected.map((v) => (
          <View key={v.id} style={styles.valCol}>
            <Image source={v.image} style={styles.thumb} resizeMode="cover" />
            <Text numberOfLines={2} style={[styles.venueName, { color: c.text }]}>
              {v.name}
            </Text>
          </View>
        ))}
      </View>

      {/* Exact Attribute Comparison Rows */}
      <View style={[styles.table, { borderTopColor: c.divider }]}>
        {rows.map((row) => (
          <View key={row.label} style={[styles.tableRow, { borderBottomColor: c.divider }]}>
            <Text style={[styles.labelCol, styles.rowLabel, { color: c.muted }]}>{row.label}</Text>
            {selected.map((v) => (
              <Text key={v.id} style={[styles.valCol, styles.rowVal, { color: c.text }]}>
                {row.value(v)}
              </Text>
            ))}
          </View>
        ))}
      </View>

      <Text style={[styles.disclaimer, { color: c.muted }]}>
        Public attributes only; not final quotations.
      </Text>

      <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onCreateEnquiry}>
        <Text style={styles.ctaText}>Create Enquiry</Text>
      </Pressable>

      <SheetModal theme={props.theme} visible={pickerOpen} title="Choose Venues to Compare (2–3)" onClose={() => setPickerOpen(false)}>
        {FALLBACK_VENUES.map((v) => {
          const active = selected.some((x) => x.id === v.id);
          return (
            <Pressable
              key={v.id}
              onPress={() => toggleVenue(v)}
              style={[
                styles.pickerRow,
                {
                  borderColor: active ? c.accent : c.divider,
                  backgroundColor: active ? (props.theme.mode === 'dark' ? '#362630' : '#F6EFF2') : 'transparent',
                },
              ]}
            >
              <Image source={v.image} style={styles.pickerThumb} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: '700', fontSize: 14 }}>{v.name}</Text>
                <Text style={{ color: c.muted, fontSize: 12 }}>
                  {v.city} · {v.capacityNum} Guests · {compactFee(v.minInr)}
                </Text>
              </View>
              {active ? <Check size={18} color={c.accent} strokeWidth={2.5} /> : null}
            </Pressable>
          );
        })}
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
  screenTitle: { fontSize: 25, fontWeight: '700', letterSpacing: -0.4 },
  addLink: { fontSize: 13, fontWeight: '700' },
  headerGrid: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  labelCol: { width: '26%' },
  valCol: { flex: 1, alignItems: 'center' },
  thumb: { width: '100%', height: 78, borderRadius: 10, marginBottom: 6 },
  venueName: { fontSize: 12, fontWeight: '700', textAlign: 'center', lineHeight: 16 },
  table: { borderTopWidth: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, gap: 10 },
  rowLabel: { fontSize: 12.5, fontWeight: '600' },
  rowVal: { fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  disclaimer: { fontSize: 12, marginTop: 4 },
  cta: { borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  ctaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
  },
  pickerThumb: { width: 52, height: 42, borderRadius: 8 },
});
