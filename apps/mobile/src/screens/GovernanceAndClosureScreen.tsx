import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { canMarkLicenceObtained } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';

export function GovernanceAndClosureScreen(props: { theme: ResolvedTheme }) {
  const { colors: c } = props.theme;
  const [hasCopy, setHasCopy] = useState(false);
  const [msg, setMsg] = useState('');

  const tryMarkObtained = () => {
    const allowed = canMarkLicenceObtained(hasCopy ? 'media-ppl-copy-01' : null);
    setMsg(
      allowed
        ? 'LIC-01 Passed: Obtained licence copy attached. Status marked Obtained.'
        : 'LIC-01 Blocked: Uploading the obtained licence copy is mandatory before marking Obtained.',
    );
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Licences, Incidents, Surveys & Closure</Text>
      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>PPL / IPRS Music Licence (LIC-01 / E52)</Text>
        <Pressable onPress={() => setHasCopy((v) => !v)} style={[styles.toggle, { borderColor: c.divider }]}>
          <Text style={{ color: c.text, fontWeight: '600', fontSize: 12.5 }}>
            Obtained Copy Uploaded: {hasCopy ? 'YES (media-ppl-copy-01)' : 'NO'}
          </Text>
        </Pressable>
        <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={tryMarkObtained}>
          <Text style={styles.ctaText}>Mark Licence Obtained</Text>
        </Pressable>
        {Boolean(msg) && <Text style={{ color: c.accent, fontSize: 12.5, fontWeight: '600' }}>{msg}</Text>}
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Anonymous Survey Shield (E56) & Closure (E60)</Text>
        <Text style={[styles.muted, { color: c.muted }]}>
          Anonymous surveys permanently decouple respondentUserId = NULL in PostgreSQL. Event Closure writes an immutable read-only archive snapshot.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 20, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  muted: { fontSize: 12.5 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  toggle: { borderWidth: 1, borderRadius: 8, padding: 10 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700' },
});
