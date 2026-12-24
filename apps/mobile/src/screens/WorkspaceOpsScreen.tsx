import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import { buildTimestampedTaskMedia } from '../services/device-services';

export function WorkspaceOpsScreen(props: {
  theme: ResolvedTheme;
  section: 'overview' | 'events' | 'tasks';
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [events, setEvents] = useState<Array<{ id: string; name: string; tasks: Array<{ id: string; title: string; progressSteps: number; status: string }> }>>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [wsId, setWsId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [msg, setMsg] = useState('');

  const reload = async () => {
    try {
      const ctx = await api.getDevPreviewContext();
      setOwnerId(ctx.ownerUserId);
      setWsId(ctx.workspaceId);
      setEvents(ctx.events);
    } catch {
      setMsg('Local API offline. Start EV8NT API on port 4000 for live workspace sync.');
    }
  };

  useEffect(() => {
    reload().catch(() => {});
  }, []);

  const addTask = async () => {
    if (!wsId || !ownerId || !events[0] || !taskTitle.trim()) return;
    try {
      await api.createTask({
        workspaceId: wsId,
        eventId: events[0].id,
        phase: 'pre',
        category: 'Production',
        title: taskTitle.trim(),
        assignerUserId: ownerId,
        primaryAssigneeUserId: ownerId,
        dueAt: '2026-12-28T18:00:00Z',
      });
      setTaskTitle('');
      setMsg('Task saved to PostgreSQL 16!');
      await reload();
    } catch (e) {
      setMsg(`Error: ${String(e)}`);
    }
  };

  const submitWithPhoto = async (taskId: string) => {
    if (!ownerId) return;
    const captured = buildTimestampedTaskMedia('file:///local/evidence-stage.jpg', 'Stage load check photo');
    try {
      await api.updateTaskProgress(taskId, {
        actorUserId: ownerId,
        progressSteps: 10,
        mediaEvidence: {
          mediaAssetId: captured.localUri,
          description: captured.description,
          realCapturedAt: captured.realCapturedAtIso,
        },
      });
      setMsg('Submitted 10/10 with timestamped evidence (TSK-02)!');
      await reload();
    } catch (e) {
      setMsg(`Error: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>
        {props.section === 'overview' ? 'Workspace Overview' : props.section === 'events' ? 'Events & Mobility' : 'Tasks & Media Evidence'}
      </Text>

      {Boolean(msg) && <Text style={[styles.msg, { color: c.accent }]}>{msg}</Text>}

      {props.section === 'tasks' && (
        <View style={[styles.card, { borderColor: c.divider }]}>
          <TextInput
            value={taskTitle}
            onChangeText={setTaskTitle}
            placeholder="New operational task title"
            placeholderTextColor={c.muted}
            style={[styles.input, { borderColor: c.divider, color: c.text }]}
          />
          <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={addTask}>
            <Text style={styles.ctaText}>Create Live Task</Text>
          </Pressable>
        </View>
      )}

      {events.map((ev) => (
        <View key={ev.id} style={[styles.card, { borderColor: c.divider }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>{ev.name}</Text>
          {ev.tasks.map((t) => (
            <View key={t.id} style={[styles.taskRow, { borderTopColor: c.divider }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.taskTitle, { color: c.text }]}>{t.title}</Text>
                <Text style={[styles.muted, { color: c.muted }]}>{t.progressSteps}/10 · {t.status}</Text>
              </View>
              {t.status !== 'approved' && (
                <Pressable style={styles.smallBtn} onPress={() => submitWithPhoto(t.id)}>
                  <Text style={styles.smallBtnText}>10/10 + Photo</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 40 },
  h1: { fontSize: 22, fontWeight: '700' },
  msg: { fontSize: 12.5, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700' },
  taskRow: { borderTopWidth: 1, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  taskTitle: { fontSize: 13.5, fontWeight: '600' },
  muted: { fontSize: 12 },
  smallBtn: { backgroundColor: '#237A57', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  smallBtnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
});
