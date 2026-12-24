'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  EV8NT_NAVIGATION,
  EV8NT_PALETTES,
  EV8NT_STATUS_TOKENS,
  resolveTheme,
  type PaletteName,
  type SurfaceTreatment,
  type ThemeMode,
} from '@ev8nt/design-tokens';
import {
  generateZoneSeating,
  projectLayoutToBasic3DTopView,
  type VenueLayoutDocument,
} from '@ev8nt/venue-engine';
import { CANONICAL_REPORTS } from '@ev8nt/report-specs';
import {
  BarChart3,
  Calendar,
  CheckSquare,
  LayoutGrid,
  QrCode,
  Sparkles,
  Store,
} from 'lucide-react';
import { EV8NT_API_BASE } from '../lib/api';

const DEMO_LAYOUT_BASE: VenueLayoutDocument = {
  layoutId: 'demo-ballroom-v1',
  eventId: 'demo-event-001',
  spaceName: 'Grand Meridian Ballroom',
  version: 1,
  unit: 'feet',
  widthFt: 60,
  lengthFt: 80,
  ceilingHeightFt: 20,
  orientation: 'portrait',
  rotationDeg: 0,
  infrastructure: [
    { id: 'st-1', type: 'stage', label: 'Main Stage', xFt: 16, yFt: 4, widthFt: 28, depthFt: 12, heightFt: 3.5, rotationDeg: 0 },
    { id: 'av-1', type: 'console', label: 'AV Console', xFt: 24, yFt: 68, widthFt: 12, depthFt: 6, heightFt: 3.5, rotationDeg: 0 },
  ],
  clusters: [],
  published: true,
};

const GENERATED_CLUSTERS = generateZoneSeating({
  layout: DEMO_LAYOUT_BASE,
  zoneId: 'vip-front',
  seatingType: 'round_table_6',
  zoneBounds: { left: 6, top: 32, width: 48, height: 32 },
}).clusters;

const DEMO_LAYOUT: VenueLayoutDocument = { ...DEMO_LAYOUT_BASE, clusters: GENERATED_CLUSTERS };
const DEMO_3D = projectLayoutToBasic3DTopView(DEMO_LAYOUT);

export function WorkspacePreview() {
  const [wsTab, setWsTab] = useState<'overview' | 'events' | 'scan' | 'tasks' | 'venue' | 'reports'>('overview');
  const [palette, setPalette] = useState<PaletteName>('control');
  const [mode, setMode] = useState<ThemeMode>('light');
  const [treatment, setTreatment] = useState<SurfaceTreatment>('control-deck');
  const [view3D, setView3D] = useState(false);

  // Offline Scanner State (SCAN-04)
  const [scanMode, setScanMode] = useState<'entry' | 'gift'>('entry');
  const [scanInput, setScanInput] = useState('REG-DEMO-051');
  const [scanQueue, setScanQueue] = useState<Array<{ txId: string; token: string; mode: string; synced: boolean }>>([]);
  const [scanMsg, setScanMsg] = useState<string>('');

  // Live SQL Report State
  const [selectedReportId, setSelectedReportId] = useState<string>('E15');
  const [reportOutput, setReportOutput] = useState<Record<string, unknown> | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Live API Health & Real DB Context
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [devCtx, setDevCtx] = useState<{
    ownerUserId: string | null;
    workspaceId: string | null;
    workspaceName: string | null;
    events: Array<{
      id: string;
      name: string;
      eventType: string;
      city: string | null;
      lifecycleStatus: string;
      tasks: Array<{ id: string; title: string; category: string; progressSteps: number; status: string }>;
      licences: Array<{ id: string; licenceType: string; status: string }>;
    }>;
  } | null>(null);
  const [newEventName, setNewEventName] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const loadPreviewContext = useCallback(async () => {
    try {
      const r = await fetch(`${EV8NT_API_BASE}/v1/dev/preview-context`, { cache: 'no-store' });
      if (r.ok) {
        setDevCtx(await r.json());
        setApiOnline(true);
      } else {
        setApiOnline(false);
      }
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    loadPreviewContext().catch(() => {});
  }, [loadPreviewContext]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devCtx?.workspaceId || !newEventName.trim()) return;
    setActionMsg('Creating event in PostgreSQL...');
    try {
      const r = await fetch(`${EV8NT_API_BASE}/v1/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creatorWorkspaceId: devCtx.workspaceId,
          name: newEventName.trim(),
          eventType: 'Corporate Conference',
          startsAt: '2026-12-29T09:00:00Z',
          endsAt: '2026-12-29T20:00:00Z',
          city: 'Mumbai',
          approxPax: 150,
          isOwnEvent: true,
        }),
      });
      if (!r.ok) throw new Error(`HTTP_${r.status}`);
      setNewEventName('');
      setActionMsg('Event created & Event Wallet initialized in PostgreSQL 16!');
      await loadPreviewContext();
    } catch (err) {
      setActionMsg(`Failed to create event: ${String(err)}`);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const firstEvent = devCtx?.events[0];
    if (!devCtx?.workspaceId || !devCtx?.ownerUserId || !firstEvent || !newTaskTitle.trim()) return;
    setActionMsg('Saving task to PostgreSQL...');
    try {
      const r = await fetch(`${EV8NT_API_BASE}/v1/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: devCtx.workspaceId,
          eventId: firstEvent.id,
          phase: 'pre',
          category: 'Production',
          title: newTaskTitle.trim(),
          assignerUserId: devCtx.ownerUserId,
          primaryAssigneeUserId: devCtx.ownerUserId,
          dueAt: '2026-12-28T18:00:00Z',
        }),
      });
      if (!r.ok) throw new Error(`HTTP_${r.status}`);
      setNewTaskTitle('');
      setActionMsg('Task persisted in PostgreSQL 16!');
      await loadPreviewContext();
    } catch (err) {
      setActionMsg(`Failed to create task: ${String(err)}`);
    }
  };

  const handleApproveTask = async (taskId: string) => {
    if (!devCtx?.ownerUserId) return;
    setActionMsg('Recording Original-Assigner Approval (TSK-03)...');
    try {
      const r = await fetch(`${EV8NT_API_BASE}/v1/tasks/${taskId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actorUserId: devCtx.ownerUserId, decision: 'approve' }),
      });
      if (!r.ok) throw new Error(`HTTP_${r.status}`);
      setActionMsg('Task approved in PostgreSQL 16!');
      await loadPreviewContext();
    } catch (err) {
      setActionMsg(`Approval failed: ${String(err)}`);
    }
  };

  const runLiveReport = useCallback(async (id: string) => {
    setReportLoading(true);
    try {
      const r = await fetch(`${EV8NT_API_BASE}/v1/reports/${encodeURIComponent(id)}/execute`, { cache: 'no-store' });
      const json = (await r.json()) as Record<string, unknown>;
      setReportOutput(json);
    } catch {
      setReportOutput({ error: 'Local API offline. Start @ev8nt/api via scripts/start-dev-preview.ps1 to run live SQL.' });
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    if (wsTab === 'reports') {
      runLiveReport(selectedReportId).catch(() => {});
    }
  }, [wsTab, selectedReportId, runLiveReport]);

  const resolved = resolveTheme({ palette, mode, treatment, criticalSurface: wsTab === 'scan' ? 'qr-scanner' : undefined });
  const c = resolved.colors;

  const handleLocalScan = () => {
    if (!scanInput.trim()) return;
    if (scanMode === 'entry' && scanQueue.some((q) => q.token === scanInput.trim() && q.mode === 'entry')) {
      setScanMsg(`Local Duplicate Blocked (SCAN-04): ${scanInput.trim()} already queued on this device.`);
      return;
    }
    setScanQueue((prev) => [
      { txId: `tx-${Date.now()}`, token: scanInput.trim(), mode: scanMode, synced: false },
      ...prev,
    ]);
    setScanMsg(`Queued ${scanMode.toUpperCase()} scan for ${scanInput.trim()} (High-Contrast Opaque Mode).`);
  };

  return (
    <div style={{ backgroundColor: c.canvas, color: c.text, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ backgroundColor: c.header, color: '#FFFFFF', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <strong style={{ fontSize: 19 }}>EV8NT · My Workspace</strong>
          <div style={{ fontSize: 11.5, color: '#E7A8C1' }}>
            Storytellers Live Ops · Active PS Verified · API: {apiOnline === null ? 'Checking...' : apiOnline ? 'Live PG16 Connected' : 'Local Preview Mode'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select aria-label="Palette" value={palette} onChange={(e) => setPalette(e.target.value as PaletteName)} style={{ background: 'rgba(255,255,255,0.12)', color: '#FFF', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '5px 8px', fontSize: 12 }}>
            {Object.keys(EV8NT_PALETTES).map((p) => (
              <option key={p} value={p} style={{ color: '#222' }}>{p}</option>
            ))}
          </select>
          <select aria-label="Treatment" value={treatment} onChange={(e) => setTreatment(e.target.value as SurfaceTreatment)} style={{ background: 'rgba(255,255,255,0.12)', color: '#FFF', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '5px 8px', fontSize: 12 }}>
            <option value="control-deck" style={{ color: '#222' }}>Control Deck</option>
            <option value="glassmorphism" style={{ color: '#222' }}>Glassmorphism</option>
            <option value="neumorphism" style={{ color: '#222' }}>Neumorphism</option>
            <option value="minimalism" style={{ color: '#222' }}>Minimalism</option>
          </select>
          <button type="button" onClick={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))} style={{ background: 'rgba(255,255,255,0.12)', color: '#FFF', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '5px 10px', fontSize: 12, cursor: 'pointer' }}>
            {mode === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </header>

      {/* Dev Preview Banner */}
      <div style={{ backgroundColor: EV8NT_STATUS_TOKENS.softAccent, color: '#30272D', padding: '8px 20px', fontSize: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <span><strong>DEVELOPMENT PREVIEW DATA</strong> — Safe internal workspace preview. Zero paid external providers active.</span>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link href="/g/demo-guest-pass-riya" style={{ color: '#833E60', fontWeight: 700 }}>Open Demo Guest Companion →</Link>
          <Link href="/businesses/grand-meridian-ballroom" style={{ color: '#833E60', fontWeight: 700 }}>Open Demo Microsite →</Link>
        </div>
      </div>

      {/* Sub-navigation for Operational Modules */}
      <div style={{ maxWidth: 980, width: '100%', margin: '0 auto', padding: '14px 20px 0', display: 'flex', gap: 8, flexWrap: 'wrap', boxSizing: 'border-box' }}>
        {(
          [
            ['overview', 'Overview'],
            ['events', 'Events & Mobility'],
            ['venue', '2D / Basic 3D Venue'],
            ['scan', 'Live QR Scanner'],
            ['tasks', 'Tasks & Evidence'],
            ['reports', `All ${CANONICAL_REPORTS.length} SQL Reports`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setWsTab(id)}
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: `1px solid ${wsTab === id ? c.accent : c.divider}`,
              backgroundColor: wsTab === id ? c.accent : 'transparent',
              color: wsTab === id ? '#FFFFFF' : c.text,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <main style={{ flex: 1, maxWidth: 980, width: '100%', margin: '0 auto', padding: '18px 20px 100px', boxSizing: 'border-box' }}>
        {wsTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
            <div style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 16 }}>
              <small style={{ color: c.muted }}>Active Entitlement (COM-01/02)</small>
              <h3 style={{ margin: '6px 0', color: c.accent }}>Primary Subscription Active</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: c.muted }}>₹3,600 + 18% GST = ₹4,248/yr · UPI QR Settled · Personal Operational QR Verified</p>
            </div>
            <div style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 16 }}>
              <small style={{ color: c.muted }}>Active Event · Leadership Summit 2026</small>
              <h3 style={{ margin: '6px 0' }}>53 Distinct Check-Ins · ₹30 Chargeable</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: c.muted }}>First 50 unique main-event entries free; ₹10/guest thereafter. Repeat & gift scans excluded.</p>
            </div>
            <div style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 16 }}>
              <small style={{ color: c.muted }}>Governance & Reporting</small>
              <h3 style={{ margin: '6px 0' }}>136 Canonical SQL Reports Ready</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: c.muted }}>Includes P01–P30, M01–M12, MP01–MP06, W01–W12, E01–E60, V01–V04, U01–U06, G01–G06.</p>
            </div>
          </div>
        )}

        {wsTab === 'venue' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19 }}>@ev8nt/venue-engine — {DEMO_LAYOUT.spaceName} ({DEMO_LAYOUT.widthFt}ft × {DEMO_LAYOUT.lengthFt}ft)</h2>
                <small style={{ color: c.muted }}>Generated {DEMO_LAYOUT.clusters.length} Cabaret Round-6 Tables · {DEMO_LAYOUT.clusters.length * 6} Stable Seat IDs · 15ft Stage Clearance Enforced</small>
              </div>
              <button
                type="button"
                onClick={() => setView3D((v) => !v)}
                style={{ backgroundColor: c.accent, color: '#FFF', border: 'none', borderRadius: 10, padding: '10px 14px', fontWeight: 700, cursor: 'pointer' }}
              >
                {view3D ? 'Switch to Authoritative 2D Plan' : 'Open Synchronized Basic 3D Top View'}
              </button>
            </div>

            {!view3D ? (
              <svg viewBox="0 0 600 800" style={{ width: '100%', maxHeight: 460, border: `1px solid ${c.divider}`, borderRadius: 10, background: '#FAF8F9' }}>
                <rect x="0" y="0" width="600" height="800" fill="#FAF8F9" stroke="#302129" strokeWidth="4" />
                {DEMO_LAYOUT.infrastructure.map((inf) => (
                  <g key={inf.id}>
                    <rect x={inf.xFt * 10} y={inf.yFt * 10} width={inf.widthFt * 10} height={inf.depthFt * 10} fill={inf.type === 'stage' ? '#302129' : '#685E64'} rx="6" />
                    <text x={(inf.xFt + inf.widthFt / 2) * 10} y={(inf.yFt + inf.depthFt / 2) * 10 + 5} fill="#FFFFFF" fontSize="16" textAnchor="middle" fontWeight="700">{inf.label}</text>
                    {inf.type === 'stage' && (
                      <rect x={inf.xFt * 10} y={(inf.yFt + inf.depthFt) * 10} width={inf.widthFt * 10} height={150} fill="rgba(131,62,96,0.08)" stroke="#833E60" strokeDasharray="6 4" />
                    )}
                  </g>
                ))}
                {DEMO_LAYOUT.clusters.map((cl) => (
                  <g key={cl.clusterId}>
                    <circle cx={(cl.rect.left + cl.rect.width / 2) * 10} cy={(cl.rect.top + cl.rect.height / 2) * 10} r={24} fill="#F0E3E8" stroke="#833E60" strokeWidth="2" />
                    <text x={(cl.rect.left + cl.rect.width / 2) * 10} y={(cl.rect.top + cl.rect.height / 2) * 10 + 4} fill="#302129" fontSize="11" textAnchor="middle" fontWeight="700">{cl.seatSetNumber}</text>
                    {cl.seats.map((st) => (
                      <circle key={st.stableSeatId} cx={st.xFt * 10} cy={st.yFt * 10} r={5} fill="#237A57" />
                    ))}
                  </g>
                ))}
              </svg>
            ) : (
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 16, background: '#1F181C', color: '#FFFFFF' }}>
                <strong>Synchronized Basic 3D Top View Meshes ({DEMO_3D.meshes.length} Extruded Primitives · Ceiling {DEMO_3D.boundsFt.ceilingHeight}ft)</strong>
                <p style={{ fontSize: 12.5, color: '#E7A8C1' }}>Derived 1:1 from authoritative 2D coordinates (VP-Q002 H). Zero external render drift.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 8, marginTop: 12 }}>
                  {DEMO_3D.meshes.map((m) => (
                    <div key={m.id} style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: 10, fontSize: 11.5 }}>
                      <strong>{m.label}</strong> ({m.kind})
                      <div>Pos: ({m.xFt.toFixed(1)}, {m.yFt.toFixed(1)}) · H: {m.heightFt}ft</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {wsTab === 'scan' && (
          <section style={{ backgroundColor: '#FFFFFF', color: '#111111', border: '2px solid #302129', borderRadius: 14, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 18 }}>High-Contrast Gate Scanner (Opaque Safety Override Active: {String(resolved.isCriticalSurfaceOverride)})</strong>
              <span style={{ background: '#237A57', color: '#FFF', padding: '4px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 700 }}>
                Offline Queue · {scanQueue.filter((q) => !q.synced).length}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button type="button" onClick={() => setScanMode('entry')} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #302129', background: scanMode === 'entry' ? '#302129' : '#FFF', color: scanMode === 'entry' ? '#FFF' : '#111', fontWeight: 700, cursor: 'pointer' }}>Entry Mode (BILL-01)</button>
              <button type="button" onClick={() => setScanMode('gift')} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #302129', background: scanMode === 'gift' ? '#833E60' : '#FFF', color: scanMode === 'gift' ? '#FFF' : '#111', fontWeight: 700, cursor: 'pointer' }}>Gift Mode (SCAN-03 · ₹0)</button>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input value={scanInput} onChange={(e) => setScanInput(e.target.value)} style={{ flex: 1, padding: '10px 12px', borderRadius: 8, border: '1px solid #CCC', fontSize: 14 }} />
              <button type="button" onClick={handleLocalScan} style={{ background: '#833E60', color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}>Scan QR</button>
            </div>
            {scanMsg && <p style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: '#833E60' }}>{scanMsg}</p>}
          </section>
        )}

        {wsTab === 'reports' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18 }}>
            <h2 style={{ marginTop: 0, fontSize: 20 }}>Live Canonical SQL Report Runner (All {CANONICAL_REPORTS.length} Reports incl. U06)</h2>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
              <select
                value={selectedReportId}
                onChange={(e) => setSelectedReportId(e.target.value)}
                style={{ flex: 1, minWidth: 260, padding: '10px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}
              >
                {CANONICAL_REPORTS.map((r) => (
                  <option key={r.id} value={r.id}>{r.id} — {r.title} ({r.roleFamily})</option>
                ))}
              </select>
              <button type="button" onClick={() => runLiveReport(selectedReportId)} style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}>
                {reportLoading ? 'Executing...' : 'Execute Live SQL'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!reportOutput) return;
                  const blob = new Blob([JSON.stringify(reportOutput, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `ev8nt-report-${selectedReportId}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                style={{ border: `1px solid ${c.divider}`, background: c.canvas, color: c.text, borderRadius: 8, padding: '10px 14px', fontWeight: 600, cursor: 'pointer' }}
              >
                Export JSON
              </button>
            </div>
            <pre style={{ background: '#F7F5F6', color: '#30272D', padding: 14, borderRadius: 10, overflowX: 'auto', fontSize: 12 }}>
              {JSON.stringify(reportOutput ?? { status: 'Select a canonical report to execute live SQL.' }, null, 2)}
            </pre>
          </section>
        )}

        {wsTab === 'events' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Live Workspace Events ({devCtx?.events.length ?? 0} in PostgreSQL 16)</h2>
            <form onSubmit={handleCreateEvent} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                value={newEventName}
                onChange={(e) => setNewEventName(e.target.value)}
                placeholder="New Event Name (5-Field Draft Gate · EVT-01)"
                style={{ flex: 1, minWidth: 240, padding: '10px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}
              />
              <button type="submit" style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}>
                Create Live Event
              </button>
            </form>
            {actionMsg && <p style={{ margin: 0, fontSize: 12.5, color: c.accent, fontWeight: 600 }}>{actionMsg}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              {(devCtx?.events ?? []).map((ev) => (
                <div key={ev.id} style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 14 }}>
                  <strong>{ev.name}</strong>
                  <div style={{ fontSize: 12, color: c.muted, marginTop: 4 }}>{ev.eventType} · {ev.city ?? 'India'} · Status: {ev.lifecycleStatus}</div>
                  <div style={{ fontSize: 12, color: c.accent, marginTop: 6 }}>Tasks: {ev.tasks.length} · Licences: {ev.licences.length}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {wsTab === 'tasks' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Live Tasks, 0–10 Evidence & Original-Assigner Approval (TSK-03)</h2>
            <form onSubmit={handleCreateTask} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add Operational Task Title (persisted to PostgreSQL 16)"
                style={{ flex: 1, minWidth: 240, padding: '10px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}
              />
              <button type="submit" style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}>
                Create Task
              </button>
            </form>
            {actionMsg && <p style={{ margin: 0, fontSize: 12.5, color: c.accent, fontWeight: 600 }}>{actionMsg}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(devCtx?.events.flatMap((e) => e.tasks) ?? []).map((t) => (
                <div key={t.id} style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <strong>{t.title}</strong>
                    <div style={{ fontSize: 12, color: c.muted }}>{t.category} · Progress: {t.progressSteps}/10 · Status: {t.status}</div>
                  </div>
                  {t.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleApproveTask(t.id)}
                      style={{ background: '#237A57', color: '#FFF', border: 'none', borderRadius: 8, padding: '8px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                    >
                      Approve (Assigner)
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Permanent Workspace Bottom Bar (DEC-01: Bottom-right ALWAYS switches back to Marketplace) */}
      <nav
        aria-label="EV8NT Workspace Bottom Bar"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 74,
          backgroundColor: c.canvas,
          borderTop: `1px solid ${c.divider}`,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          alignItems: 'center',
        }}
      >
        {EV8NT_NAVIGATION.workspaceTabs.map((tab) => {
          const isSwitch = tab.id === 'marketplace';
          const Icon =
            tab.id === 'overview'
              ? LayoutGrid
              : tab.id === 'events'
                ? Calendar
                : tab.id === 'scan'
                  ? QrCode
                  : tab.id === 'tasks'
                    ? CheckSquare
                    : Store;

          if (isSwitch) {
            return (
              <Link
                key={tab.id}
                href="/"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  height: '100%',
                  borderLeft: `1px solid ${c.divider}`,
                  color: c.accent,
                  textDecoration: 'none',
                  fontSize: 11.5,
                  fontWeight: 700,
                }}
              >
                <Icon size={20} strokeWidth={1.85} />
                <span>{tab.label}</span>
              </Link>
            );
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWsTab(tab.id as 'overview' | 'events' | 'scan' | 'tasks')}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                height: '100%',
                background: 'none',
                border: 'none',
                color: wsTab === tab.id ? c.accent : c.muted,
                fontSize: 11.5,
                fontWeight: wsTab === tab.id ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              <Icon size={20} strokeWidth={1.85} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
