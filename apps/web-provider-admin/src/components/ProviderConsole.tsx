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

export function ProviderConsole() {
  const theme = EV8NT_PALETTES.control.light;
  const [section, setSection] = useState<'overview' | 'provider_reports' | 'marketplace_reports' | 'all_136' | 'exceptional_access'>('overview');
  const [liveResults, setLiveResults] = useState<Record<string, LiveReportExecution>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<'checking' | 'connected' | 'offline'>('checking');

  const pReports = getReportsForRoleFamily('provider_admin');
  const mReports = getReportsForRoleFamily('marketplace_admin');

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

  useEffect(() => {
    // Hydrate headline provider telemetry on mount without fabricating numbers if API is offline
    Promise.all(['P01', 'P03', 'P11', 'P23', 'M03'].map((id) => executeLiveReport(id))).catch(() => {});
  }, [executeLiveReport]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: theme.canvas, color: theme.text, fontFamily: 'DM Sans, sans-serif' }}>
      <header style={{ backgroundColor: theme.header, color: '#FFFFFF', padding: '16px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 18 }}>EV8NT · Provider Governance Web Console</strong>
        <span style={{ fontSize: 12.5, color: '#E7A8C1' }}>
          Master Admin: Hiren Jhaveri · API:{' '}
          {apiStatus === 'connected' ? 'Live PostgreSQL Connected' : apiStatus === 'checking' ? 'Connecting...' : 'Offline (Zero Fabricated Metrics)'}
        </span>
      </header>
      <div style={{ display: 'flex', flex: 1 }}>
        <aside style={{ width: 250, borderRight: `1px solid ${theme.divider}`, padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(
            [
              ['overview', 'Governance Overview'],
              ['provider_reports', `Provider Reports (${pReports.length})`],
              ['marketplace_reports', `Marketplace Admin (${mReports.length})`],
              ['all_136', `All Canonical Reports (${CANONICAL_REPORTS.length})`],
              ['exceptional_access', 'Exceptional Access (Audited)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border: 'none',
                background: section === id ? '#F0E3E8' : 'transparent',
                color: section === id ? theme.accent : theme.text,
                fontWeight: section === id ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </aside>
        <main style={{ flex: 1, padding: 28 }}>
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
          {section === 'exceptional_access' && (
            <>
              <h1 style={{ marginTop: 0, fontSize: 24 }}>Audited Exceptional Access Gate (ADM-06)</h1>
              <p style={{ color: theme.muted }}>
                Provider administrators never hold blanket visibility into client events, guest KYC, or private chats. Every exceptional access grant requires a linked support ticket, explicit scope, expiry TTL, and immutable P23/W12 audit logging.
              </p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
