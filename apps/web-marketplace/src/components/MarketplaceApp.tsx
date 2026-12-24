'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  EV8NT_NAVIGATION,
  EV8NT_PALETTES,
  EV8NT_STATUS_TOKENS,
  resolveTheme,
  type PaletteName,
  type ThemeMode,
} from '@ev8nt/design-tokens';
import { formatPr01Display } from '@ev8nt/contracts';
import { fetchMarketplaceSearch } from '../lib/api';
import {
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Flower2,
  Heart,
  House,
  MapPin,
  MessageSquareText,
  MessagesSquare,
  Music2,
  Search,
  SlidersHorizontal,
  Sparkles,
  BriefcaseBusiness,
  Utensils,
  Lightbulb,
  Truck,
  Users,
} from 'lucide-react';

const CATEGORIES = [
  { slug: 'venues', name: 'Venues', icon: Building2, tint: '#F0E3E8', color: '#833E60' },
  { slug: 'photography', name: 'Photography', icon: Camera, tint: '#E9F2EC', color: '#3B7469' },
  { slug: 'artists', name: 'Artists', icon: Music2, tint: '#F5EDE4', color: '#9C4C32' },
  { slug: 'decor', name: 'Décor', icon: Flower2, tint: '#E8EFF7', color: '#305FA6' },
  { slug: 'catering', name: 'Catering', icon: Utensils, tint: '#F0E3E8', color: '#833E60' },
  { slug: 'av-lighting', name: 'AV & Lighting', icon: Lightbulb, tint: '#ECE8F7', color: '#6548A4' },
  { slug: 'logistics', name: 'Logistics', icon: Truck, tint: '#E9F2EC', color: '#3B7469' },
  { slug: 'manpower', name: 'Hospitality Crew', icon: Users, tint: '#F5EDE4', color: '#9C4C32' },
];

const VERIFIED_SERVICES = [
  { id: 'svc-1', slug: 'grand-meridian-ballroom', name: 'Grand Meridian Ballroom', category: 'venues', city: 'Mumbai', setting: 'Indoor · 350 Guests', minInr: 500000, basis: 'Event', availability: 'On Request' },
  { id: 'svc-2', slug: 'ivory-pavilion', name: 'The Ivory Pavilion', category: 'venues', city: 'Mumbai', setting: 'Indoor · 450 Guests', minInr: 600000, basis: 'Event', availability: 'On Request' },
  { id: 'svc-3', slug: 'lumina-frames', name: 'Lumina Editorial Studio', category: 'photography', city: 'Mumbai', setting: 'Destination & Corporate', minInr: 150000, basis: 'Day', availability: 'Available Q1' },
  { id: 'svc-4', slug: 'atelier-flora', name: 'Atelier Flora Spatial Design', category: 'decor', city: 'Pune', setting: 'Bespoke Installations', minInr: 350000, basis: 'Event', availability: 'On Request' },
];

export function MarketplaceApp() {
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'saved' | 'enquiries' | 'chat' | 'workspace'>('home');
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [maxBudget, setMaxBudget] = useState<number>(1000000);
  const [savedIds, setSavedIds] = useState<string[]>(['svc-1']);
  const [compareIds, setCompareIds] = useState<string[]>(['svc-1', 'svc-2']);
  const [palette, setPalette] = useState<PaletteName>('control');
  const [mode, setMode] = useState<ThemeMode>('light');
  const [askOpen, setAskOpen] = useState(false);
  const [liveServices, setLiveServices] = useState<typeof VERIFIED_SERVICES | null>(null);
  const [dataSourceState, setDataSourceState] = useState<'loading' | 'live' | 'preview'>('loading');
  const [reqTitle, setReqTitle] = useState('');
  const [reqMobile, setReqMobile] = useState('+919820055555');
  const [reqStatus, setReqStatus] = useState<string>('');

  const handleSubmitRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    setReqStatus('Submitting open multi-vendor requirement to PostgreSQL 16...');
    try {
      const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      const r = await fetch(`${base}/v1/requirements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creatorMobileE164: reqMobile,
          title: reqTitle.trim(),
          distributionMode: 'open',
          locationCity: 'Mumbai',
          indicativeBudgetInr: maxBudget,
          services: [{ categorySlug: selectedCategory ?? 'venues' }],
        }),
      });
      if (!r.ok) throw new Error(`HTTP_${r.status}`);
      const created = (await r.json()) as { id: string };
      setReqTitle('');
      setReqStatus(`Requirement published (ID: ${created.id.slice(0, 8)}). Visitor masking active (ENQ-04/05).`);
    } catch (err) {
      setReqStatus(`Submission error: ${String(err)}`);
    }
  };

  useEffect(() => {
    let active = true;
    setDataSourceState('loading');
    fetchMarketplaceSearch({
      q: query.trim() || undefined,
      category: selectedCategory ?? undefined,
      maxBudgetInr: maxBudget,
    })
      .then((rows) => {
        if (!active) return;
        setLiveServices(
          rows.map((r) => ({
            id: r.serviceId,
            slug: r.slug,
            name: r.establishmentName,
            category: r.category,
            city: r.city ?? 'India',
            setting: r.title,
            minInr: r.minCommercialValueInr,
            basis: r.pricingBasis,
            availability: 'Verified Live',
          })),
        );
        setDataSourceState('live');
      })
      .catch(() => {
        if (!active) return;
        setLiveServices(null);
        setDataSourceState('preview');
      });
    return () => {
      active = false;
    };
  }, [query, selectedCategory, maxBudget]);

  const resolved = resolveTheme({ palette, mode });
  const c = resolved.colors;

  const visibleCategories = categoriesExpanded ? CATEGORIES : CATEGORIES.slice(0, 4);

  const filteredServices = useMemo(() => {
    if (liveServices !== null) return liveServices;
    return VERIFIED_SERVICES.filter((s) => {
      if (selectedCategory && s.category !== selectedCategory) return false;
      if (s.minInr > maxBudget) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q) || s.category.includes(q);
      }
      return true;
    });
  }, [liveServices, selectedCategory, maxBudget, query]);

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleCompare = (id: string) =>
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev));

  return (
    <div style={{ backgroundColor: c.canvas, color: c.text, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Editorial Top Header */}
      <header style={{ backgroundColor: c.header, color: '#FFFFFF', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <strong style={{ fontSize: 22, letterSpacing: '0.04em' }}>EV8NT</strong>
          <span style={{ fontSize: 12, color: '#E7A8C1', opacity: 0.9 }}>Public Home · No Mandatory Login</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select
            aria-label="Theme Palette"
            value={palette}
            onChange={(e) => setPalette(e.target.value as PaletteName)}
            style={{ background: 'rgba(255,255,255,0.12)', color: '#FFF', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '6px 10px', fontSize: 12 }}
          >
            {Object.keys(EV8NT_PALETTES).map((p) => (
              <option key={p} value={p} style={{ color: '#222' }}>{p[0]!.toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))}
            style={{ background: 'rgba(255,255,255,0.12)', color: '#FFF', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '6px 10px', fontSize: 12, cursor: 'pointer' }}
          >
            {mode === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, maxWidth: 920, width: '100%', margin: '0 auto', padding: '20px 20px 100px', boxSizing: 'border-box' }}>
        {/* Location & Contextual Ask EV8NT Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 16 }}>
            <MapPin size={18} strokeWidth={1.85} color={c.accent} />
            <span>Mumbai</span>
          </div>
          <button
            type="button"
            onClick={() => setAskOpen((o) => !o)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, border: `1px solid ${c.divider}`, background: c.canvas, color: c.accent, borderRadius: 999, padding: '8px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', minHeight: 44 }}
          >
            <Sparkles size={15} strokeWidth={1.85} />
            Ask EV8NT
          </button>
        </div>

        {askOpen && (
          <section style={{ border: `1px solid ${c.divider}`, backgroundColor: EV8NT_STATUS_TOKENS.softAccent, color: '#30272D', borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <strong style={{ fontSize: 14 }}>Ask EV8NT (Contextual Read-Only Assistant · ADM-08)</strong>
            <p style={{ margin: '6px 0 0', fontSize: 13 }}>
              Public discovery mode active. Ask about EV8NT categories, PR01 minimum commercial values, or Primary Subscription (₹3,600 + 18% GST = ₹4,248/yr). Zero autonomous writes; zero PII/OTP requested.
            </p>
          </section>
        )}

        {activeTab === 'home' || activeTab === 'explore' ? (
          <>
            {/* Search Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${c.divider}`, borderRadius: 12, padding: '10px 14px', marginBottom: 18 }}>
              <Search size={18} strokeWidth={1.85} color={c.muted} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find Event Services (English natural-language or category)"
                style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: c.text, fontSize: 14, fontFamily: 'inherit' }}
              />
              <SlidersHorizontal size={18} strokeWidth={1.85} color={c.accent} />
            </div>

            {/* Expandable & Collapsible Category Icons (Approved BC01 Behaviour) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Explore Services</h2>
              <button
                type="button"
                onClick={() => setCategoriesExpanded((e) => !e)}
                style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: c.accent, fontWeight: 700, fontSize: 13, cursor: 'pointer', minHeight: 44 }}
              >
                {categoriesExpanded ? 'Show Less' : 'View All'}
                {categoriesExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
              {visibleCategories.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setSelectedCategory(active ? null : cat.slug)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      padding: 10,
                      borderRadius: 12,
                      border: active ? `1.5px solid ${c.accent}` : `1px solid transparent`,
                      background: 'transparent',
                      color: c.text,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ width: 50, height: 50, borderRadius: 14, backgroundColor: cat.tint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={22} strokeWidth={1.85} color={cat.color} />
                    </span>
                    <span style={{ fontSize: 12, fontWeight: active ? 700 : 500 }}>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Budget Filter (PR01 Minimum Commercial Value) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, fontSize: 13, color: c.muted }}>
              <span>Indicative Minimum Value Filter (PR01): Up to ₹{maxBudget.toLocaleString('en-IN')}</span>
              <input type="range" min={150000} max={1000000} step={50000} value={maxBudget} onChange={(e) => setMaxBudget(Number(e.target.value))} />
            </div>

            {/* Organic Discovery Results */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Discover Businesses ({filteredServices.length})</h2>
              <span style={{ fontSize: 11.5, color: c.muted }}>
                {dataSourceState === 'live'
                  ? 'Live PostgreSQL API'
                  : dataSourceState === 'loading'
                    ? 'Querying API...'
                    : 'Offline Preview Catalogue'}
              </span>
            </div>
            {filteredServices.length === 0 ? (
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 24, textAlign: 'center', color: c.muted }}>
                No verified businesses match your current filters. Broaden budget or category criteria.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                {filteredServices.map((item) => {
                  const saved = savedIds.includes(item.id);
                  const compared = compareIds.includes(item.id);
                  return (
                    <article key={item.id} style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <Link href={`/businesses/${item.slug}`} style={{ color: c.text, textDecoration: 'none' }}>
                            <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700 }}>{item.name}</h3>
                          </Link>
                          <p style={{ margin: 0, fontSize: 12.5, color: c.muted }}>{item.city} · {item.setting}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Save ${item.name}`}
                          onClick={() => toggleSave(item.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6 }}
                        >
                          <Heart size={20} strokeWidth={1.85} color={c.accent} fill={saved ? c.accent : 'none'} />
                        </button>
                      </div>
                      <p style={{ margin: '10px 0 8px', fontWeight: 700, color: c.accent, fontSize: 14 }}>
                        {formatPr01Display(item.minInr, item.basis)}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: c.muted }}>
                        <span>Availability: {item.availability}</span>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          style={{ border: `1px solid ${c.divider}`, borderRadius: 99, padding: '4px 10px', background: compared ? c.accent : 'transparent', color: compared ? '#FFF' : c.text, fontSize: 11.5, cursor: 'pointer' }}
                        >
                          {compared ? 'Comparing ✓' : 'Compare'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : activeTab === 'enquiries' ? (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Your Enquiries (Visitor Count-Only Gate · ENQ-04/05)</h1>
            <form onSubmit={handleSubmitRequirement} style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <strong style={{ fontSize: 15 }}>Post a New Public Requirement (No Mandatory Login)</strong>
              <input
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="e.g. Corporate Annual Gala — 350 Guests Mumbai"
                style={{ padding: '10px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}
              />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  value={reqMobile}
                  onChange={(e) => setReqMobile(e.target.value)}
                  placeholder="+91 Mobile"
                  style={{ flex: 1, minWidth: 180, padding: '10px 12px', borderRadius: 8, border: `1px solid ${c.divider}`, background: c.canvas, color: c.text }}
                />
                <button type="submit" style={{ background: c.accent, color: '#FFF', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }}>
                  Publish Requirement
                </button>
              </div>
              {reqStatus && <span style={{ fontSize: 12.5, color: c.accent, fontWeight: 600 }}>{reqStatus}</span>}
            </form>
            <div style={{ border: `1px solid ${c.divider}`, borderRadius: 12, padding: 16 }}>
              <strong>Corporate Annual Gala — Mumbai</strong>
              <p style={{ margin: '6px 0', fontSize: 13, color: c.muted }}>Status: Open · 6 Businesses Responded · 3 Active Threads</p>
              <p style={{ margin: 0, fontSize: 12.5, color: c.accent, fontWeight: 700 }}>
                Respondent identities & messages stay protected until active Primary Subscription (₹3,600 + 18% GST = ₹4,248/yr via UPI QR).
              </p>
            </div>
          </section>
        ) : activeTab === 'saved' ? (
          <section>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>Saved Shortlist ({savedIds.length}) & Compare ({compareIds.length})</h1>
            <p style={{ color: c.muted, fontSize: 13 }}>Private personal shortlist. Public attributes only; never final quotations.</p>
          </section>
        ) : (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 14, padding: 20 }}>
            <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700 }}>
              {activeTab === 'workspace' ? 'My Workspace (Active PS Required)' : 'Contextual Chat (Active PS & Accepted Contact Required)'}
            </h1>
            <p style={{ color: c.muted, fontSize: 13.5, marginBottom: 16 }}>
              Requires verified mobile OTP identity, personal acceptance of current Legal Terms (LBS-R04), and active Primary Subscription (₹4,248/yr via UPI QR).
            </p>
            {activeTab === 'workspace' && (
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link
                  href="/workspace"
                  style={{ backgroundColor: c.accent, color: '#FFFFFF', textDecoration: 'none', padding: '12px 18px', borderRadius: 10, fontWeight: 700, fontSize: 13.5 }}
                >
                  Open Interactive Workspace Preview (Dev Subscriber) →
                </Link>
                <Link
                  href="/g/demo-guest-pass-riya"
                  style={{ border: `1px solid ${c.divider}`, color: c.text, textDecoration: 'none', padding: '12px 18px', borderRadius: 10, fontWeight: 600, fontSize: 13.5 }}
                >
                  Open Zero-Install Guest Companion Demo →
                </Link>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Permanent 6-Tab Bottom Navigation Bar (DEC-01 Approved) */}
      <nav
        aria-label="EV8NT Marketplace Bottom Bar"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 74,
          backgroundColor: c.canvas,
          borderTop: `1px solid ${c.divider}`,
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          alignItems: 'center',
        }}
      >
        {EV8NT_NAVIGATION.marketplaceTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon =
            tab.id === 'home'
              ? House
              : tab.id === 'explore'
                ? Compass
                : tab.id === 'saved'
                  ? Heart
                  : tab.id === 'enquiries'
                    ? MessageSquareText
                    : tab.id === 'chat'
                      ? MessagesSquare
                      : BriefcaseBusiness;
          const isPinned = 'pinnedRight' in tab && tab.pinnedRight;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                height: '100%',
                background: 'none',
                border: 'none',
                borderLeft: isPinned ? `1px solid ${c.divider}` : 'none',
                color: isActive || isPinned ? c.accent : c.muted,
                fontSize: 11.5,
                fontWeight: isActive || isPinned ? 700 : 500,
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
