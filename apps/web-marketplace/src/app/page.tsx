import React from 'react';
import { EV8NT_NAVIGATION, EV8NT_PALETTES, EV8NT_STATUS_TOKENS } from '@ev8nt/design-tokens';
import { formatPr01Display } from '@ev8nt/contracts';

/**
 * EV8NT Public Marketplace Home (NAV-01 / VIS-01 / File 03 Control Light Default)
 * Accessible without mandatory login. Never labeled "Marketplace" on public Home.
 * Permanent bottom-right My Workspace entry (DEC-01).
 */
export default function PublicMarketplaceHomePage() {
  const theme = EV8NT_PALETTES.control.light;
  const featured = [
    { slug: 'grand-meridian-ballroom', name: 'Grand Meridian Ballroom', city: 'Mumbai', setting: 'Indoor · 350 Guests', minInr: 500000, basis: 'Event' },
    { slug: 'ivory-pavilion', name: 'The Ivory Pavilion', city: 'Mumbai', setting: 'Indoor · 450 Guests', minInr: 600000, basis: 'Event' },
  ];

  return (
    <main style={{ backgroundColor: theme.canvas, color: theme.text, fontFamily: 'DM Sans, sans-serif', minHeight: '100vh' }}>
      <header style={{ backgroundColor: theme.header, color: '#FFFFFF', padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 22, letterSpacing: '0.04em' }}>EV8NT</strong>
        <nav aria-label="Marketplace Navigation" style={{ display: 'flex', gap: 16, fontSize: 13 }}>
          {EV8NT_NAVIGATION.marketplaceTabs.map((tab) => {
            const isPinned = 'pinnedRight' in tab && tab.pinnedRight;
            return (
              <span key={tab.id} style={{ fontWeight: isPinned ? 700 : 500, color: isPinned ? '#E7A8C1' : '#FFFFFF' }}>
                {tab.label}
              </span>
            );
          })}
        </nav>
      </header>

      <section style={{ maxWidth: 960, margin: '0 auto', padding: '28px 20px' }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Discover Verified Event Partners</h1>
        <p style={{ color: theme.muted, fontSize: 15, marginBottom: 24 }}>
          Discover businesses through EV8NT. Connect with businesses through EV8NT. Manage your business through EV8NT.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          {featured.map((item) => (
            <article
              key={item.slug}
              style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 16, backgroundColor: theme.canvas }}
            >
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px' }}>{item.name}</h2>
              <p style={{ color: theme.muted, fontSize: 13, margin: '0 0 8px' }}>{item.city} · {item.setting}</p>
              <p style={{ color: theme.accent, fontWeight: 700, fontSize: 14, margin: 0 }}>
                {formatPr01Display(item.minInr, item.basis)}
              </p>
              <small style={{ color: EV8NT_STATUS_TOKENS.information, display: 'block', marginTop: 8 }}>
                Organic Credentials Only · No Native Ratings · Minimum Commercial Value (PR01)
              </small>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
