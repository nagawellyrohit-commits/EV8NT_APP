import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Sparkles } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';

const MERIDIAN_IMG = require('../../assets/images/meridian-hd.jpg');
const IVORY_IMG = require('../../assets/images/venue-banquet-hd.jpg');

const COMPARISON_ROWS = [
  { label: 'Minimum Fee', a: 'Above ₹5L', b: 'Above ₹6L' },
  { label: 'Pricing Basis', a: 'Per Event', b: 'Per Event' },
  { label: 'Capacity', a: '350 Guests', b: '450 Guests' },
  { label: 'Location', a: 'Mumbai', b: 'Mumbai' },
  { label: 'Setting', a: 'Indoor', b: 'Indoor' },
  { label: 'Availability', a: 'On Request', b: 'On Request' },
];

/**
 * Faithful Native React Native reproduction of Approved Original Specimen:
 * Figma File 03 · Page 01 · "Compare Venues" (Node 3:1421)
 */
export function ApprovedCompareScreen(props: {
  theme: ResolvedTheme;
  onBack: () => void;
  onCreateEnquiry: () => void;
}) {
  const { colors: c } = props.theme;
  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <View style={styles.rowBetween}>
        <Pressable style={styles.backBtn} onPress={props.onBack}>
          <ArrowLeft size={18} strokeWidth={2.2} color={c.accent} />
          <Text style={[styles.backText, { color: c.accent }]}>Saved</Text>
        </Pressable>
        <View style={[styles.askPill, { borderColor: c.divider, backgroundColor: c.canvas }]}>
          <Sparkles size={14} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.askText, { color: c.accent }]}>Ask EV8NT</Text>
        </View>
      </View>

      <View style={styles.rowBetween}>
        <Text style={[styles.screenTitle, { color: c.text }]}>Compare Venues</Text>
        <Text style={[styles.addLink, { color: c.accent }]}>Add Venue</Text>
      </View>

      {/* Side-by-Side Photo Header */}
      <View style={styles.headerGrid}>
        <View style={styles.labelCol} />
        <View style={styles.valCol}>
          <Image source={MERIDIAN_IMG} style={styles.thumb} resizeMode="cover" />
          <Text style={[styles.venueName, { color: c.text }]}>Grand Meridian{'\n'}Ballroom</Text>
        </View>
        <View style={styles.valCol}>
          <Image source={IVORY_IMG} style={styles.thumb} resizeMode="cover" />
          <Text style={[styles.venueName, { color: c.text }]}>Ivory Pavilion</Text>
        </View>
      </View>

      {/* Exact Attribute Comparison Rows */}
      <View style={[styles.table, { borderTopColor: c.divider }]}>
        {COMPARISON_ROWS.map((row) => (
          <View key={row.label} style={[styles.tableRow, { borderBottomColor: c.divider }]}>
            <Text style={[styles.labelCol, styles.rowLabel, { color: c.muted }]}>{row.label}</Text>
            <Text style={[styles.valCol, styles.rowVal, { color: c.text }]}>{row.a}</Text>
            <Text style={[styles.valCol, styles.rowVal, { color: c.text }]}>{row.b}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.disclaimer, { color: c.muted }]}>
        Public attributes only; not final quotations.
      </Text>

      <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onCreateEnquiry}>
        <Text style={styles.ctaText}>Create Enquiry</Text>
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
  screenTitle: { fontSize: 25, fontWeight: '700', letterSpacing: -0.4 },
  addLink: { fontSize: 13, fontWeight: '700' },
  headerGrid: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  labelCol: { width: '28%' },
  valCol: { flex: 1, alignItems: 'center' },
  thumb: { width: '100%', height: 78, borderRadius: 10, marginBottom: 6 },
  venueName: { fontSize: 12.5, fontWeight: '700', textAlign: 'center', lineHeight: 16 },
  table: { borderTopWidth: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, gap: 10 },
  rowLabel: { fontSize: 12.5, fontWeight: '600' },
  rowVal: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  disclaimer: { fontSize: 12, marginTop: 4 },
  cta: { borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  ctaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
