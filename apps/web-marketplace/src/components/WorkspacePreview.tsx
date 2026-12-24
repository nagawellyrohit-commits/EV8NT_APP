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
  const [wsTab, setWsTab] = useState<'overview' | 'events' | 'guests' | 'directory' | 'scan' | 'tasks' | 'venue' | 'mobility' | 'ops' | 'governance' | 'campaigns' | 'reports'>('overview');
  const [guestsList, setGuestsList] = useState<Array<{ id: string; companionToken: string; rsvpStatus: string; checkedInAt: string | null; seatRevealedAt: string | null; roomDisclosedAt: string | null; guest: { firstName: string; lastName: string; mobileE164: string; guestCategory: string } }>>([]);
  const [guestFirst, setGuestFirst] = useState('');
  const [guestLast, setGuestLast] = useState('');
  const [guestMob, setGuestMob] = useState('+91982000');
  const [guestMsg, setGuestMsg] = useState('');
  const [dirList, setDirList] = useState<Array<{ id: string; recordType: string; displayName: string; mobileE164: string; accessState: string }>>([]);
  const [dirName, setDirName] = useState('');
  const [dirMob, setDirMob] = useState('+91982001');
  const [dirType, setDirType] = useState<'team' | 'client' | 'vendor'>('team');
  const [dirMsg, setDirMsg] = useState('');
  const [govLicType, setGovLicType] = useState('Fire Dept NOC');
  const [govIncSummary, setGovIncSummary] = useState('');
  const [govSurveyTitle, setGovSurveyTitle] = useState('Post-Event Attendee Experience');
  const [govData, setGovData] = useState<{
    licences: Array<{ id: string; licenceType: string; status: string }>;
    incidents: Array<{ id: string; severity: string; status: string; summary: string; locationDetails: string }>;
    surveys: Array<{ id: string; title: string; isAnonymous: boolean; status: string; _count?: { responses: number } }>;
    closure: { id: string; archiveVersion: number; closedAt: string } | null;
  } | null>(null);
  const [govMsg, setGovMsg] = useState('');
  const [mobilityCarrier, setMobilityCarrier] = useState('Air India AI-665');
  const [mobilityHotel, setMobilityHotel] = useState('Taj Lands End · Deluxe Block');
  const [mobilityFeedback, setMobilityFeedback] = useState('');
  const [invItemName, setInvItemName] = useState('4K LED Wall Panel (500x500mm)');
  const [mealTitle, setMealTitle] = useState('VIP Gala Plated Dinner (Veg + Jain)');
  const [opsFeedback, setOpsFeedback] = useState('');
  const [campaignTitle, setCampaignTitle] = useState('Summit Gate Pass & Schedule Reminder');
  const [campaignChannel, setCampaignChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [campaignMetaApproved, setCampaignMetaApproved] = useState(false);
  const [campaignFeedback, setCampaignFeedback] = useState('');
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
    establishmentId?: string | null;
    workspaceName: string | null;
    channels?: Array<{ id: string; channelType: string; senderIdentifier: string }>;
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
            ['events', 'Events'],
            ['guests', 'Guests & RSVP'],
            ['directory', 'Directory & Team'],
            ['venue', '2D / Basic 3D Venue'],
            ['scan', 'Live QR Scanner'],
            ['tasks', 'Tasks & Evidence'],
            ['mobility', 'Travel & Stay'],
            ['ops', 'Inventory & F&B'],
            ['governance', 'Governance & Closure'],
            ['campaigns', 'WhatsApp & Email'],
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
              {(['csv', 'excel', 'pdf_html', 'json'] as const).map((fmt) => (
                <a
                  key={fmt}
                  href={`${EV8NT_API_BASE}/v1/reports/${encodeURIComponent(selectedReportId)}/export?format=${fmt}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ border: `1px solid ${c.divider}`, background: c.canvas, color: c.text, textDecoration: 'none', borderRadius: 8, padding: '10px 12px', fontWeight: 600, fontSize: 12.5 }}
                >
                  {fmt === 'csv' ? 'CSV' : fmt === 'excel' ? 'Excel' : fmt === 'pdf_html' ? 'Printable PDF' : 'JSON'}
                </a>
              ))}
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

        {wsTab === 'mobility' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Travel, Visas, Accommodation & Transfers (MOB-01..10)</h2>
            <p style={{ margin: 0, fontSize: 13, color: c.muted }}>
              Persists live PostgreSQL 16 Travel Segments & Hotel Room Blocks for <strong>{devCtx?.events[0]?.name ?? 'Active Event'}</strong>. Guest room numbers remain concealed on Guest Companion until check-in + host disclosure (MOB-06).
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Add Travel Segment (Flight / Rail)</strong>
                <input value={mobilityCarrier} onChange={(e) => setMobilityCarrier(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const evId = devCtx?.events[0]?.id;
                    if (!evId) return setMobilityFeedback('No active event found.');
                    const r = await fetch(`${EV8NT_API_BASE}/v1/mobility/events/${evId}/travel-segments`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        name: mobilityCarrier,
                        mode: 'flight',
                        origin: 'Delhi (DEL)',
                        destination: 'Mumbai (BOM)',
                        departureAt: new Date(Date.now() + 86400000).toISOString(),
                        arrivalAt: new Date(Date.now() + 93600000).toISOString(),
                        plannedCapacity: 40,
                      }),
                    });
                    setMobilityFeedback(r.ok ? `Saved Travel Segment "${mobilityCarrier}" to PostgreSQL 16.` : `API status ${r.status}`);
                  }}
                  style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Travel Segment
                </button>
              </div>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Add Accommodation Block (Concealed Rooms)</strong>
                <input value={mobilityHotel} onChange={(e) => setMobilityHotel(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const evId = devCtx?.events[0]?.id;
                    if (!evId) return setMobilityFeedback('No active event found.');
                    const r = await fetch(`${EV8NT_API_BASE}/v1/mobility/events/${evId}/accommodation-blocks`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        propertyName: mobilityHotel,
                        roomCategory: 'Deluxe King',
                        reservedRooms: 25,
                        checkInDate: new Date(Date.now() + 86400000).toISOString(),
                        checkOutDate: new Date(Date.now() + 259200000).toISOString(),
                      }),
                    });
                    setMobilityFeedback(r.ok ? `Saved Hotel Block "${mobilityHotel}" (25 rooms) to PostgreSQL 16.` : `API status ${r.status}`);
                  }}
                  style={{ background: '#237A57', color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Hotel Block
                </button>
              </div>
            </div>
            {mobilityFeedback && <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: c.accent }}>{mobilityFeedback}</p>}
          </section>
        )}

        {wsTab === 'ops' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Production Inventory, Artists & Hospitality F&amp;B (OPS / INV / HOS)</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Register Warehouse Inventory Asset</strong>
                <input value={invItemName} onChange={(e) => setInvItemName(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const wsId = devCtx?.workspaceId;
                    const evId = devCtx?.events[0]?.id;
                    if (!wsId) return setOpsFeedback('No active workspace.');
                    const r = await fetch(`${EV8NT_API_BASE}/v1/ops/inventory`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        workspaceId: wsId,
                        eventId: evId,
                        name: invItemName,
                        category: 'AV & LED',
                        unit: 'panels',
                        station: 'Main Ballroom Dock',
                        openingQty: 40,
                      }),
                    });
                    setOpsFeedback(r.ok ? `Inventory asset "${invItemName}" saved to PostgreSQL 16.` : `API status ${r.status}`);
                  }}
                  style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Inventory Asset
                </button>
              </div>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Log Hospitality F&amp;B Meal Order</strong>
                <input value={mealTitle} onChange={(e) => setMealTitle(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const evId = devCtx?.events[0]?.id;
                    if (!evId) return setOpsFeedback('No active event.');
                    const r = await fetch(`${EV8NT_API_BASE}/v1/ops/events/${evId}/hospitality`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        mealSessionName: mealTitle,
                        station: 'Grand Meridian Banquet Kitchen',
                        dietaryPreference: 'veg_jain',
                        orderStatus: 'allocated',
                      }),
                    });
                    setOpsFeedback(r.ok ? `Hospitality F&B order "${mealTitle}" saved to PostgreSQL 16.` : `API status ${r.status}`);
                  }}
                  style={{ background: '#237A57', color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save F&amp;B Meal Order
                </button>
              </div>
            </div>
            {opsFeedback && <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: c.accent }}>{opsFeedback}</p>}
          </section>
        )}

        {wsTab === 'campaigns' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Unified WhatsApp &amp; HTML Email Campaigns (MSG-04..08)</h2>
            <p style={{ margin: 0, fontSize: 13, color: c.muted }}>
              Server strictly enforces Meta-approved template verification (HTTP 403 on unapproved WhatsApp dispatch) and automatically injects recipient-specific persistent Guest Companion URLs.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <input value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} style={{ flex: 1, minWidth: 220, padding: '9px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
              <select value={campaignChannel} onChange={(e) => setCampaignChannel(e.target.value as 'whatsapp' | 'email')} style={{ padding: '9px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}>
                <option value="whatsapp">WhatsApp Business (Meta Cloud)</option>
                <option value="email">HTML Emailer (OAuth / SES)</option>
              </select>
              <label style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={campaignMetaApproved} onChange={(e) => setCampaignMetaApproved(e.target.checked)} />
                Meta Template Approved
              </label>
              <button
                type="button"
                onClick={async () => {
                  const wsId = devCtx?.workspaceId;
                  const estId = devCtx?.establishmentId;
                  const actorId = devCtx?.ownerUserId;
                  const evId = devCtx?.events[0]?.id;
                  if (!wsId || !evId || !estId || !actorId) return setCampaignFeedback('No active workspace/event/establishment.');

                  let channelId = devCtx?.channels?.find((ch) => ch.channelType === campaignChannel)?.id;
                  if (!channelId) {
                    const chRes = await fetch(`${EV8NT_API_BASE}/v1/channels/connect`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        ownerEstablishmentId: estId,
                        actorUserId: actorId,
                        channelType: campaignChannel,
                        provider: campaignChannel === 'whatsapp' ? 'meta_embedded' : 'ses_domain',
                        senderIdentifier: campaignChannel === 'whatsapp' ? '+919820000099' : 'events@storytellers.example',
                        encryptedCredentials: 'dev-sandbox-token-encrypted',
                      }),
                    });
                    if (!chRes.ok) return setCampaignFeedback(`Channel setup error ${chRes.status}`);
                    const ch = (await chRes.json()) as { id: string };
                    channelId = ch.id;
                  }

                  const tplRes = await fetch(`${EV8NT_API_BASE}/v1/campaigns/templates`, {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({
                      workspaceId: wsId,
                      channelType: campaignChannel,
                      name: `${campaignTitle} Template`,
                      bodyContent: 'Hello {{guest_name}}, open your personal Guest Companion pass: {{companion_url}}',
                      isHtml: campaignChannel === 'email',
                      metaApprovalStatus: campaignMetaApproved ? 'approved' : 'pending',
                    }),
                  });
                  if (!tplRes.ok) return setCampaignFeedback(`Template error ${tplRes.status}`);
                  const tpl = (await tplRes.json()) as { id: string };
                  const campRes = await fetch(`${EV8NT_API_BASE}/v1/campaigns`, {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({
                      workspaceId: wsId,
                      eventId: evId,
                      channelId,
                      templateId: tpl.id,
                      name: campaignTitle,
                      audienceType: 'static',
                      staticRecipients: ['+919820000011'],
                    }),
                  });
                  if (campRes.status === 403) {
                    setCampaignFeedback('HTTP 403 Enforced (MSG-04): Unapproved Meta WhatsApp template blocked by server! Check "Meta Template Approved" to dispatch.');
                  } else if (campRes.ok) {
                    setCampaignFeedback(`Dispatched ${campaignChannel.toUpperCase()} campaign "${campaignTitle}" via PostgreSQL sandbox with personalized Guest Companion URL.`);
                  } else {
                    setCampaignFeedback(`Campaign API returned HTTP ${campRes.status}`);
                  }
                }}
                style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, cursor: 'pointer' }}
              >
                Dispatch Sandbox Campaign
              </button>
            </div>
            {campaignFeedback && <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: c.accent }}>{campaignFeedback}</p>}
          </section>
        )}

        {wsTab === 'guests' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Guests, Persistent Companion Links &amp; Disclosure (GST-01..07)</h2>
              <button
                type="button"
                onClick={async () => {
                  const evId = devCtx?.events[0]?.id;
                  if (!evId) return;
                  const r = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/guests`, { cache: 'no-store' });
                  if (r.ok) setGuestsList(await r.json());
                }}
                style={{ border: `1px solid ${c.divider}`, background: c.canvas, color: c.text, borderRadius: 8, padding: '6px 12px', fontSize: 12, cursor: 'pointer' }}
              >
                Refresh Guests
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input value={guestFirst} onChange={(e) => setGuestFirst(e.target.value)} placeholder="First Name" style={{ padding: 9, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
              <input value={guestLast} onChange={(e) => setGuestLast(e.target.value)} placeholder="Last Name" style={{ padding: 9, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
              <input value={guestMob} onChange={(e) => setGuestMob(e.target.value)} placeholder="+919820001234" style={{ padding: 9, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
              <button
                type="button"
                onClick={async () => {
                  const evId = devCtx?.events[0]?.id;
                  const wsId = devCtx?.workspaceId;
                  if (!evId || !wsId) return setGuestMsg('Active event/workspace required.');
                  const r = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/guests`, {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ workspaceId: wsId, firstName: guestFirst, lastName: guestLast || 'Guest', mobileE164: guestMob }),
                  });
                  if (r.ok) {
                    setGuestMsg(`Registered "${guestFirst}" with persistent Guest Companion URL.`);
                    setGuestFirst('');
                    setGuestLast('');
                    const lr = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/guests`, { cache: 'no-store' });
                    if (lr.ok) setGuestsList(await lr.json());
                  } else setGuestMsg(`Guest registration failed (HTTP ${r.status}).`);
                }}
                style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, cursor: 'pointer' }}
              >
                Register Guest
              </button>
            </div>
            {guestMsg && <p style={{ margin: 0, fontSize: 12.5, color: c.accent, fontWeight: 600 }}>{guestMsg}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {guestsList.map((reg) => (
                <div key={reg.id} style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <strong>{reg.guest.firstName} {reg.guest.lastName}</strong> ({reg.guest.mobileE164})
                    <div style={{ fontSize: 12, color: c.muted }}>
                      RSVP: {reg.rsvpStatus.toUpperCase()} · Seat: {reg.seatRevealedAt ? 'Revealed' : 'Concealed'} · Room: {reg.roomDisclosedAt ? 'Disclosed' : 'Concealed'} ·{' '}
                      <Link href={`/g/${reg.companionToken}`} style={{ color: c.accent, fontWeight: 700 }}>Open Pass →</Link>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={async () => {
                        const evId = devCtx?.events[0]?.id;
                        if (!evId) return;
                        await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/registrations/${reg.id}/seat-disclosure`, {
                          method: 'PATCH',
                          headers: { 'content-type': 'application/json' },
                          body: JSON.stringify({ reveal: !reg.seatRevealedAt }),
                        });
                        const lr = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/guests`, { cache: 'no-store' });
                        if (lr.ok) setGuestsList(await lr.json());
                      }}
                      style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${c.divider}`, background: reg.seatRevealedAt ? '#237A57' : c.canvas, color: reg.seatRevealedAt ? '#FFF' : c.text, fontSize: 11.5, cursor: 'pointer' }}
                    >
                      {reg.seatRevealedAt ? 'Hide Seat' : 'Reveal Seat'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const evId = devCtx?.events[0]?.id;
                        if (!evId) return;
                        await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/registrations/${reg.id}/room-disclosure`, {
                          method: 'PATCH',
                          headers: { 'content-type': 'application/json' },
                          body: JSON.stringify({ reveal: !reg.roomDisclosedAt }),
                        });
                        const lr = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/guests`, { cache: 'no-store' });
                        if (lr.ok) setGuestsList(await lr.json());
                      }}
                      style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${c.divider}`, background: reg.roomDisclosedAt ? '#237A57' : c.canvas, color: reg.roomDisclosedAt ? '#FFF' : c.text, fontSize: 11.5, cursor: 'pointer' }}
                    >
                      {reg.roomDisclosedAt ? 'Hide Room' : 'Reveal Room'}
                    </button>
                  </div>
                </div>
              ))}
              {guestsList.length === 0 && <p style={{ margin: 0, fontSize: 12.5, color: c.muted }}>Click &quot;Refresh Guests&quot; to hydrate live PostgreSQL guest records or register a new guest above.</p>}
            </div>
          </section>
        )}

        {wsTab === 'directory' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Team, Clients &amp; Vendors Directory (WS-01..07)</h2>
              <button
                type="button"
                onClick={async () => {
                  const wsId = devCtx?.workspaceId;
                  if (!wsId) return;
                  const r = await fetch(`${EV8NT_API_BASE}/v1/workspaces/${wsId}/directory`, { cache: 'no-store' });
                  if (r.ok) setDirList(await r.json());
                }}
                style={{ border: `1px solid ${c.divider}`, background: c.canvas, color: c.text, borderRadius: 8, padding: '6px 12px', fontSize: 12, cursor: 'pointer' }}
              >
                Refresh Directory
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select value={dirType} onChange={(e) => setDirType(e.target.value as 'team' | 'client' | 'vendor')} style={{ padding: 9, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}>
                <option value="team">Team</option>
                <option value="client">Client</option>
                <option value="vendor">Vendor</option>
              </select>
              <input value={dirName} onChange={(e) => setDirName(e.target.value)} placeholder="Contact / Business Name" style={{ padding: 9, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text, flex: 1 }} />
              <input value={dirMob} onChange={(e) => setDirMob(e.target.value)} placeholder="+919820010001" style={{ padding: 9, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
              <button
                type="button"
                onClick={async () => {
                  const wsId = devCtx?.workspaceId;
                  if (!wsId || !dirName.trim()) return;
                  const r = await fetch(`${EV8NT_API_BASE}/v1/workspaces/${wsId}/directory`, {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ recordType: dirType, displayName: dirName.trim(), mobileE164: dirMob }),
                  });
                  if (r.ok) {
                    setDirMsg(`Added "${dirName}" as ${dirType.toUpperCase()} (info_only until QR/PA activation).`);
                    setDirName('');
                    const lr = await fetch(`${EV8NT_API_BASE}/v1/workspaces/${wsId}/directory`, { cache: 'no-store' });
                    if (lr.ok) setDirList(await lr.json());
                  }
                }}
                style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, cursor: 'pointer' }}
              >
                Add Record
              </button>
            </div>
            {dirMsg && <p style={{ margin: 0, fontSize: 12.5, color: c.accent, fontWeight: 600 }}>{dirMsg}</p>}
            {dirList.map((d) => (
              <div key={d.id} style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 12, fontSize: 13 }}>
                <strong>{d.displayName}</strong> · {d.recordType.toUpperCase()} · {d.mobileE164} · <small style={{ color: c.muted }}>{d.accessState}</small>
              </div>
            ))}
          </section>
        )}

        {wsTab === 'governance' && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Licences, Incidents, Anonymous Surveys &amp; Closure (LIC / INC / E56 / E60)</h2>
              <button
                type="button"
                onClick={async () => {
                  const evId = devCtx?.events[0]?.id;
                  if (!evId) return;
                  const r = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/governance`, { cache: 'no-store' });
                  if (r.ok) setGovData(await r.json());
                }}
                style={{ border: `1px solid ${c.divider}`, background: c.canvas, color: c.text, borderRadius: 8, padding: '6px 12px', fontSize: 12, cursor: 'pointer' }}
              >
                Refresh Governance
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Log Event Licence (LIC-01 Copy Gate)</strong>
                <input value={govLicType} onChange={(e) => setGovLicType(e.target.value)} style={{ padding: 8, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const evId = devCtx?.events[0]?.id;
                    if (!evId) return;
                    const r = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/licences`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({ licenceType: govLicType, status: 'obtained' }),
                    });
                    if (r.status === 400) {
                      setGovMsg('LIC-01 Enforced: Server blocked marking "obtained" without an uploaded licence copy!');
                    } else if (r.ok) setGovMsg('Licence saved.');
                  }}
                  style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Test LIC-01 Obtained Gate
                </button>
              </div>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Log Emergency / Operational Incident</strong>
                <input value={govIncSummary} onChange={(e) => setGovIncSummary(e.target.value)} placeholder="Incident summary (e.g. Gate 2 cable cover)" style={{ padding: 8, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const evId = devCtx?.events[0]?.id;
                    if (!evId || !govIncSummary.trim()) return;
                    const r = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/incidents`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({ severity: 'medium', locationDetails: 'Main Gate 2', summary: govIncSummary.trim() }),
                    });
                    if (r.ok) {
                      setGovMsg(`Incident logged to PostgreSQL & U06.`);
                      setGovIncSummary('');
                      const gr = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/governance`, { cache: 'no-store' });
                      if (gr.ok) setGovData(await gr.json());
                    }
                  }}
                  style={{ background: '#996100', color: '#FFF', border: 'none', borderRadius: 8, padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Log Incident
                </button>
              </div>
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong>Publish Anonymous Survey (E56 Shield)</strong>
                <input value={govSurveyTitle} onChange={(e) => setGovSurveyTitle(e.target.value)} style={{ padding: 8, borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }} />
                <button
                  type="button"
                  onClick={async () => {
                    const evId = devCtx?.events[0]?.id;
                    const wsId = devCtx?.workspaceId;
                    if (!evId || !wsId) return;
                    const r = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/surveys`, {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({ workspaceId: wsId, title: govSurveyTitle, isAnonymous: true }),
                    });
                    if (r.ok) {
                      setGovMsg(`Published anonymous survey "${govSurveyTitle}" (respondentUserId strictly NULL).`);
                      const gr = await fetch(`${EV8NT_API_BASE}/v1/events/${evId}/governance`, { cache: 'no-store' });
                      if (gr.ok) setGovData(await gr.json());
                    }
                  }}
                  style={{ background: '#237A57', color: '#FFF', border: 'none', borderRadius: 8, padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Publish Survey
                </button>
              </div>
            </div>
            {govMsg && <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: c.accent }}>{govMsg}</p>}
            {govData && (
              <div style={{ fontSize: 12.5, color: c.muted }}>
                Licences: {govData.licences.length} · Incidents: {govData.incidents.length} · Surveys: {govData.surveys.length} · Closure Vault: {govData.closure ? `Archived v${govData.closure.archiveVersion}` : 'Active Event'}
              </div>
            )}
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
