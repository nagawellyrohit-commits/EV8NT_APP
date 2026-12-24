'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { EV8NT_PALETTES, EV8NT_STATUS_TOKENS } from '@ev8nt/design-tokens';
import { EV8NT_API_BASE, fetchGuestCompanion, type GuestCompanionPayload } from '../../../lib/api';

/**
 * Zero-Install Persistent Guest Companion (NAV-04 / GST-04 / GST-07):
 * - Accessible via unique persistent URL without app installation or mandatory login.
 * - Critical QR surface strictly enforces opaque high-contrast styling (never translucent).
 * - Interactive live RSVP backed by PostgreSQL 16.
 * - Strictly honors host-controlled Seat & Room concealment until check-in + release.
 */
export default function GuestCompanionPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? '';
  const theme = EV8NT_PALETTES.control.light;

  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [data, setData] = useState<GuestCompanionPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [rsvpMsg, setRsvpMsg] = useState<string>('');
  const [rsvpBusy, setRsvpBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setState('loading');
    fetchGuestCompanion(token)
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setState('loaded');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load Guest Companion pass.');
        setState('error');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleRsvp = async (rsvpStatus: 'accepted' | 'declined' | 'tentative') => {
    if (!token) return;
    setRsvpBusy(true);
    setRsvpMsg('');
    try {
      const res = await fetch(`${EV8NT_API_BASE}/v1/companion/${encodeURIComponent(token)}/rsvp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rsvpStatus }),
      });
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      setData((prev) => (prev ? { ...prev, rsvpStatus } : prev));
      setRsvpMsg(`RSVP updated to ${rsvpStatus.toUpperCase()} in PostgreSQL.`);
    } catch {
      setRsvpMsg('Could not update RSVP right now. Please retry.');
    } finally {
      setRsvpBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.canvas, color: theme.text }}>
      <header style={{ backgroundColor: theme.header, color: '#FFFFFF', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 18 }}>EV8NT · Guest Companion</strong>
        <span style={{ fontSize: 12, color: '#E7A8C1' }}>Zero-Install Event Pass</span>
      </header>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '24px 20px 60px' }}>
        {state === 'loading' && (
          <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 14, padding: 24, textAlign: 'center', color: theme.muted }}>
            Loading your personal Guest Companion pass...
          </div>
        )}

        {state === 'error' && (
          <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 14, padding: 24 }}>
            <h1 style={{ margin: '0 0 8px', fontSize: 20, color: theme.accent }}>Pass Unavailable</h1>
            <p style={{ margin: 0, fontSize: 13.5, color: theme.muted }}>
              We could not verify this Guest Companion link ({errorMsg}). Please contact your event hospitality desk.
            </p>
          </div>
        )}

        {state === 'loaded' && data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section style={{ border: `1px solid ${theme.divider}`, borderRadius: 14, padding: 20 }}>
              <span style={{ display: 'inline-block', backgroundColor: EV8NT_STATUS_TOKENS.softAccent, color: theme.accent, padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                RSVP: {data.rsvpStatus.toUpperCase()} · {data.checkedIn ? 'CHECKED IN' : 'AWAITING CHECK-IN'}
              </span>
              <h1 style={{ margin: '10px 0 4px', fontSize: 24 }}>{data.guestName}</h1>
              <p style={{ margin: 0, fontSize: 14, color: theme.muted }}>{data.eventName}</p>
            </section>

            {/* Interactive RSVP Confirmation (GST-04) */}
            <section style={{ border: `1px solid ${theme.divider}`, borderRadius: 14, padding: 18 }}>
              <strong style={{ display: 'block', fontSize: 14, marginBottom: 10 }}>Confirm Your Attendance (RSVP)</strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(
                  [
                    ['accepted', 'Attending'],
                    ['tentative', 'Tentative'],
                    ['declined', 'Decline'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    disabled={rsvpBusy}
                    onClick={() => handleRsvp(val)}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: `1px solid ${data.rsvpStatus === val ? theme.accent : theme.divider}`,
                      background: data.rsvpStatus === val ? theme.accent : '#FFFFFF',
                      color: data.rsvpStatus === val ? '#FFFFFF' : theme.text,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {rsvpMsg && <p style={{ margin: '10px 0 0', fontSize: 12.5, color: theme.accent, fontWeight: 600 }}>{rsvpMsg}</p>}
            </section>

            {/* Critical QR Surface: Strictly Opaque Pure White Background for Reliable Camera Scanning */}
            <section style={{ backgroundColor: '#FFFFFF', color: '#111111', border: `2px solid ${theme.header}`, borderRadius: 14, padding: 20, textAlign: 'center' }}>
              <strong style={{ display: 'block', fontSize: 14, marginBottom: 8 }}>Gate Entry &amp; Named Activity QR Credential</strong>
              <div style={{ fontFamily: 'monospace', fontSize: 12, background: '#F7F5F6', padding: '14px 10px', borderRadius: 8, wordBreak: 'break-all' }}>
                EV8NT-GUEST-TOKEN::{token}
              </div>
              <small style={{ display: 'block', marginTop: 8, color: '#555555' }}>
                High-contrast opaque surface enforced for gate scanner readability.
              </small>
            </section>

            {/* Seat & Room Allocation (Strictly Honors Host Disclosure Rules GST-07) */}
            <section style={{ border: `1px solid ${theme.divider}`, borderRadius: 14, padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <small style={{ color: theme.muted }}>Assigned Seat</small>
                <p style={{ margin: '4px 0 0', fontWeight: 700, color: data.seat ? theme.accent : theme.muted }}>
                  {data.seat ? `${data.seat.seatSetNumber} (${data.seat.seatSetName})` : 'Revealed Upon Check-In & Host Release'}
                </p>
              </div>
              <div>
                <small style={{ color: theme.muted }}>Hotel Room</small>
                <p style={{ margin: '4px 0 0', fontWeight: 700, color: data.roomNumber ? theme.accent : theme.muted }}>
                  {data.roomNumber ?? 'Disclosed at Hospitality Check-In'}
                </p>
              </div>
            </section>

            {/* Named Event Itinerary Activities */}
            <section style={{ border: `1px solid ${theme.divider}`, borderRadius: 14, padding: 18 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>Your Event Itinerary</h2>
              {data.activities.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: theme.muted }}>Itinerary schedule will appear here once published by your host.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {data.activities.map((a) => (
                    <li key={a.activityId} style={{ fontSize: 13.5 }}>
                      <strong>{a.actualName}</strong> — {new Date(a.startsAt).toLocaleString('en-IN')}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
