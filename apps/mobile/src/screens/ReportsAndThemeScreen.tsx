import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  EV8NT_PALETTES,
  type PaletteName,
  type ResolvedTheme,
  type SurfaceTreatment,
  type ThemeMode,
} from '@ev8nt/design-tokens';
import { CANONICAL_REPORTS } from '@ev8nt/report-specs';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function ReportsAndThemeScreen(props: {
  theme: ResolvedTheme;
  palette: PaletteName;
  mode: ThemeMode;
  treatment: SurfaceTreatment;
  onChangeTheme: (next: { palette?: PaletteName; mode?: ThemeMode; treatment?: SurfaceTreatment }) => void;
}) {
  const { colors: c } = props.theme;
  const [selectedReport, setSelectedReport] = useState('U06');
  const [reportJson, setReportJson] = useState<string>('Tap Execute Live SQL to query PostgreSQL 16.');

  const runReport = async (id: string) => {
    setSelectedReport(id);
    setReportJson(`Executing ${id}...`);
    try {
      const res = await new Ev8ntMobileApiClient().executeCanonicalReport(id);
      setReportJson(JSON.stringify(res, null, 2));
    } catch (e) {
      setReportJson(`Offline / Error: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Theme Studio (5 Palettes × 4 Treatments)</Text>
      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.sub, { color: c.muted }]}>Palettes</Text>
        <View style={styles.chipRow}>
          {(Object.keys(EV8NT_PALETTES) as PaletteName[]).map((p) => (
            <Pressable
              key={p}
              onPress={() => props.onChangeTheme({ palette: p })}
              style={[styles.chip, { borderColor: c.divider, backgroundColor: props.palette === p ? c.accent : 'transparent' }]}
            >
              <Text style={{ color: props.palette === p ? '#FFF' : c.text, fontWeight: '700', fontSize: 12 }}>{p}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sub, { color: c.muted, marginTop: 8 }]}>Mode & Surface Treatment</Text>
        <View style={styles.chipRow}>
          {(['light', 'dark'] as ThemeMode[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => props.onChangeTheme({ mode: m })}
              style={[styles.chip, { borderColor: c.divider, backgroundColor: props.mode === m ? c.accent : 'transparent' }]}
            >
              <Text style={{ color: props.mode === m ? '#FFF' : c.text, fontWeight: '700', fontSize: 12 }}>{m}</Text>
            </Pressable>
          ))}
          {(['control-deck', 'glassmorphism', 'neumorphism', 'minimalism'] as SurfaceTreatment[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => props.onChangeTheme({ treatment: t })}
              style={[styles.chip, { borderColor: c.divider, backgroundColor: props.treatment === t ? c.accent : 'transparent' }]}
            >
              <Text style={{ color: props.treatment === t ? '#FFF' : c.text, fontWeight: '600', fontSize: 11.5 }}>{t}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={[styles.h1, { color: c.text }]}>All {CANONICAL_REPORTS.length} Canonical Reports (incl. U06)</Text>
      <View style={[styles.card, { borderColor: c.divider }]}>
        <View style={styles.chipRow}>
          {['P01', 'P11', 'M03', 'E15', 'E19', 'U06', 'G05', 'MP01'].map((id) => (
            <Pressable
              key={id}
              onPress={() => runReport(id)}
              style={[styles.chip, { borderColor: c.divider, backgroundColor: selectedReport === id ? c.accent : 'transparent' }]}
            >
              <Text style={{ color: selectedReport === id ? '#FFF' : c.text, fontWeight: '700', fontSize: 12 }}>{id}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[styles.codeBox, { color: c.text, borderColor: c.divider }]}>{reportJson}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 40 },
  h1: { fontSize: 19, fontWeight: '700' },
  sub: { fontSize: 12, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  codeBox: { fontFamily: 'monospace', fontSize: 11, borderWidth: 1, borderRadius: 8, padding: 10 },
});
