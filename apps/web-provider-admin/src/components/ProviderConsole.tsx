'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EV8NT_PALETTES } from '@ev8nt/design-tokens';
import { CANONICAL_REPORTS, getReportsForRoleFamily } from '@ev8nt/report-specs';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface LiveReportExecution {
  reportId: string;
  truthState: 'actual' | 'provisional' | 'unavailable' | 'not_applicable';
  asOfIso: string;
  metrics: Record<string, unknown>;
}

interface GovernanceSnapshot {
  masterAdmin: { id: string; userId: string; fullName: string } | null;
  commercialConfigs: Array<{ id: string; configKey: string; numericValue: number | null; textValue: string | null; effectiveFrom: string }>;
  verifications: Array<{ id: string; status: string; checkType: string; notes: string | null; establishment: { displayName: string; city: string | null; slug: string } }>;
  taxonomy: Array<{ id: string; slug: string; name: string; iconName: string; pricingBasisLabel: string; sortOrder: number }>;
  supportTickets: Array<{ id: string; category: string; status: string; summary: string; createdAt: string }>;
  moderationQueue: Array<{ id: string; s3Key: string; mimeType: string; moderationStatus: string }>;
  exceptionalGrants: Array<{ id: string; supportTicketId: string; reason: string; expiresAt: string }>;
  auditLogs: Array<{ id: string; domain: string; action: string; entityType: string; createdAt: string }>;
}

interface IntegrationHealthRow {
  id: string;
  name: string;
  category: string;
  configured: boolean;
  enabled: boolean;
  status: string;
  lastSuccessfulConnectionAt: string | null;
  maskedIdentifier: string;
  detail: string;
}

export function ProviderConsole() {
  const theme = EV8NT_PALETTES.control.light;
  const [section, setSection] = useState<
    | 'overview'
    | 'integrations'
    | 'commercial'
    | 'verifications'
    | 'taxonomy'
    | 'moderation_support'
    | 'provider_reports'
    | 'marketplace_reports'
    | 'all_136'
    | 'exceptional_access'
    | 'audit_logs'
  >('overview');
  const [intHealth, setIntHealth] = useState<{ cloudProfile: string; environment: string; items: IntegrationHealthRow[] } | null>(null);
  const [testingIntId, setTestingIntId] = useState<string | null>(null);
  const [liveResults, setLiveResults] = useState<Record<string, LiveReportExecution>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [gov, setGov] = useState<GovernanceSnapshot | null>(null);
  const [actionMsg, setActionMsg] = useState<string>('');

  // Form States
  const [cfgKey, setCfgKey] = useState('guest_checkin_gst_rate_pct');
  const [cfgNum, setCfgNum] = useState('18');
  const [cfgNote, setCfgNote] = useState('Configurable pending CA DEC-03');
  const [taxSlug, setTaxSlug] = useState('');
  const [taxName, setTaxName] = useState('');
  const [taxBasis, setTaxBasis] = useState('Event');
  const [eaTicketId, setEaTicketId] = useState('');
  const [eaWorkspaceId, setEaWorkspaceId] = useState('dev-workspace-001');
  const [eaReason, setEaReason] = useState('');
  const [eaDuration, setEaDuration] = useState('60');

  const pReports = getReportsForRoleFamily('provider_admin');
  const mReports = getReportsForRoleFamily('marketplace_admin');

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/v1/provider/overview`, { cache: 'no-store' });
      if (res.ok) {
        const snap = (await res.json()) as GovernanceSnapshot;
        setGov(snap);
        if (snap.supportTickets[0] && !eaTicketId) setEaTicketId(snap.supportTickets[0].id);
        setApiStatus('connected');
      }
    } catch {
      setApiStatus('offline');
    }
  }, [eaTicketId]);

  const executeLiveReport = useCallback(async (reportId: string) => {
    setLoadingId(reportId);
    try {
      const res = await fetch(`${API_BASE}/v1/reports/${encodeURIComponent(reportId)}/execute`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const payload = (await res.json()) as LiveReportExecution;
      setLiveResults((prev) => ({ ...prev, [reportId]: payload }));
      setApiStatus('connected');
    } catch {
      setApiStatus('offline');
    } finally {
      setLoadingId(null);
    }
  }, []);

  const loadIntegrationsHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/v1/provider/integrations/health`, { cache: 'no-store' });
      if (res.ok) setIntHealth((await res.json()) as { cloudProfile: string; environment: string; items: IntegrationHealthRow[] });
    } catch { /* ignore when offline */ }
  }, []);

  const testIntegration = useCallback(async (id: string) => {
    setTestingIntId(id);
    try {
      const res = await fetch(`${API_BASE}/v1/provider/integrations/${encodeURIComponent(id)}/test`, { method: 'POST' });
      if (res.ok) {
        const out = (await res.json()) as { message: string; status: string };
        setActionMsg(`${id}: [${out.status.toUpperCase()}] ${out.message}`);
        await loadIntegrationsHealth();
      }
    } finally {
      setTestingIntId(null);
    }
  }, [loadIntegrationsHealth]);

  useEffect(() => {
    loadSnapshot().catch(() => {});
    loadIntegrationsHealth().catch(() => {});
    Promise.all(['P01', 'P03', 'P11', 'P23', 'M03'].map((id) => executeLiveReport(id))).catch(() => {});
  }, [executeLiveReport, loadIntegrationsHealth, loadSnapshot]);

  const actorUserId = gov?.masterAdmin?.userId ?? '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: theme.canvas, color: theme.text, fontFamily: 'DM Sans, sans-serif' }}>
      <header style={{ backgroundColor: theme.header, color: '#FFFFFF', padding: '16px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 18 }}>EV8NT · Provider Governance Web Console</strong>
        <span style={{ fontSize: 12.5, color: '#E7A8C1' }}>
          Master Admin: {gov?.masterAdmin?.fullName ?? 'Hiren Jhaveri'} · API:{' '}
          {apiStatus === 'connected' ? 'Live PostgreSQL Connected' : apiStatus === 'checking' ? 'Connecting...' : 'Offline (Zero Fabricated Metrics)'}
        </span>
      </header>
      <div style={{ display: 'flex', flex: 1 }}>
        <aside style={{ width: 260, borderRight: `1px solid ${theme.divider}`, padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {(
            [
              ['overview', 'Governance Overview'],
              ['integrations', `Integration Health (${intHealth?.items.length ?? 15})`],
              ['commercial', 'Commercial Tariffs & GST'],
              ['verifications', `KYC Verifications (${gov?.verifications.length ?? 0})`],
              ['taxonomy', `Category CMS (${gov?.taxonomy.length ?? 0})`],
              ['moderation_support', `Support & Moderation (${(gov?.supportTickets.length ?? 0) + (gov?.moderationQueue.length ?? 0)})`],
              ['exceptional_access', 'Exceptional Access (Audited)'],
              ['audit_logs', `Immutable Audit Trail (${gov?.auditLogs.length ?? 0})`],
              ['provider_reports', `Provider Reports (${pReports.length})`],
              ['marketplace_reports', `Marketplace Admin (${mReports.length})`],
              ['all_136', `All Canonical Reports (${CANONICAL_REPORTS.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSection(id);
                setActionMsg('');
              }}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border: 'none',
                background: section === id ? '#F0E3E8' : 'transparent',
                color: section === id ? theme.accent : theme.text,
                fontWeight: section === id ? 700 : 500,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </aside>
        <main style={{ flex: 1, padding: 28 }}>
          {actionMsg && (
            <div style={{ background: '#F0E3E8', color: theme.text, border: `1px solid ${theme.accent}`, borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
              {actionMsg}
            </div>
          )}

          {section === 'overview' && (
            <>
              <h1 style={{ marginTop: 0, fontSize: 28 }}>Platform Governance Overview</h1>
              <p style={{ color: theme.muted }}>
                Dedicated desktop web console. Zero default access to private business operations or chats; prospective-only commercial configuration.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 20 }}>
                <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 18 }}>
                  <small style={{ color: theme.muted }}>Commercial Tariffs (Protected Terms)</small>
                  <h2 style={{ margin: '6px 0', color: theme.accent }}>PS ₹4,248 · PA ₹177/mo</h2>
                  <small style={{ color: theme.muted }}>Guest Check-In: 50 Free + ₹10 (GST configurable)</small>
                </div>
                <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 18 }}>
                  <small style={{ color: theme.muted }}>Live Verified Revenue (P11)</small>
                  <h2 style={{ margin: '6px 0', color: theme.accent }}>
                    {liveResults.P11 ? `₹${String(liveResults.P11.metrics.grossInr ?? 0)}` : 'Awaiting Live API'}
                  </h2>
                  <small style={{ color: theme.muted }}>
                    State: {liveResults.P11?.truthState ?? 'unavailable'} · {pReports.length + mReports.length} Canonical Reports
                  </small>
                </div>
                <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 18 }}>
                  <small style={{ color: theme.muted }}>Exceptional Access Privacy Shield (P23)</small>
                  <h2 style={{ margin: '6px 0', color: '#237A57' }}>
                    {liveResults.P23 ? `${String(liveResults.P23.metrics.activeUnexpiredGrants ?? 0)} Active Grants` : 'Audited TTL Only'}
                  </h2>
                  <small style={{ color: theme.muted }}>Requires reason + ticket ID + scope + P23/W12 log</small>
                </div>
              </div>
            </>
          )}

          {section === 'commercial' && (
            <section>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>Versioned Commercial Configuration (ADM-03)</h1>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                <input value={cfgKey} onChange={(e) => setCfgKey(e.target.value)} placeholder="Config Key" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, minWidth: 220 }} />
                <input value={cfgNum} onChange={(e) => setCfgNum(e.target.value)} placeholder="Numeric Value" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, width: 120 }} />
                <input value={cfgNote} onChange={(e) => setCfgNote(e.target.value)} placeholder="Notes / Text Value" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, flex: 1, minWidth: 220 }} />
                <button
                  type="button"
                  onClick={async () => {
                    if (!actorUserId) return setActionMsg('Master Admin record not found in PostgreSQL.');
                    const r = await fetch(`${API_BASE}/v1/provider/commercial-config`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({ actorUserId, configKey: cfgKey, numericValue: Number(cfgNum) || undefined, textValue: cfgNote }),
                    });
                    if (r.ok) {
                      setActionMsg(`Saved versioned commercial config "${cfgKey}".`);
                      await loadSnapshot();
                    } else {
                      setActionMsg(`Failed to save config (HTTP ${r.status}).`);
                    }
                  }}
                  style={{ background: theme.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Prospective Version
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(gov?.commercialConfigs ?? []).map((c) => (
                  <div key={c.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 12, fontSize: 13 }}>
                    <strong>{c.configKey}</strong> = {c.numericValue ?? '—'} ({c.textValue ?? ''}) · Effective: {new Date(c.effectiveFrom).toLocaleString('en-IN')}
                  </div>
                ))}
                {(gov?.commercialConfigs.length ?? 0) === 0 && <p style={{ color: theme.muted, fontSize: 13 }}>No custom commercial overrides saved yet — default tariffs active.</p>}
              </div>
            </section>
          )}

          {section === 'verifications' && (
            <section>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>Business KYC &amp; Verification Queue (ADM-02)</h1>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(gov?.verifications ?? []).map((v) => (
                  <div key={v.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <strong>{v.establishment.displayName}</strong> ({v.establishment.city ?? 'India'})
                      <div style={{ fontSize: 12, color: theme.muted }}>Check: {v.checkType} · Status: {v.status}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {(['verified', 'correction_requested', 'rejected'] as const).map((dec) => (
                        <button
                          key={dec}
                          type="button"
                          onClick={async () => {
                            if (!actorUserId) return;
                            const r = await fetch(`${API_BASE}/v1/provider/verifications/${v.id}/resolve`, {
                              method: 'POST',
                              headers: { 'content-type': 'application/json' },
                              body: JSON.stringify({ actorUserId, decision: dec, notes: `Updated via Provider Console to ${dec}` }),
                            });
                            if (r.ok) {
                              setActionMsg(`Establishment "${v.establishment.displayName}" marked ${dec}.`);
                              await loadSnapshot();
                            }
                          }}
                          style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${theme.divider}`, background: dec === 'verified' ? '#237A57' : '#FFF', color: dec === 'verified' ? '#FFF' : theme.text, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                        >
                          {dec}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {(gov?.verifications.length ?? 0) === 0 && <p style={{ color: theme.muted, fontSize: 13 }}>No verification cases in queue.</p>}
              </div>
            </section>
          )}

          {section === 'taxonomy' && (
            <section>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>Dynamic Category &amp; Service Masters CMS (ADM-04)</h1>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                <input value={taxSlug} onChange={(e) => setTaxSlug(e.target.value)} placeholder="Slug (e.g. sfx-pyro)" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}` }} />
                <input value={taxName} onChange={(e) => setTaxName(e.target.value)} placeholder="Category Name" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, flex: 1 }} />
                <input value={taxBasis} onChange={(e) => setTaxBasis(e.target.value)} placeholder="Pricing Basis (Event/Day)" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, width: 170 }} />
                <button
                  type="button"
                  onClick={async () => {
                    if (!actorUserId || !taxSlug.trim() || !taxName.trim()) return;
                    const r = await fetch(`${API_BASE}/v1/provider/taxonomy`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({ actorUserId, slug: taxSlug.trim(), name: taxName.trim(), iconName: 'Sparkles', pricingBasisLabel: taxBasis }),
                    });
                    if (r.ok) {
                      setActionMsg(`Published dynamic category "${taxName}".`);
                      setTaxSlug('');
                      setTaxName('');
                      await loadSnapshot();
                    }
                  }}
                  style={{ background: theme.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Category
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {(gov?.taxonomy ?? []).map((t) => (
                  <div key={t.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 12, fontSize: 13 }}>
                    <strong>{t.name}</strong>
                    <div style={{ fontSize: 11.5, color: theme.muted }}>/{t.slug} · Per {t.pricingBasisLabel}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {section === 'moderation_support' && (
            <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h2 style={{ marginTop: 0, fontSize: 20 }}>Support Tickets (ADM-05)</h2>
                {(gov?.supportTickets ?? []).map((t) => (
                  <div key={t.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 12, marginBottom: 8 }}>
                    <strong>{t.category}</strong> · <small>{t.status}</small>
                    <p style={{ margin: '4px 0 8px', fontSize: 12.5 }}>{t.summary}</p>
                    {t.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!actorUserId) return;
                          await fetch(`${API_BASE}/v1/provider/support-tickets/${t.id}`, {
                            method: 'PATCH',
                            headers: { 'content-type': 'application/json' },
                            body: JSON.stringify({ actorUserId, status: 'resolved' }),
                          });
                          await loadSnapshot();
                        }}
                        style={{ padding: '5px 10px', borderRadius: 6, border: 'none', background: '#237A57', color: '#FFF', fontSize: 11.5, cursor: 'pointer' }}
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
                {(gov?.supportTickets.length ?? 0) === 0 && <p style={{ color: theme.muted, fontSize: 13 }}>No open support tickets.</p>}
              </div>
              <div>
                <h2 style={{ marginTop: 0, fontSize: 20 }}>Media Quarantine Queue</h2>
                {(gov?.moderationQueue ?? []).map((m) => (
                  <div key={m.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 12, marginBottom: 8 }}>
                    <strong>{m.s3Key}</strong> ({m.mimeType}) · <small>{m.moderationStatus}</small>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      {(['cleared', 'rejected'] as const).map((dec) => (
                        <button
                          key={dec}
                          type="button"
                          onClick={async () => {
                            if (!actorUserId) return;
                            await fetch(`${API_BASE}/v1/provider/media/${m.id}/decision`, {
                              method: 'PATCH',
                              headers: { 'content-type': 'application/json' },
                              body: JSON.stringify({ actorUserId, decision: dec }),
                            });
                            await loadSnapshot();
                          }}
                          style={{ padding: '5px 10px', borderRadius: 6, border: `1px solid ${theme.divider}`, background: dec === 'cleared' ? '#237A57' : '#FFF', color: dec === 'cleared' ? '#FFF' : theme.text, fontSize: 11.5, cursor: 'pointer' }}
                        >
                          {dec}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {(gov?.moderationQueue.length ?? 0) === 0 && <p style={{ color: theme.muted, fontSize: 13 }}>Zero quarantined media assets.</p>}
              </div>
            </section>
          )}

          {section === 'exceptional_access' && (
            <section>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>Audited Exceptional Access Gate (ADM-06 / P23)</h1>
              <p style={{ color: theme.muted }}>
                Provider administrators never hold blanket visibility into client events, guest KYC, or private chats. Every exceptional access grant requires a linked support ticket, explicit scope, expiry TTL (≤ 240 min), and immutable P23/W12 audit logging.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                <input value={eaTicketId} onChange={(e) => setEaTicketId(e.target.value)} placeholder="Support Ticket ID" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, minWidth: 220 }} />
                <input value={eaWorkspaceId} onChange={(e) => setEaWorkspaceId(e.target.value)} placeholder="Target Workspace ID" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, minWidth: 200 }} />
                <input value={eaReason} onChange={(e) => setEaReason(e.target.value)} placeholder="Written Justification" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, flex: 1, minWidth: 220 }} />
                <input value={eaDuration} onChange={(e) => setEaDuration(e.target.value)} placeholder="TTL Min" style={{ padding: 10, borderRadius: 8, border: `1px solid ${theme.divider}`, width: 90 }} />
                <button
                  type="button"
                  onClick={async () => {
                    if (!actorUserId || !eaTicketId.trim() || !eaReason.trim()) return setActionMsg('Ticket ID & written reason are mandatory.');
                    const r = await fetch(`${API_BASE}/v1/provider/exceptional-access`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        actorUserId,
                        supportTicketId: eaTicketId.trim(),
                        reason: eaReason.trim(),
                        targetWorkspaceId: eaWorkspaceId.trim(),
                        durationMinutes: Number(eaDuration) || 60,
                      }),
                    });
                    if (r.ok) {
                      setActionMsg('Time-bound audited exceptional access grant recorded in P23.');
                      setEaReason('');
                      await loadSnapshot();
                    } else {
                      setActionMsg(`Grant rejected by server policy (HTTP ${r.status}).`);
                    }
                  }}
                  style={{ background: theme.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Issue Audited Grant
                </button>
              </div>
              {(gov?.exceptionalGrants ?? []).map((g) => (
                <div key={g.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 12, marginBottom: 8, fontSize: 12.5 }}>
                  <strong>Ticket:</strong> {g.supportTicketId} · <strong>Reason:</strong> {g.reason} · <strong>Expires:</strong> {new Date(g.expiresAt).toLocaleString('en-IN')}
                </div>
              ))}
            </section>
          )}

          {section === 'audit_logs' && (
            <section>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>Immutable Platform Audit Trail</h1>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(gov?.auditLogs ?? []).map((a) => (
                  <div key={a.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 8, padding: '10px 12px', fontSize: 12.5, display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>[{a.domain}]</strong> {a.action} ({a.entityType})</span>
                    <small style={{ color: theme.muted }}>{new Date(a.createdAt).toLocaleString('en-IN')}</small>
                  </div>
                ))}
              </div>
            </section>
          )}

          {section === 'integrations' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h1 style={{ margin: 0, fontSize: 22 }}>Integration Health &amp; Secrets Governance</h1>
                <span style={{ fontSize: 12.5, color: theme.muted }}>
                  Profile: <strong>{intHealth?.cloudProfile ?? 'hostinger'}</strong> · Env: <strong>{intHealth?.environment ?? 'dev'}</strong> · Secrets Strictly Masked
                </span>
              </div>
              {actionMsg && <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#F0E3E8', fontSize: 12.5 }}>{actionMsg}</div>}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ backgroundColor: '#FAF8F9', textAlign: 'left' }}>
                    {['Integration', 'Configured', 'Enabled', 'Status', 'Masked ID', 'Last Success', 'Action'].map((h) => (
                      <th key={h} style={{ padding: 10, border: `1px solid ${theme.divider}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(intHealth?.items ?? []).map((it) => (
                    <tr key={it.id}>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}` }}><strong>{it.name}</strong><div style={{ fontSize: 11, color: theme.muted }}>{it.detail}</div></td>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}` }}>{it.configured ? 'Configured' : 'Not Configured'}</td>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}` }}>{it.enabled ? 'Enabled' : 'Disabled'}</td>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}` }}><strong>{it.status}</strong></td>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}`, fontFamily: 'monospace', fontSize: 11.5 }}>{it.maskedIdentifier}</td>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}`, fontSize: 11 }}>{it.lastSuccessfulConnectionAt ? it.lastSuccessfulConnectionAt.slice(0, 19).replace('T', ' ') : '—'}</td>
                      <td style={{ padding: 9, border: `1px solid ${theme.divider}` }}>
                        <button type="button" onClick={() => testIntegration(it.id)} disabled={testingIntId === it.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 6, padding: '4px 10px', fontSize: 11.5, background: '#FFF', cursor: 'pointer' }}>
                          {testingIntId === it.id ? 'Testing...' : 'Test Connection'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {(section === 'provider_reports' || section === 'marketplace_reports' || section === 'all_136') && (
            <>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>
                {section === 'provider_reports'
                  ? 'Provider Administration Reports (P01–P30)'
                  : section === 'marketplace_reports'
                    ? 'Marketplace Administration Reports (M01–M12)'
                    : `Complete Canonical Catalogue (${CANONICAL_REPORTS.length} Reports · incl. U06)`}
              </h1>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                {(section === 'provider_reports' ? pReports : section === 'marketplace_reports' ? mReports : CANONICAL_REPORTS).map((r) => {
                  const live = liveResults[r.id];
                  return (
                    <div key={r.id} style={{ border: `1px solid ${theme.divider}`, borderRadius: 10, padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ color: theme.accent }}>{r.id} · {r.title}</strong>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => executeLiveReport(r.id)}
                            disabled={loadingId === r.id}
                            style={{ border: `1px solid ${theme.divider}`, borderRadius: 8, padding: '4px 10px', fontSize: 11.5, background: '#FFF', cursor: 'pointer' }}
                          >
                            {loadingId === r.id ? 'Running...' : 'Run SQL'}
                          </button>
                          <a href={`${API_BASE}/v1/reports/${encodeURIComponent(r.id)}/export?format=csv`} target="_blank" rel="noreferrer" style={{ border: `1px solid ${theme.divider}`, borderRadius: 8, padding: '4px 8px', fontSize: 11, color: theme.text, textDecoration: 'none' }}>CSV</a>
                          <a href={`${API_BASE}/v1/reports/${encodeURIComponent(r.id)}/export?format=excel`} target="_blank" rel="noreferrer" style={{ border: `1px solid ${theme.divider}`, borderRadius: 8, padding: '4px 8px', fontSize: 11, color: theme.text, textDecoration: 'none' }}>XLS</a>
                          <a href={`${API_BASE}/v1/reports/${encodeURIComponent(r.id)}/export?format=pdf_html`} target="_blank" rel="noreferrer" style={{ border: `1px solid ${theme.divider}`, borderRadius: 8, padding: '4px 8px', fontSize: 11, color: theme.text, textDecoration: 'none' }}>PDF</a>
                        </div>
                      </div>
                      <p style={{ margin: '6px 0 4px', fontSize: 12.5, color: theme.text }}><strong>Measures:</strong> {r.measures}</p>
                      <p style={{ margin: 0, fontSize: 11.5, color: theme.muted }}><strong>Boundary:</strong> {r.boundary}</p>
                      {live && (
                        <div style={{ marginTop: 8, padding: 8, backgroundColor: '#F7F5F6', borderRadius: 8, fontSize: 11.5 }}>
                          <strong>Truth State:</strong> {live.truthState} · <code>{JSON.stringify(live.metrics)}</code>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
