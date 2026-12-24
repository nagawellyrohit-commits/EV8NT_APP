import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  MapPin,
  Plus,
  QrCode,
  ShieldAlert,
  Sparkles,
  Truck,
  Users,
  MessageSquare,
} from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import { buildTimestampedTaskMedia } from '../services/device-services';
import {
  ActionButton,
  EmptyState,
  FeedbackBanner,
  FormField,
  MetricTile,
  ScreenHeader,
  SectionHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

export type WorkspaceShortcutTarget =
  | 'events'
  | 'tasks'
  | 'scan'
  | 'venue'
  | 'ops'
  | 'directory'
  | 'governance'
  | 'campaigns'
  | 'companion'
  | 'microsite'
  | 'theme'
  | 'admin';

export function WorkspaceOpsScreen(props: {
  theme: ResolvedTheme;
  section: 'overview' | 'events' | 'tasks';
  userId?: string;
  onNavigate?: (target: WorkspaceShortcutTarget) => void;
  onOpenAskEv8nt?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [events, setEvents] = useState<
    Array<{ id: string; name: string; eventType: string; city: string | null; tasks: Array<{ id: string; title: string; progressSteps: number; status: string }> }>
  >([]);
  const [workspaceName, setWorkspaceName] = useState('Storytellers Studio');
  const [ownerId, setOwnerId] = useState<string | null>(props.userId ?? null);
  const [wsId, setWsId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const [phaseFilter, setPhaseFilter] = useState<'all' | 'pre' | 'during' | 'post'>('all');
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('Production');
  const [taskPhase, setTaskPhase] = useState<'pre' | 'during' | 'post'>('pre');

  const [newEventOpen, setNewEventOpen] = useState(false);
  const [evName, setEvName] = useState('');
  const [evCity, setEvCity] = useState('Mumbai');
  const [evVenue, setEvVenue] = useState('Grand Meridian Ballroom');
  const [evPax, setEvPax] = useState('300');

  const [newWsOpen, setNewWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');

  const reload = async () => {
    try {
      if (props.userId) {
        const list = (await api.listWorkspaces(props.userId)) as Array<{
          id: string;
          name: string;
          ownerUserId: string;
          events?: Array<{
            id: string;
            name: string;
            eventType: string;
            city: string | null;
            tasks: Array<{ id: string; title: string; progressSteps: number; status: string }>;
          }>;
        }>;
        setOwnerId(props.userId);
        if (list.length > 0) {
          setWsId(list[0]!.id);
          setWorkspaceName(list[0]!.name);
          setEvents(list[0]!.events ?? []);
          return;
        }
        setWsId(null);
        setWorkspaceName('My Workspace');
        setEvents([]);
        return;
      }
      const ctx = await api.getDevPreviewContext();
      setOwnerId(ctx.ownerUserId);
      setWsId(ctx.workspaceId);
      if (ctx.workspaceName) setWorkspaceName(ctx.workspaceName);
      setEvents(ctx.events);
    } catch {
      setTone('warning');
      setFeedback('Unable to reach the server right now. Check your API target in the Profile menu.');
    }
  };

  useEffect(() => {
    reload().catch(() => {});
  }, [props.userId]);

  const totalTasks = events.reduce((sum, e) => sum + e.tasks.length, 0);
  const approvedTasks = events.reduce((sum, e) => sum + e.tasks.filter((t) => t.status === 'approved').length, 0);

  const handleCreateWorkspace = async () => {
    if (!newWsName.trim() || !ownerId) return;
    try {
      await api.createWorkspace({ ownerUserId: ownerId, name: newWsName.trim() });
      setNewWsName('');
      setNewWsOpen(false);
      setTone('success');
      setFeedback('Workspace created.');
      await reload();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not create workspace: ${String(e)}`);
    }
  };

  const handleCreateEvent = async () => {
    if (!wsId || !evName.trim()) return;
    try {
      await api.createEvent({
        creatorWorkspaceId: wsId,
        name: evName.trim(),
        eventType: 'Corporate',
        startsAt: '2026-12-28T09:00:00Z',
        endsAt: '2026-12-28T23:00:00Z',
        city: evCity.trim() || 'Mumbai',
        venueName: evVenue.trim() || undefined,
        approxPax: Number(evPax) || 200,
        depositBalancePaise: 500000,
      });
      setEvName('');
      setNewEventOpen(false);
      setTone('success');
      setFeedback('Event created with event wallet initialized.');
      await reload();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not create event: ${String(e)}`);
    }
  };

  const handleAddTask = async () => {
    if (!wsId || !ownerId || !events[0] || !taskTitle.trim()) return;
    try {
      await api.createTask({
        workspaceId: wsId,
        eventId: events[0].id,
        phase: taskPhase,
        category: taskCategory.trim() || 'Production',
        title: taskTitle.trim(),
        assignerUserId: ownerId,
        primaryAssigneeUserId: ownerId,
        dueAt: '2026-12-28T18:00:00Z',
      });
      setTaskTitle('');
      setNewTaskOpen(false);
      setTone('success');
      setFeedback('Task created and assigned.');
      await reload();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not create task: ${String(e)}`);
    }
  };

  const handleUpdateProgress = async (taskId: string, nextSteps: number, withPhoto: boolean) => {
    if (!ownerId) return;
    try {
      let mediaEvidence: { mediaAssetId: string; description?: string; realCapturedAt: string } | undefined;
      if (withPhoto) {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        let uri = 'file:///local/evidence-stage.jpg';
        if (perm.granted) {
          const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
          if (!picked.canceled && picked.assets[0]?.uri) uri = picked.assets[0].uri;
        }
        const captured = buildTimestampedTaskMedia(uri, 'Timestamped task completion evidence');
        mediaEvidence = {
          mediaAssetId: captured.localUri,
          description: captured.description,
          realCapturedAt: captured.realCapturedAtIso,
        };
      }
      await api.updateTaskProgress(taskId, {
        actorUserId: ownerId,
        progressSteps: Math.min(10, Math.max(0, nextSteps)),
        mediaEvidence,
      });
      setTone('success');
      setFeedback(withPhoto ? 'Progress submitted with timestamped photo evidence.' : `Progress updated to ${nextSteps}/10.`);
      await reload();
    } catch (e) {
      setTone('error');
      setFeedback(`Could not update task: ${String(e)}`);
    }
  };

  const handleDecision = async (taskId: string, decision: 'approve' | 'return') => {
    if (!ownerId) return;
    try {
      await api.decideTask(
        taskId,
        ownerId,
        decision,
        decision === 'return' ? 'Please attach updated site photo.' : undefined,
      );
      setTone(decision === 'approve' ? 'success' : 'warning');
      setFeedback(decision === 'approve' ? 'Task approved by assigner.' : 'Task returned for revision.');
      await reload();
    } catch (e) {
      setTone('error');
      setFeedback(`Action failed: ${String(e)}`);
    }
  };

  const SHORTCUTS: Array<{ id: WorkspaceShortcutTarget; label: string; tint: string; Icon: typeof CalendarDays }> = [
    { id: 'events', label: 'Events', tint: '#F0E3E8', Icon: CalendarDays },
    { id: 'tasks', label: 'Tasks', tint: '#E8EFF7', Icon: ClipboardCheck },
    { id: 'scan', label: 'QR Scanner', tint: '#EBF1ED', Icon: QrCode },
    { id: 'venue', label: 'Venue & Travel', tint: '#ECE8F7', Icon: LayoutGrid },
    { id: 'ops', label: 'Operations', tint: '#F5EDE4', Icon: Truck },
    { id: 'directory', label: 'Directory', tint: '#EBF1ED', Icon: Users },
    { id: 'campaigns', label: 'Campaigns', tint: '#F0E3E8', Icon: MessageSquare },
    { id: 'governance', label: 'Governance', tint: '#FDF3E1', Icon: ShieldAlert },
    { id: 'theme', label: 'Reports', tint: '#E8EFF7', Icon: BarChart3 },
    { id: 'companion', label: 'Guest Pass', tint: '#F0E3E8', Icon: Sparkles },
    { id: 'microsite', label: 'My Microsite', tint: '#EBF1ED', Icon: BriefcaseBusiness },
    { id: 'admin', label: 'Admin', tint: '#ECE8F7', Icon: ShieldAlert },
  ];

  const screenTitle =
    props.section === 'overview' ? workspaceName : props.section === 'events' ? 'Events' : 'Tasks & Approvals';
  const screenSubtitle =
    props.section === 'overview'
      ? 'Business Workspace · Teams, events, guest ops, and intelligence.'
      : props.section === 'events'
        ? 'Manage event schedules, cities, venues, and guest wallets.'
        : 'Track 0–10 progress steps, photo evidence, and assigner sign-offs.';

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title={screenTitle}
        subtitle={screenSubtitle}
        onAskEv8nt={props.onOpenAskEv8nt}
      />

      <ScrollView contentContainerStyle={styles.pad}>
        <FeedbackBanner theme={props.theme} message={feedback} tone={tone} />

        {props.section === 'overview' && (
          <>
            <View style={styles.metricRow}>
              <MetricTile theme={props.theme} label="Active Events" value={events.length} icon={<CalendarDays size={16} color={c.accent} />} />
              <MetricTile theme={props.theme} label="Total Tasks" value={totalTasks} icon={<ClipboardCheck size={16} color={c.information} />} />
              <MetricTile theme={props.theme} label="Approved" value={approvedTasks} icon={<CheckCircle2 size={16} color={c.success} />} accent={c.success} />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton
                theme={props.theme}
                label="New Event"
                icon={<Plus size={16} color="#FFFFFF" />}
                onPress={() => setNewEventOpen(true)}
                style={{ flex: 1 }}
              />
              <ActionButton
                theme={props.theme}
                label="New Workspace"
                variant="secondary"
                onPress={() => setNewWsOpen(true)}
                style={{ flex: 1 }}
              />
            </View>

            <SectionHeader theme={props.theme} title="Workspace Modules" />
            <View style={styles.gridWrap}>
              {SHORTCUTS.map((sc) => {
                const IconComp = sc.Icon;
                return (
                  <Pressable
                    key={sc.id}
                    onPress={() => props.onNavigate?.(sc.id)}
                    style={[
                      styles.shortcutTile,
                      {
                        borderColor: c.divider,
                        backgroundColor: props.theme.mode === 'dark' ? '#282026' : '#FFFFFF',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.shortcutIcon,
                        { backgroundColor: props.theme.mode === 'dark' ? '#362A33' : sc.tint },
                      ]}
                    >
                      <IconComp size={20} strokeWidth={1.85} color={c.accent} />
                    </View>
                    <Text numberOfLines={1} style={[styles.shortcutLabel, { color: c.text }]}>
                      {sc.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {props.section === 'events' && (
          <ActionButton
            theme={props.theme}
            label="Create New Event"
            icon={<Plus size={16} color="#FFFFFF" />}
            onPress={() => setNewEventOpen(true)}
          />
        )}

        {props.section === 'tasks' && (
          <>
            <SegmentedTabs
              theme={props.theme}
              tabs={[
                { id: 'all', label: 'All Phases' },
                { id: 'pre', label: 'Pre-Event' },
                { id: 'during', label: 'Live Day' },
                { id: 'post', label: 'Post-Event' },
              ]}
              activeId={phaseFilter}
              onChange={setPhaseFilter}
              scrollable
            />
            <ActionButton
              theme={props.theme}
              label="Add Operational Task"
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={() => setNewTaskOpen(true)}
            />
          </>
        )}

        <SectionHeader theme={props.theme} title={props.section === 'tasks' ? 'Active Task Board' : 'Active Events'} />
        {events.length === 0 ? (
          <EmptyState
            theme={props.theme}
            icon={<CalendarDays size={20} color={c.accent} />}
            title="No Events Yet"
            message="Create your first event to start managing teams, tasks, guests, and seating."
            actionLabel="Create Event"
            onAction={() => setNewEventOpen(true)}
          />
        ) : (
          events.map((ev) => (
            <SurfaceCard key={ev.id} theme={props.theme}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.cardTitle, { color: c.text }]}>{ev.name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <MapPin size={12.5} color={c.muted} />
                    <Text style={{ fontSize: 12, color: c.muted }}>
                      {ev.city ?? 'Mumbai'} · {ev.eventType}
                    </Text>
                  </View>
                </View>
                <StatusBadge theme={props.theme} label={`${ev.tasks.length} Tasks`} tone="accent" />
              </View>

              {ev.tasks.map((t) => {
                const pct = Math.min(100, Math.round((t.progressSteps / 10) * 100));
                const approved = t.status === 'approved';
                return (
                  <View key={t.id} style={[styles.taskRow, { borderTopColor: c.divider }]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.taskTitle, { color: c.text, flex: 1 }]}>{t.title}</Text>
                      <StatusBadge
                        theme={props.theme}
                        label={approved ? 'Approved' : t.status}
                        tone={approved ? 'success' : t.progressSteps >= 10 ? 'warning' : 'neutral'}
                      />
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: c.divider }]}>
                      <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: approved ? c.success : c.accent }]} />
                    </View>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 11.5, color: c.muted }}>{t.progressSteps}/10 Completed</Text>
                      {!approved && (
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <Pressable
                            onPress={() => handleUpdateProgress(t.id, Math.min(10, t.progressSteps + 2), false)}
                            style={[styles.miniBtn, { borderColor: c.divider }]}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '700', color: c.text }}>+2</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => handleUpdateProgress(t.id, 10, true)}
                            style={[styles.miniBtn, { backgroundColor: c.accent, borderColor: c.accent, flexDirection: 'row', gap: 4 }]}
                          >
                            <Camera size={12} color="#FFFFFF" />
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>10/10</Text>
                          </Pressable>
                          {t.progressSteps >= 10 && (
                            <>
                              <Pressable
                                onPress={() => handleDecision(t.id, 'approve')}
                                style={[styles.miniBtn, { backgroundColor: c.success, borderColor: c.success }]}
                              >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>Approve</Text>
                              </Pressable>
                              <Pressable
                                onPress={() => handleDecision(t.id, 'return')}
                                style={[styles.miniBtn, { borderColor: c.warning }]}
                              >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: c.warning }}>Return</Text>
                              </Pressable>
                            </>
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </SurfaceCard>
          ))
        )}
      </ScrollView>

      {/* New Event Modal */}
      <SheetModal theme={props.theme} visible={newEventOpen} title="Create Event" onClose={() => setNewEventOpen(false)}>
        <FormField theme={props.theme} label="Event Name" value={evName} onChangeText={setEvName} placeholder="e.g. Annual Leadership Gala" />
        <FormField theme={props.theme} label="City" value={evCity} onChangeText={setEvCity} placeholder="Mumbai" />
        <FormField theme={props.theme} label="Venue Name" value={evVenue} onChangeText={setEvVenue} placeholder="Grand Meridian Ballroom" />
        <FormField theme={props.theme} label="Expected Guests" value={evPax} onChangeText={setEvPax} keyboardType="number-pad" />
        <ActionButton theme={props.theme} label="Create Event" onPress={handleCreateEvent} />
      </SheetModal>

      {/* New Task Modal */}
      <SheetModal theme={props.theme} visible={newTaskOpen} title="Add Operational Task" onClose={() => setNewTaskOpen(false)}>
        <FormField theme={props.theme} label="Task Title" value={taskTitle} onChangeText={setTaskTitle} placeholder="e.g. Verify Main Stage Rigging" />
        <FormField theme={props.theme} label="Category" value={taskCategory} onChangeText={setTaskCategory} placeholder="Production" />
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'pre', label: 'Pre-Event' },
            { id: 'during', label: 'Live Day' },
            { id: 'post', label: 'Post-Event' },
          ]}
          activeId={taskPhase}
          onChange={setTaskPhase}
        />
        <ActionButton theme={props.theme} label="Save Task" onPress={handleAddTask} />
      </SheetModal>

      {/* New Workspace Modal */}
      <SheetModal theme={props.theme} visible={newWsOpen} title="Create Workspace" onClose={() => setNewWsOpen(false)}>
        <FormField theme={props.theme} label="Workspace Name" value={newWsName} onChangeText={setNewWsName} placeholder="e.g. Meridian Events Studio" />
        <ActionButton theme={props.theme} label="Create Workspace" onPress={handleCreateWorkspace} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  metricRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  shortcutTile: {
    width: '31.5%',
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 7,
  },
  shortcutIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  shortcutLabel: { fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  taskRow: { borderTopWidth: 1, paddingTop: 10, gap: 7 },
  taskTitle: { fontSize: 13.5, fontWeight: '600' },
  barTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  miniBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
