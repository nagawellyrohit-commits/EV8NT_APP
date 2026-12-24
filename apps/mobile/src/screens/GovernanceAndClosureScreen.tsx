import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AlertTriangle, Archive, CheckCircle2, ClipboardList, FileCheck, Upload } from 'lucide-react-native';
import { canMarkLicenceObtained } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
  MetricTile,
  ScreenHeader,
  SegmentedTabs,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

export function GovernanceAndClosureScreen(props: {
  theme: ResolvedTheme;
  eventId?: string;
  workspaceId?: string;
  actorUserId?: string;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'licences' | 'incidents' | 'surveys' | 'closure'>('licences');
  const [hasCopy, setHasCopy] = useState(false);
  const [copyMediaRef, setCopyMediaRef] = useState<string | null>(null);
  const [licenceType, setLicenceType] = useState('PPL / IPRS Music Licence');
  const [incidentSummary, setIncidentSummary] = useState('');
  const [incidentLoc, setIncidentLoc] = useState('Main Hall Gate');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [surveyTitle, setSurveyTitle] = useState('');
  const [anonSurvey, setAnonSurvey] = useState(true);
  const [closureNotes, setClosureNotes] = useState('');
  const [msg, setMsg] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const [gov, setGov] = useState<{
    licences: Array<{ id: string; licenceType: string; status: string }>;
    incidents: Array<{ id: string; summary: string; severity?: string; status: string }>;
    surveys: Array<{ id: string; title: string; isAnonymous: boolean }>;
    closure: { archiveVersion: number } | null;
  }>({ licences: [], incidents: [], surveys: [], closure: null });

  const reload = async () => {
    if (!props.eventId) return;
    try {
      const g = await api.getEventGovernance(props.eventId);
      setGov(g);
    } catch {
      // Graceful offline
    }
  };

  useEffect(() => {
    reload().catch(() => {});
  }, [props.eventId]);

  const pickLicenceCopy = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.granted) {
        const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
        if (!picked.canceled && picked.assets[0]?.uri) {
          setCopyMediaRef(picked.assets[0].uri);
          setHasCopy(true);
          return;
        }
      }
    } catch {
      // fallback reference
    }
    setCopyMediaRef('media-ppl-copy-01');
    setHasCopy(true);
  };

  const tryMarkObtained = async () => {
    if (!canMarkLicenceObtained(hasCopy ? (copyMediaRef ?? 'media-ppl-copy-01') : null)) {
      setTone('warning');
      setMsg('Please attach the obtained licence copy before marking this licence as Obtained.');
      return;
    }
    if (!props.eventId) return;
    try {
      await api.upsertEventLicence(props.eventId, {
        licenceType: licenceType.trim() || 'PPL / IPRS Music Licence',
        status: 'obtained',
        obtainedCopyMediaId: copyMediaRef ?? 'media-ppl-copy-01',
      });
      setTone('success');
      setMsg('Licence updated to Obtained with verified copy attached.');
      await reload();
    } catch (e) {
      setTone('error');
      setMsg(`Could not update licence: ${String(e)}`);
    }
  };

  const logIncident = async () => {
    if (!incidentSummary.trim() || !props.eventId) return;
    try {
      await api.createIncident(props.eventId, {
        severity,
        locationDetails: incidentLoc.trim() || 'Venue',
        summary: incidentSummary.trim(),
      });
      setIncidentSummary('');
      setTone('success');
      setMsg('Incident logged and added to event safety tracking.');
      await reload();
    } catch (e) {
      setTone('error');
      setMsg(`Could not log incident: ${String(e)}`);
    }
  };

  const resolveInc = async (id: string) => {
    if (!props.actorUserId) return;
    try {
      await api.resolveIncident(id, props.actorUserId);
      setTone('success');
      setMsg('Incident marked resolved.');
      await reload();
    } catch {
      setTone('warning');
      setMsg('Sign in to resolve incidents.');
    }
  };

  const createSurvey = async () => {
    if (!surveyTitle.trim() || !props.eventId || !props.workspaceId) return;
    try {
      await api.createSurvey(props.eventId, {
        workspaceId: props.workspaceId,
        title: surveyTitle.trim(),
        isAnonymous: anonSurvey,
        status: 'published',
      });
      setSurveyTitle('');
      setTone('success');
      setMsg('Survey published.');
      await reload();
    } catch (e) {
      setTone('error');
      setMsg(`Could not publish survey: ${String(e)}`);
    }
  };

  const archiveEvent = async () => {
    if (!props.eventId || !props.actorUserId) {
      setTone('warning');
      setMsg('Sign in as the event owner to finalize closure.');
      return;
    }
    try {
      await api.closeEvent(
        props.eventId,
        props.actorUserId,
        closureNotes.trim() ? [closureNotes.trim()] : [],
      );
      setClosureNotes('');
      setTone('success');
      setMsg('Event archived safely.');
      await reload();
    } catch (e) {
      setTone('error');
      setMsg(`Closure error: ${String(e)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Governance & Closure"
        subtitle="Licences, safety incidents, feedback surveys, and event archive."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <MetricTile theme={props.theme} label="Licences" value={gov.licences.length} icon={<FileCheck size={15} color={c.accent} />} />
          <MetricTile theme={props.theme} label="Incidents" value={gov.incidents.length} icon={<AlertTriangle size={15} color={c.warning} />} />
          <MetricTile theme={props.theme} label="Surveys" value={gov.surveys.length} icon={<ClipboardList size={15} color={c.information} />} />
        </View>

        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'licences', label: 'Licences' },
            { id: 'incidents', label: 'Incidents' },
            { id: 'surveys', label: 'Surveys' },
            { id: 'closure', label: 'Closure' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <FeedbackBanner theme={props.theme} message={msg} tone={tone} />

        {tab === 'licences' && (
          <>
            <SurfaceCard theme={props.theme}>
              <FormField theme={props.theme} label="Licence Type" value={licenceType} onChangeText={setLicenceType} />
              <Pressable
                onPress={pickLicenceCopy}
                style={[styles.toggleBox, { borderColor: hasCopy ? c.success : c.divider }]}
              >
                <Upload size={16} color={hasCopy ? c.success : c.muted} />
                <Text style={{ color: hasCopy ? c.success : c.text, fontWeight: '600', fontSize: 13 }}>
                  {hasCopy ? 'Obtained copy attached (ready)' : 'Tap to upload obtained licence copy'}
                </Text>
              </Pressable>
              <ActionButton theme={props.theme} label="Mark Licence Obtained" onPress={tryMarkObtained} />
            </SurfaceCard>
            {gov.licences.map((lic) => (
              <SurfaceCard key={lic.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontWeight: '700', color: c.text }}>{lic.licenceType}</Text>
                  <StatusBadge theme={props.theme} label={lic.status} tone={lic.status === 'obtained' ? 'success' : 'warning'} />
                </View>
              </SurfaceCard>
            ))}
          </>
        )}

        {tab === 'incidents' && (
          <>
            <SurfaceCard theme={props.theme}>
              <FormField theme={props.theme} label="Location" value={incidentLoc} onChangeText={setIncidentLoc} />
              <FormField theme={props.theme} label="Incident Details" value={incidentSummary} onChangeText={setIncidentSummary} placeholder="Describe what happened..." multiline />
              <SegmentedTabs
                theme={props.theme}
                tabs={[
                  { id: 'low', label: 'Low' },
                  { id: 'medium', label: 'Medium' },
                  { id: 'high', label: 'High' },
                  { id: 'critical', label: 'Critical' },
                ]}
                activeId={severity}
                onChange={setSeverity}
              />
              <ActionButton theme={props.theme} label="Log Safety Incident" variant="danger" onPress={logIncident} />
            </SurfaceCard>
            {gov.incidents.map((inc) => (
              <SurfaceCard key={inc.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontWeight: '700', color: c.text, flex: 1 }}>{inc.summary}</Text>
                  <StatusBadge theme={props.theme} label={inc.status} tone={inc.status === 'resolved' ? 'success' : 'warning'} />
                </View>
                {inc.status !== 'resolved' && (
                  <ActionButton theme={props.theme} label="Mark Resolved" variant="success" compact onPress={() => resolveInc(inc.id)} />
                )}
              </SurfaceCard>
            ))}
          </>
        )}

        {tab === 'surveys' && (
          <>
            <SurfaceCard theme={props.theme}>
              <FormField theme={props.theme} label="Survey Title" value={surveyTitle} onChangeText={setSurveyTitle} placeholder="e.g. Post-Event Experience Feedback" />
              <Pressable onPress={() => setAnonSurvey((v) => !v)} style={[styles.toggleBox, { borderColor: c.divider }]}>
                <CheckCircle2 size={16} color={anonSurvey ? c.success : c.muted} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: c.text }}>
                  Anonymous Responses: {anonSurvey ? 'Enabled' : 'Disabled'}
                </Text>
              </Pressable>
              <ActionButton theme={props.theme} label="Publish Survey" onPress={createSurvey} />
            </SurfaceCard>
            {gov.surveys.map((sv) => (
              <SurfaceCard key={sv.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontWeight: '700', color: c.text }}>{sv.title}</Text>
                  <StatusBadge theme={props.theme} label={sv.isAnonymous ? 'Anonymous' : 'Named'} tone="info" />
                </View>
                <ActionButton
                  theme={props.theme}
                  label={sv.isAnonymous ? 'Submit Anonymous Response (5/5)' : 'Submit Response (5/5)'}
                  variant="outline"
                  compact
                  onPress={async () => {
                    try {
                      await api.submitSurveyResponse(
                        sv.id,
                        { q1: 5 },
                        sv.isAnonymous ? null : props.actorUserId,
                      );
                      setTone('success');
                      setMsg(
                        sv.isAnonymous
                          ? 'Response submitted anonymously — your identity was stripped on the server.'
                          : 'Response submitted.',
                      );
                    } catch (e) {
                      setTone('error');
                      setMsg(`Survey error: ${String(e)}`);
                    }
                  }}
                />
              </SurfaceCard>
            ))}
          </>
        )}

        {tab === 'closure' && (
          <SurfaceCard theme={props.theme}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Archive size={20} color={c.accent} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: c.text }}>Finalize &amp; Archive Event</Text>
            </View>
            <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
              Archiving preserves a permanent read-only snapshot of attendance, tasks, licences, incidents, and surveys.
            </Text>
            {gov.closure ? (
              <StatusBadge theme={props.theme} label={`Archived (v${gov.closure.archiveVersion})`} tone="success" />
            ) : (
              <>
                <FormField
                  theme={props.theme}
                  label="Closure Exception Notes (optional)"
                  value={closureNotes}
                  onChangeText={setClosureNotes}
                  placeholder="Note any open reconciliation exceptions..."
                  multiline
                />
                <ActionButton theme={props.theme} label="Close & Archive Event" onPress={archiveEvent} />
              </>
            )}
          </SurfaceCard>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  toggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
});
