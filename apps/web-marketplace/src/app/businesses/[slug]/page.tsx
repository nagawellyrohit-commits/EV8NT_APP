import React from 'react';
import Link from 'next/link';
import { EV8NT_PALETTES, EV8NT_STATUS_TOKENS } from '@ev8nt/design-tokens';
import { formatPr01Display } from '@ev8nt/contracts';
import { fetchMarketplaceSearch } from '../../../lib/api';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const readable = slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  return {
    title: `${readable} — Verified Business Microsite | EV8NT`,
    description: `Explore verified services, indicative minimum commercial values (PR01), and raise direct enquiries with ${readable} on EV8NT.`,
  };
}

export default async function BusinessMicrositePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = EV8NT_PALETTES.control.light;

  let services: Awaited<ReturnType<typeof fetchMarketplaceSearch>> = [];
  let apiUnavailable = false;
  try {
    const all = await fetchMarketplaceSearch({});
    services = all.filter((s) => s.slug === slug);
  } catch {
    apiUnavailable = true;
  }

  const businessName =
    services[0]?.establishmentName ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.canvas, color: theme.text }}>
      <header style={{ backgroundColor: theme.header, color: '#FFFFFF', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" style={{ color: '#FFFFFF', textDecoration: 'none', fontWeight: 700, fontSize: 20 }}>
          EV8NT
        </Link>
        <span style={{ fontSize: 12, color: '#E7A8C1' }}>Public Business Microsite · Search-Engine Accessible</span>
      </header>

      <main style={{ maxWidth: 880, margin: '0 auto', padding: '24px 20px 80px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, borderBottom: `1px solid ${theme.divider}`, paddingBottom: 20 }}>
          <div>
            <span style={{ display: 'inline-block', backgroundColor: EV8NT_STATUS_TOKENS.softAccent, color: theme.accent, padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
              Verified Industry Establishment · No Native Ratings (BC02)
            </span>
            <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 700 }}>{businessName}</h1>
            <p style={{ margin: 0, color: theme.muted, fontSize: 14 }}>
              {services[0]?.city ?? 'India'} · Direct Enquiries Without Intermediary Commission
            </p>
          </div>
          <Link
            href="/"
            style={{ backgroundColor: theme.accent, color: '#FFFFFF', textDecoration: 'none', padding: '12px 18px', borderRadius: 10, fontWeight: 700, fontSize: 14 }}
          >
            Raise Direct Enquiry
          </Link>
        </div>

        <section style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>Published Service Listings</h2>
          {apiUnavailable ? (
            <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 20, color: theme.muted }}>
              Live API connection is currently offline. Start <code>@ev8nt/api</code> to hydrate real PostgreSQL service listings for <strong>{slug}</strong>.
            </div>
          ) : services.length === 0 ? (
            <div style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 20, color: theme.muted }}>
              No published service listings found yet for <strong>{slug}</strong>.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {services.map((svc) => (
                <article key={svc.serviceId} style={{ border: `1px solid ${theme.divider}`, borderRadius: 12, padding: 16 }}>
                  <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{svc.title}</h3>
                  <p style={{ margin: '0 0 8px', fontSize: 13, color: theme.muted }}>Category: {svc.category}</p>
                  <strong style={{ color: theme.accent, fontSize: 14 }}>
                    {formatPr01Display(svc.minCommercialValueInr, svc.pricingBasis)}
                  </strong>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
