import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Lock, ShieldCheck, Ticket, UserCheck } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  EmptyState,
  FeedbackBanner,
  FormField,
  MetricTile,
  ScreenHeader,
  SegmentedTabs,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

/**
 * Selective Mobile Provider Administration Console (Domain 06)
 * Preserves privacy invariant: provider authority never silently opens private business ops.
 */
export function ProviderAdminScreen(props: {
  theme: ResolvedTheme;
  actorUserId?: string;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'overview' | 'tickets' | 'access' | 'config'>('overview');
  const [notice, setNotice] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const [tickets, setTickets] = useState<Array<{ id: string; category: string; summary: string; status: string }>>([]);
  const [verifications, setVerifications] = useState<Array<{ id: string; status: string }>>([]);
  const [moderationQueue, setModerationQueue] = useState<Array<{ id: string; s3Key?: string; moderationStatus?: string }>>([]);
  const [taxonomy, setTaxonomy] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; domain: string }>>([]);
  const [configs, setConfigs] = useState<Array<{ configKey: string; numericValue?: number | string | null; textValue?: string | null }>>([]);
  const [cfgKey, setCfgKey] = useState('guest_checkin_gst_rate_pct');
  const [cfgNum, setCfgNum] = useState('18');

  const [ticketRef, setTicketRef] = useState('');
  const [wsRef, setWsRef] = useState('');
  const [reason, setReason] = useState('');

  const reload = async () => {
    try {
      const snap = await api.getProviderOverview();
      setTickets(snap.supportTickets ?? []);
      setVerifications(snap.verifications ?? []);
      setModerationQueue(snap.moderationQueue ?? []);
      setTaxonomy(snap.taxonomy ?? []);
      setAuditLogs(snap.auditLogs ?? []);
      setConfigs(snap.commercialConfigs ?? []);
    } catch {
      setTone('warning');
      setNotice('Connect to the live server in Profile to load governance records.');
    }
  };

  useEffect(() => {
    reload().catch(() => {});
  }, []);

  const resolveTicket = async (id: string) => {
    if (!props.actorUserId) {
      setTone('warning');
      setNotice('Sign in as Provider Admin to resolve tickets.');
      return;
    }
    try {
      await api.resolveSupportTicket(id, props.actorUserId, 'resolved');
      setTone('success');
      setNotice('Support ticket marked resolved.');
      await reload();
    } catch (e) {
      setTone('error');
      setNotice(`Could not resolve ticket: ${String(e)}`);
    }
  };

  const requestAccess = async () => {
    if (!ticketRef.trim() || !wsRef.trim() || !reason.trim() || !props.actorUserId) {
      setTone('warning');
      setNotice('Enter ticket ID, workspace ID, and written justification.');
      return;
    }
    try {
      await api.grantExceptionalAccess({
        actorUserId: props.actorUserId,
        supportTicketId: ticketRef.trim(),
        targetWorkspaceId: wsRef.trim(),
        reason: reason.trim(),
        durationMinutes: 30,
      });
      setTicketRef('');
      setWsRef('');
      setReason('');
      setTone('success');
      setNotice('Time-limited exceptional access logged with full audit trail.');
    } catch (e) {
      setTone('error');
      setNotice(`Access request rejected: ${String(e)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Provider Administration"
        subtitle="Platform governance, support, verifications, and auditable access."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'tickets', label: 'Support' },
            { id: 'access', label: 'Access' },
            { id: 'config', label: 'Pricing' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <FeedbackBanner theme={props.theme} message={notice} tone={tone} />

        {tab === 'overview' && (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <MetricTile theme={props.theme} label="Support Tickets" value={tickets.length} icon={<Ticket size={15} color={c.accent} />} />
              <MetricTile theme={props.theme} label="Verifications" value={verifications.length} icon={<UserCheck size={15} color={c.information} />} />
            </View>
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <ShieldCheck size={19} color={c.success} />
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Privacy Boundary Active</Text>
              </View>
              <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
                Provider staff never receive automatic access to private business operations or chats. Exceptional access always requires an open support ticket, reason, and time limit.
              </Text>
            </SurfaceCard>
            {verifications.length > 0 && (
              <SurfaceCard theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>KYC Verification Queue</Text>
                {verifications.map((v) => (
                  <View key={v.id} style={{ gap: 6 }}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 12.5, color: c.text }}>Case {v.id.slice(0, 8)}…</Text>
                      <StatusBadge theme={props.theme} label={v.status} tone="warning" />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {(['verified', 'correction_requested', 'rejected'] as const).map((dec) => (
                        <ActionButton
                          key={dec}
                          theme={props.theme}
                          label={dec === 'correction_requested' ? 'Revise' : dec[0]!.toUpperCase() + dec.slice(1)}
                          variant={dec === 'verified' ? 'success' : dec === 'rejected' ? 'danger' : 'outline'}
                          compact
                          onPress={async () => {
                            if (!props.actorUserId) return;
                            await api.resolveVerificationCase(v.id, props.actorUserId, dec, `Reviewed via mobile admin`);
                            await reload();
                          }}
                          style={{ flex: 1 }}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </SurfaceCard>
            )}
            {moderationQueue.length > 0 && (
              <SurfaceCard theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Media Moderation Queue</Text>
                {moderationQueue.map((m) => (
                  <View key={m.id} style={{ gap: 6 }}>
                    <Text style={{ fontSize: 12.5, color: c.text }}>{m.s3Key ?? m.id}</Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {(['cleared', 'quarantined', 'rejected'] as const).map((dec) => (
                        <ActionButton
                          key={dec}
                          theme={props.theme}
                          label={dec[0]!.toUpperCase() + dec.slice(1)}
                          variant={dec === 'cleared' ? 'success' : dec === 'rejected' ? 'danger' : 'outline'}
                          compact
                          onPress={async () => {
                            if (!props.actorUserId) return;
                            await api.decideMediaModeration(m.id, props.actorUserId, dec);
                            await reload();
                          }}
                          style={{ flex: 1 }}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </SurfaceCard>
            )}
            {auditLogs.length > 0 && (
              <SurfaceCard theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Recent Audit Trail ({auditLogs.length})</Text>
                {auditLogs.slice(0, 6).map((a) => (
                  <View key={a.id} style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: c.text, flex: 1 }}>{a.action}</Text>
                    <StatusBadge theme={props.theme} label={a.domain} tone="neutral" />
                  </View>
                ))}
              </SurfaceCard>
            )}
          </>
        )}

        {tab === 'tickets' &&
          (tickets.length === 0 ? (
            <EmptyState
              theme={props.theme}
              icon={<Ticket size={20} color={c.accent} />}
              title="No Open Tickets"
              message="All reported support issues and appeals are currently cleared."
            />
          ) : (
            tickets.map((t) => (
              <SurfaceCard key={t.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontWeight: '700', color: c.text, flex: 1 }}>{t.summary}</Text>
                  <StatusBadge theme={props.theme} label={t.status} tone={t.status === 'resolved' ? 'success' : 'warning'} />
                </View>
                <Text style={{ fontSize: 12, color: c.muted }}>{t.category}</Text>
                {t.status !== 'resolved' && (
                  <ActionButton theme={props.theme} label="Resolve Ticket" variant="success" compact onPress={() => resolveTicket(t.id)} />
                )}
              </SurfaceCard>
            ))
          ))}

        {tab === 'access' && (
          <SurfaceCard theme={props.theme}>
            <View style={styles.rowGap}>
              <Lock size={18} color={c.warning} />
              <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>Auditable Exceptional Access</Text>
            </View>
            <FormField theme={props.theme} label="Support Ticket ID" value={ticketRef} onChangeText={setTicketRef} placeholder="Ticket UUID" />
            <FormField theme={props.theme} label="Target Workspace ID" value={wsRef} onChangeText={setWsRef} placeholder="Workspace UUID" />
            <FormField theme={props.theme} label="Written Justification" value={reason} onChangeText={setReason} placeholder="Explain why temporary access is required..." multiline />
            <ActionButton theme={props.theme} label="Request 30-Min Audited Access" onPress={requestAccess} />
          </SurfaceCard>
        )}

        {tab === 'config' && (
          <>
            <SurfaceCard theme={props.theme}>
              <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>Commercial Configuration</Text>
              {configs.length === 0 ? (
                <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
                  Default approved schedule active: Primary Subscription ₹3,600/yr + GST · Paid Association ₹150/mo + GST · First 50 distinct guest check-ins per event free (tax rate configurable).
                </Text>
              ) : (
                configs.map((cfg) => (
                  <View key={cfg.configKey} style={styles.rowBetween}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: c.text }}>{cfg.configKey}</Text>
                    <StatusBadge theme={props.theme} label={String(cfg.numericValue ?? cfg.textValue ?? '—')} tone="accent" />
                  </View>
                ))
              )}
              <FormField theme={props.theme} label="Config Key" value={cfgKey} onChangeText={setCfgKey} />
              <FormField theme={props.theme} label="Numeric Value" value={cfgNum} onChangeText={setCfgNum} keyboardType="number-pad" />
              <ActionButton
                theme={props.theme}
                label="Update Prospective Config"
                onPress={async () => {
                  if (!props.actorUserId) return;
                  try {
                    await api.upsertCommercialConfig({
                      actorUserId: props.actorUserId,
                      configKey: cfgKey.trim(),
                      numericValue: Number(cfgNum),
                    });
                    setTone('success');
                    setNotice('Commercial config updated prospectively.');
                    await reload();
                  } catch (e) {
                    setTone('error');
                    setNotice(`Update rejected: ${String(e)}`);
                  }
                }}
              />
            </SurfaceCard>
            {taxonomy.length > 0 && (
              <SurfaceCard theme={props.theme}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Active Marketplace Categories ({taxonomy.length})</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {taxonomy.map((cat) => (
                    <StatusBadge key={cat.id} theme={props.theme} label={cat.name} tone="info" />
                  ))}
                </View>
              </SurfaceCard>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
