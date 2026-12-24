import React from 'react';
import { EV8NT_NAVIGATION, EV8NT_PALETTES, EV8NT_STATUS_TOKENS } from '@ev8nt/design-tokens';
import { canDiscloseSeatToGuest } from '@ev8nt/contracts';

/**
 * Zero-Install Persistent Guest Companion Portal (/g/[token]) — NAV-04 / GST-03 / GST-07
 * Free independent guest scope (zero paid subscription required).
 * Enforces strict seat concealment until checked in AND host-released.
 */
export default async function GuestCompanionPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const theme = EV8NT_PALETTES.control.light;
  const seatView = canDiscloseSeatToGuest({
    guestCheckedIn: false,
    hostReleasedSeatDisclosure: false,
    seatAssignment: { seatSetNumber: 'T-01', seatSetName: 'Table 01' },
  });

  return (
    <main style={{ backgroundColor: theme.canvas, color: theme.text, fontFamily: 'DM Sans, sans-serif', minHeight: '100vh' }}>
      <header style={{ backgroundColor: theme.header, color: '#FFFFFF', padding: '16px 20px' }}>
        <strong>EV8NT · Guest Companion</strong>
      </header>
      <section style={{ maxWidth: 480, margin: '0 auto', padding: '24px 20px' }}>
        <p style={{ color: EV8NT_STATUS_TOKENS.success, fontWeight: 700, fontSize: 12 }}>
          Free Persistent Guest Link · Token: {token.slice(0, 8)}
        </p>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>My Event Pass & Itinerary</h1>
        <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 16, marginTop: 16 }}>
          <strong>Seating Status</strong>
          <p style={{ color: theme.muted, fontSize: 13 }}>
            {seatView.disclosed && seatView.seat
              ? `${seatView.seat.seatSetName} (${seatView.seat.seatSetNumber})`
              : 'Seat details stay hidden until valid event check-in and host disclosure (GST-07).'}
          </p>
        </div>
        <nav aria-label="Guest Companion Navigation" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, borderTop: `1px solid ${theme.divider}`, paddingTop: 12, fontSize: 12 }}>
          {EV8NT_NAVIGATION.guestCompanionTabs.map((t) => (
            <span key={t.id}>{t.label}</span>
          ))}
        </nav>
      </section>
    </main>
  );
}
