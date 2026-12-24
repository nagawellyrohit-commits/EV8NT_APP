import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { canMarkLicenceObtained } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function GovernanceAndClosureScreen(props: { theme: ResolvedTheme; eventId?: string }) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [hasCopy, setHasCopy] = useState(false);
  const [incidentSummary, setIncidentSummary] = useState('');
  const [counts, setCounts] = useState<{ licences: number; incidents: number; surveys: number } | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!props.eventId) return;
    api
      .getEventGovernance(props.eventId)
      .then((g) => setCounts({ licences: g.licences.length, incidents: g.incidents.length, surveys: g.surveys.length }))
      .catch(() => {});
  }, [props.eventId]);

  const tryMarkObtained = async () => {
    const allowed = canMarkLicenceObtained(hasCopy ? 'media-ppl-copy-01' : null);
    if (!allowed) {
      setMsg('LIC-01 Blocked: Uploading the obtained licence copy is mandatory before marking Obtained.');
      return;
    }
    if (props.eventId) {
      try {
        await api.upsertEventLicence(props.eventId, {
          licenceType: 'PPL / IPRS Music Licence',
          status: 'obtained',
          obtainedCopyMediaId: 'media-ppl-copy-01',
        });
        setMsg('LIC-01 Passed: Saved Obtained licence copy to PostgreSQL.');
        return;
      } catch (e) {
        setMsg(`Server check: ${String(e)}`);
        return;
      }
    }
    setMsg('LIC-01 Passed: Obtained licence copy attached.');
  };

  const logIncident = async () => {
    if (!incidentSummary.trim()) return;
    if (!props.eventId) {
      setMsg('Local preview: Incident logged.');
      return;
    }
    try {
      await api.createIncident(props.eventId, {
        severity: 'medium',
        locationDetails: 'Main Hall Gate',
        summary: incidentSummary.trim(),
      });
      setIncidentSummary('');
      setMsg('Incident saved to PostgreSQL & synced to U06 Personal Report.');
    } catch (e) {
      setMsg(`Could not log incident: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Licences, Incidents, Surveys & Closure</Text>
      {counts && (
        <Text style={[styles.muted, { color: c.muted }]}>
          Live PG16: {counts.licences} Licences · {counts.incidents} Incidents · {counts.surveys} Surveys
        </Text>
      )}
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
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Log Live Incident (U06 Feed)</Text>
        <TextInput value={incidentSummary} onChangeText={setIncidentSummary} placeholder="Describe safety/ops incident..." placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: '#996100' }]} onPress={logIncident}>
          <Text style={styles.ctaText}>Log Incident</Text>
        </Pressable>
      </View>
      {Boolean(msg) && <Text style={{ color: c.accent, fontSize: 12.5, fontWeight: '600' }}>{msg}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 20, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  muted: { fontSize: 12.5 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 13 },
  toggle: { borderWidth: 1, borderRadius: 8, padding: 10 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700' },
});
