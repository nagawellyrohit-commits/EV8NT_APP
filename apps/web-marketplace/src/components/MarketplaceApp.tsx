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
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Compass,
  Flower2,
  Heart,
  House,
  Lightbulb,
  MapPin,
  MessageSquareText,
  MessagesSquare,
  Moon,
  Music2,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Truck,
  UserCircle2,
  Users,
  Utensils,
  X,
} from 'lucide-react';

const CITIES = ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Pune', 'Goa', 'Hyderabad', 'Jaipur', 'Ahmedabad'];

const CATEGORIES = [
  { slug: 'venues', name: 'Venues', icon: Building2, tint: '#F0E3E8', darkTint: '#3A2832', color: '#833E60' },
  { slug: 'photography', name: 'Photography', icon: Camera, tint: '#EBF1ED', darkTint: '#253832', color: '#3B7469' },
  { slug: 'artists', name: 'Artists', icon: Music2, tint: '#F5EDE4', darkTint: '#3D2E25', color: '#9C4C32' },
  { slug: 'decor', name: 'Décor', icon: Flower2, tint: '#E8EFF7', darkTint: '#263242', color: '#305FA6' },
  { slug: 'catering', name: 'Catering', icon: Utensils, tint: '#F0E3E8', darkTint: '#3A2832', color: '#833E60' },
  { slug: 'av-lighting', name: 'AV & Lighting', icon: Lightbulb, tint: '#ECE8F7', darkTint: '#322B45', color: '#6548A4' },
  { slug: 'logistics', name: 'Logistics', icon: Truck, tint: '#EBF1ED', darkTint: '#253832', color: '#3B7469' },
  { slug: 'manpower', name: 'Hospitality', icon: Users, tint: '#F5EDE4', darkTint: '#3D2E25', color: '#9C4C32' },
];

interface DiscoveryItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  city: string;
  setting: string;
  minInr: number;
  basis: string;
  image: string;
  availability: string;
}

const CURATED_FALLBACK: DiscoveryItem[] = [
  {
    id: 'svc-1',
    slug: 'grand-meridian-ballroom',
    name: 'Grand Meridian Ballroom',
    category: 'venues',
    city: 'Mumbai',
    setting: 'Indoor · 350 Guests',
    minInr: 500000,
    basis: 'Event',
    image: '/images/meridian-hd.jpg',
    availability: 'On Request',
  },
  {
    id: 'svc-2',
    slug: 'the-ivory-pavilion',
    name: 'The Ivory Pavilion',
    category: 'decor',
    city: 'Mumbai',
    setting: 'Floral & Banquet · 450 Guests',
    minInr: 600000,
    basis: 'Event',
    image: '/images/venue-banquet-hd.jpg',
    availability: 'On Request',
  },
  {
    id: 'svc-3',
    slug: 'harbour-convention',
    name: 'Harbour Convention',
    category: 'venues',
    city: 'Mumbai',
    setting: 'Gala & Summits · 500 Guests',
    minInr: 400000,
    basis: 'Event',
    image: '/images/event_banner_hall.png',
    availability: 'Available',
  },
];

function pickBusinessImage(category: string, title: string, index: number): string {
  const lower = `${category} ${title}`.toLowerCase();
  if (lower.includes('floral') || lower.includes('decor') || lower.includes('décor') || lower.includes('stage')) {
    return '/images/venue-floral-hd.jpg';
  }
  if (lower.includes('ballroom') || lower.includes('pillarless')) {
    return '/images/meridian-hd.jpg';
  }
  if (lower.includes('cater') || lower.includes('gala') || lower.includes('banquet') || lower.includes('dining')) {
    return '/images/venue-banquet-hd.jpg';
  }
  if (lower.includes('convention') || lower.includes('summit') || lower.includes('conference')) {
    return '/images/event_banner_hall.png';
  }
  const pool = ['/images/meridian-hd.jpg', '/images/venue-banquet-hd.jpg', '/images/event_banner_hall.png', '/images/venue-floral-hd.jpg'];
  return pool[index % pool.length]!;
}

export function MarketplaceApp() {
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'saved' | 'enquiries' | 'chat' | 'workspace'>('home');
  const [selectedCity, setSelectedCity] = useState('Mumbai');
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [maxBudget, setMaxBudget] = useState<number>(1000000);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [palette, setPalette] = useState<PaletteName>('control');
  const [mode, setMode] = useState<ThemeMode>('light');
  const [profileOpen, setProfileOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [askInput, setAskInput] = useState('');
  const [askReply, setAskReply] = useState('');
  const [requirementOpen, setRequirementOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqMobile, setReqMobile] = useState('');
  const [reqGuests, setReqGuests] = useState('250');
  const [reqStatus, setReqStatus] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [liveServices, setLiveServices] = useState<DiscoveryItem[] | null>(null);

  const resolved = resolveTheme({ palette, mode });
  const c = resolved.colors;
  const isDark = mode === 'dark';
  const softSurface = isDark ? 'rgba(255,255,255,0.06)' : '#F5F2F4';
  const ctaBg = isDark ? EV8NT_PALETTES[palette].light.accent : c.accent;

  useEffect(() => {
    let active = true;
    fetchMarketplaceSearch({
      q: query.trim() || undefined,
      category: selectedCategory ?? undefined,
      maxBudgetInr: maxBudget,
    })
      .then((rows) => {
        if (!active) return;
        const mapped: DiscoveryItem[] = rows.map((r, idx) => ({
          id: r.serviceId,
          slug: r.slug,
          name: r.title && r.category !== 'venues' ? r.establishmentName : r.establishmentName,
          category: r.category,
          city: r.city ?? selectedCity,
          setting: r.title,
          minInr: r.minCommercialValueInr,
          basis: r.pricingBasis,
          image: pickBusinessImage(r.category, r.title, idx),
          availability: 'On Request',
        }));
        setLiveServices(mapped);
      })
      .catch(() => {
        if (!active) return;
        setLiveServices(null);
      });
    return () => {
      active = false;
    };
  }, [query, selectedCategory, maxBudget, selectedCity]);

  const visibleCategories = categoriesExpanded ? CATEGORIES : CATEGORIES.slice(0, 4);

  const filteredServices = useMemo(() => {
    const source = liveServices !== null && liveServices.length > 0 ? liveServices : CURATED_FALLBACK;
    return source.filter((s) => {
      if (selectedCategory && s.category !== selectedCategory) return false;
      if (s.minInr > maxBudget) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.setting.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [liveServices, selectedCategory, maxBudget, query]);

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleCompare = (id: string) =>
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev));

  const handleSubmitRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim() || !reqMobile.trim()) {
      setReqStatus('Please share your requirement title and mobile number.');
      return;
    }
    setReqBusy(true);
    setReqStatus('');
    try {
      const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      const normalized = reqMobile.trim().startsWith('+') ? reqMobile.trim() : `+91${reqMobile.replace(/\D/g, '')}`;
      const r = await fetch(`${base}/v1/requirements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creatorMobileE164: normalized,
          title: reqTitle.trim(),
          distributionMode: 'open',
          locationCity: selectedCity,
          indicativeBudgetInr: maxBudget,
          services: [{ categorySlug: selectedCategory ?? 'venues', notes: `Approx. ${reqGuests} guests` }],
        }),
      });
      if (!r.ok) throw new Error(`HTTP_${r.status}`);
      setReqTitle('');
      setReqStatus('Your requirement is live! Matching verified businesses will respond shortly.');
    } catch {
      setReqStatus('Unable to reach our server right now. Please try again in a moment.');
    } finally {
      setReqBusy(false);
    }
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = askInput.trim().toLowerCase();
    if (!q) return;
    if (q.includes('price') || q.includes('cost') || q.includes('subscription') || q.includes('plan')) {
      setAskReply(
        'Browsing EV8NT is free. Full business access, direct enquiries, and workspace tools start with an Annual Primary Subscription of ₹3,600 + 18% GST (₹4,248/year).',
      );
    } else if (q.includes('venue') || q.includes('ballroom')) {
      setAskReply(
        `We have verified venues in ${selectedCity} starting Above ₹4,00,000 / Event. Tap "Explore Venues" or use Filters to narrow by budget and guest capacity.`,
      );
    } else {
      setAskReply(
        `I can help you discover verified venues, photographers, artists, and décor partners in ${selectedCity}, compare indicative fees, or post a requirement.`,
      );
    }
  };

  return (
    <div
      style={
        {
          backgroundColor: c.canvas,
          color: c.text,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          '--ev8nt-accent': c.accent,
        } as React.CSSProperties
      }
    >
      {/* Signature EV8NT Header — Authentic Logo Left, Clean Circular Profile Right */}
      <header
        style={{
          backgroundColor: c.header,
          color: '#FFFFFF',
          height: 62,
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div className="ev8nt-header-inner">
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              setSelectedCategory(null);
            }}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            aria-label="EV8NT Home"
          >
            <img
              src="/images/ev8nt_logo_white.png"
              alt="EV8NT"
              style={{ height: 34, width: 'auto', display: 'block', objectFit: 'contain' }}
            />
          </button>

          {/* Subtle Desktop Navigation Links */}
          <div className="ev8nt-desktop-nav">
            {EV8NT_NAVIGATION.marketplaceTabs.slice(0, 5).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: active ? '#FFFFFF' : 'rgba(255,255,255,0.72)',
                    fontWeight: active ? 700 : 500,
                    fontSize: 13.5,
                    cursor: 'pointer',
                    padding: '6px 2px',
                    borderBottom: active ? '2px solid #E7A8C1' : '2px solid transparent',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
            <Link
              href="/workspace"
              style={{
                color: '#FFFFFF',
                textDecoration: 'none',
                backgroundColor: ctaBg,
                padding: '7px 14px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              My Workspace
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            aria-label="Account & Appearance"
            style={{
              background: 'none',
              border: 'none',
              padding: 2,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
            }}
          >
            <UserCircle2 size={28} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {/* Account & Theme Studio Popover */}
      {profileOpen && (
        <div
          className="ev8nt-modal-backdrop"
          onClick={() => setProfileOpen(false)}
          role="dialog"
          aria-label="Account and Appearance"
        >
          <div
            className="ev8nt-modal-card"
            style={{ backgroundColor: c.canvas, color: c.text, border: `1px solid ${c.divider}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 18 }}>Account &amp; Appearance</strong>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close"
                style={{ background: 'none', border: 'none', color: c.muted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: c.muted }}>
              Personalize your EV8NT experience with our curated palettes and display mode.
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => setMode('light')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1px solid ${mode === 'light' ? c.accent : c.divider}`,
                  background: mode === 'light' ? EV8NT_STATUS_TOKENS.softAccent : 'transparent',
                  color: mode === 'light' ? '#30272D' : c.text,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <Sun size={15} /> Light
              </button>
              <button
                type="button"
                onClick={() => setMode('dark')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1px solid ${mode === 'dark' ? c.accent : c.divider}`,
                  background: mode === 'dark' ? c.accent : 'transparent',
                  color: mode === 'dark' ? '#FFFFFF' : c.text,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <Moon size={15} /> Dark
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
              {(Object.keys(EV8NT_PALETTES) as PaletteName[]).map((p) => {
                const swatch = EV8NT_PALETTES[p].light.accent;
                const active = palette === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPalette(p)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 12px',
                      borderRadius: 999,
                      border: `1.5px solid ${active ? swatch : c.divider}`,
                      background: 'transparent',
                      color: c.text,
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: swatch }} />
                    {p[0]!.toUpperCase() + p.slice(1)}
                  </button>
                );
              })}
            </div>
            <Link
              href="/workspace"
              style={{
                display: 'block',
                textAlign: 'center',
                backgroundColor: c.accent,
                color: '#FFFFFF',
                textDecoration: 'none',
                padding: '12px 16px',
                borderRadius: 12,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              Open My Workspace
            </Link>
          </div>
        </div>
      )}

      {/* Ask EV8NT Consumer Assistant Modal */}
      {askOpen && (
        <div className="ev8nt-modal-backdrop" onClick={() => setAskOpen(false)} role="dialog" aria-label="Ask EV8NT">
          <div
            className="ev8nt-modal-card"
            style={{ backgroundColor: c.canvas, color: c.text, border: `1px solid ${c.divider}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color={c.accent} />
                <strong style={{ fontSize: 17 }}>Ask EV8NT</strong>
              </div>
              <button
                type="button"
                onClick={() => setAskOpen(false)}
                aria-label="Close"
                style={{ background: 'none', border: 'none', color: c.muted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13.5, color: c.muted, lineHeight: 1.5 }}>
              Ask about verified venues, photographers, indicative event budgets, or getting started in {selectedCity}.
            </p>
            <form onSubmit={handleAskSubmit} style={{ display: 'flex', gap: 8 }}>
              <input
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder="e.g. Venues in Mumbai for 300 guests"
                style={{
                  flex: 1,
                  padding: '11px 13px',
                  borderRadius: 10,
                  border: `1px solid ${c.divider}`,
                  backgroundColor: softSurface,
                  color: c.text,
                  fontSize: 13.5,
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                className="ev8nt-cta"
                style={{ backgroundColor: c.accent, color: '#FFFFFF', border: 'none', borderRadius: 10, padding: '0 16px', fontWeight: 700, cursor: 'pointer' }}
              >
                Ask
              </button>
            </form>
            {askReply && (
              <div
                style={{
                  marginTop: 14,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: isDark ? 'rgba(231,168,193,0.12)' : '#F8F1F4',
                  color: c.text,
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                {askReply}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Post a Requirement Consumer Modal */}
      {requirementOpen && (
        <div
          className="ev8nt-modal-backdrop"
          onClick={() => setRequirementOpen(false)}
          role="dialog"
          aria-label="Post a Requirement"
        >
          <div
            className="ev8nt-modal-card"
            style={{ backgroundColor: c.canvas, color: c.text, border: `1px solid ${c.divider}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 18 }}>Post a Requirement</strong>
              <button
                type="button"
                onClick={() => setRequirementOpen(false)}
                aria-label="Close"
                style={{ background: 'none', border: 'none', color: c.muted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: c.muted }}>
              Share your event needs once and receive responses from verified partners in {selectedCity}.
            </p>
            <form onSubmit={handleSubmitRequirement} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="Event title (e.g. Grand Wedding Reception)"
                style={{ padding: '11px 13px', borderRadius: 10, border: `1px solid ${c.divider}`, backgroundColor: softSurface, color: c.text, fontSize: 13.5 }}
              />
              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  value={reqGuests}
                  onChange={(e) => setReqGuests(e.target.value)}
                  placeholder="Approx. Guests"
                  style={{ width: 130, padding: '11px 13px', borderRadius: 10, border: `1px solid ${c.divider}`, backgroundColor: softSurface, color: c.text, fontSize: 13.5 }}
                />
                <input
                  value={reqMobile}
                  onChange={(e) => setReqMobile(e.target.value)}
                  placeholder="Mobile (+91)"
                  style={{ flex: 1, padding: '11px 13px', borderRadius: 10, border: `1px solid ${c.divider}`, backgroundColor: softSurface, color: c.text, fontSize: 13.5 }}
                />
              </div>
              <button
                type="submit"
                disabled={reqBusy}
                className="ev8nt-cta"
                style={{
                  marginTop: 4,
                  backgroundColor: c.accent,
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 12,
                  padding: '13px 16px',
                  fontWeight: 700,
                  fontSize: 14.5,
                  cursor: 'pointer',
                }}
              >
                {reqBusy ? 'Sharing...' : 'Share Requirement'}
              </button>
              {reqStatus && (
                <p style={{ margin: '4px 0 0', fontSize: 12.5, color: c.accent, fontWeight: 600 }}>{reqStatus}</p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="ev8nt-main-container">
            {/* Location Selector & Ask EV8NT Pill Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, position: 'relative' }}>
          <button
            type="button"
            onClick={() => setCityPickerOpen((o) => !o)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'none',
              border: 'none',
              padding: '4px 0',
              fontWeight: 700,
              fontSize: 16,
              color: c.text,
              cursor: 'pointer',
            }}
          >
            <MapPin size={19} strokeWidth={1.9} color={c.accent} />
            <span>{selectedCity}</span>
            <ChevronDown size={15} strokeWidth={2} color={c.text} />
          </button>

          {cityPickerOpen && (
            <div
              style={{
                position: 'absolute',
                top: 38,
                left: 0,
                backgroundColor: c.canvas,
                border: `1px solid ${c.divider}`,
                borderRadius: 14,
                padding: 8,
                boxShadow: '0 12px 30px rgba(48,33,41,0.14)',
                zIndex: 30,
                minWidth: 168,
              }}
            >
              {CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setSelectedCity(city);
                    setCityPickerOpen(false);
                  }}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    background: city === selectedCity ? softSurface : 'transparent',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 12px',
                    color: city === selectedCity ? c.accent : c.text,
                    fontWeight: city === selectedCity ? 700 : 500,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  {city}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setAskOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              border: `1px solid ${c.divider}`,
              background: c.canvas,
              color: c.accent,
              borderRadius: 999,
              padding: '8px 15px',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: '0 1px 4px rgba(48,33,41,0.06)',
            }}
          >
            <Sparkles size={15} strokeWidth={1.9} color={c.accent} />
            <span>Ask EV8NT</span>
          </button>
        </div>

        {(activeTab === 'home' || activeTab === 'explore') && (
          <>
            {/* Clean Soft-Tinted Search Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: softSurface,
                borderRadius: 14,
                padding: '10px 14px',
                marginBottom: 14,
              }}
            >
              <Search size={19} strokeWidth={1.85} color={c.muted} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find Event Services"
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: c.text,
                  fontSize: 14.5,
                }}
              />
              <button
                type="button"
                aria-label="Filter Options"
                onClick={() => setFiltersOpen((o) => !o)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 2,
                  cursor: 'pointer',
                  display: 'flex',
                  color: c.accent,
                }}
              >
                <SlidersHorizontal size={19} strokeWidth={1.9} />
              </button>
            </div>

            {/* Clean Collapsible Filter Bar (only visible when tapped) */}
            {filtersOpen && (
              <div
                style={{
                  border: `1px solid ${c.divider}`,
                  borderRadius: 14,
                  padding: '14px 16px',
                  marginBottom: 18,
                  backgroundColor: c.canvas,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
                  <span style={{ fontWeight: 600 }}>Indicative Budget Ceiling</span>
                  <strong style={{ color: c.accent }}>Up to ₹{maxBudget.toLocaleString('en-IN')}</strong>
                </div>
                <input
                  type="range"
                  className="ev8nt-slider"
                  min={150000}
                  max={1000000}
                  step={50000}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                />
              </div>
            )}

            {/* Signature Editorial Hero Banner (Only on Home) */}
            {activeTab === 'home' && !query.trim() && !selectedCategory && (
              <section className="ev8nt-hero">
                <img
                  src="/images/hero-indian-wedding.jpg"
                  alt="Luxury Indian Wedding Ballroom"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 58%', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(96deg, rgba(34,19,27,0.82) 0%, rgba(34,19,27,0.48) 52%, rgba(34,19,27,0.12) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: '24px 24px',
                  }}
                >
                  <h1 className="ev8nt-hero-title" style={{ color: '#FFFFFF', fontWeight: 700 }}>
                    Find Your Next Event Partner
                  </h1>
                  <div>
                    <button
                      type="button"
                      className="ev8nt-cta"
                      onClick={() => {
                        setSelectedCategory('venues');
                        setActiveTab('explore');
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        backgroundColor: '#FFFFFF',
                        color: '#30272D',
                        border: 'none',
                        borderRadius: 12,
                        padding: '11px 18px',
                        fontSize: 13.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                      }}
                    >
                      <span>Explore Venues</span>
                      <ArrowUpRight size={16} strokeWidth={2.2} color="#30272D" />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Explore Services — Expandable & Collapsible Soft-Tinted Category Icon Grid */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: '-0.01em' }}>Explore Services</h2>
              <button
                type="button"
                onClick={() => setCategoriesExpanded((e) => !e)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3,
                  background: 'none',
                  border: 'none',
                  color: c.accent,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  padding: '4px 0',
                }}
              >
                <span>{categoriesExpanded ? 'Show Less' : 'View All'}</span>
                {categoriesExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>

            <div className="ev8nt-cat-grid">
              {visibleCategories.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    className="ev8nt-cat-btn"
                    onClick={() => setSelectedCategory(active ? null : cat.slug)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 7,
                      padding: 2,
                      border: 'none',
                      background: 'transparent',
                      color: c.text,
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      className="ev8nt-cat-icon-box"
                      style={{
                        backgroundColor: isDark ? cat.darkTint : cat.tint,
                        boxShadow: active ? `0 0 0 2px ${c.accent}` : 'none',
                      }}
                    >
                      <Icon size={24} strokeWidth={1.75} color={isDark ? '#F8F1F5' : cat.color} />
                    </span>
                    <span style={{ fontSize: 12, fontWeight: active ? 700 : 500, color: active ? c.accent : c.text }}>
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Signature Full-Width Plum "Post a Requirement" Action Bar */}
            <button
              type="button"
              className="ev8nt-cta"
              onClick={() => {
                setReqStatus('');
                setRequirementOpen(true);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: ctaBg,
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 14,
                padding: '12px 18px',
                marginBottom: 16,
                cursor: 'pointer',
                boxShadow: '0 6px 16px rgba(131,62,96,0.18)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15.5, fontWeight: 700 }}>
                <ClipboardList size={21} strokeWidth={1.9} />
                <span>Post a Requirement</span>
              </span>
              <ArrowRight size={20} strokeWidth={2.2} />
            </button>

            {/* Discover Businesses — Rich Multimedia Photo Cards */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: '-0.01em' }}>
                {selectedCategory
                  ? `${CATEGORIES.find((x) => x.slug === selectedCategory)?.name ?? 'Services'} in ${selectedCity}`
                  : 'Discover Businesses'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null);
                  setActiveTab('explore');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  background: 'none',
                  border: 'none',
                  color: c.accent,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  padding: '4px 0',
                }}
              >
                <span>View All</span>
                <ChevronRight size={15} />
              </button>
            </div>

            {filteredServices.length === 0 ? (
              <div
                style={{
                  border: `1px solid ${c.divider}`,
                  borderRadius: 16,
                  padding: 28,
                  textAlign: 'center',
                  color: c.muted,
                  fontSize: 14,
                }}
              >
                No verified businesses match your current search. Try clearing a filter or raising your budget ceiling.
              </div>
            ) : (
              <div className="ev8nt-biz-list">
                {filteredServices.map((item) => {
                  const saved = savedIds.includes(item.id);
                  const compared = compareIds.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className="ev8nt-card ev8nt-biz-card"
                      style={{
                        border: `1px solid ${c.divider}`,
                        backgroundColor: c.canvas,
                      }}
                    >
                      <Link href={`/businesses/${item.slug}`} style={{ display: 'block', textDecoration: 'none' }}>
                        <img src={item.image} alt={item.name} className="ev8nt-biz-photo" />
                      </Link>
                      <div className="ev8nt-biz-content">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <Link
                            href={`/businesses/${item.slug}`}
                            style={{ color: c.text, textDecoration: 'none', flex: 1, minWidth: 0 }}
                          >
                            <h3 style={{ margin: '0 0 3px', fontSize: 15, fontWeight: 700, lineHeight: 1.25 }}>
                              {item.name}
                            </h3>
                            <p style={{ margin: 0, fontSize: 12, color: c.muted, lineHeight: 1.3 }}>
                              {item.city} · {item.setting}
                            </p>
                          </Link>
                          <button
                            type="button"
                            aria-label={`Save ${item.name}`}
                            onClick={() => toggleSave(item.id)}
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: '50%',
                              border: `1px solid ${c.divider}`,
                              backgroundColor: c.canvas,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <Heart size={16} strokeWidth={1.9} color={c.accent} fill={saved ? c.accent : 'none'} />
                          </button>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 10 }}>
                          <span style={{ color: c.muted, fontSize: 12.5, fontWeight: 600 }}>
                            {formatPr01Display(item.minInr, item.basis)}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {activeTab === 'explore' && (
                              <button
                                type="button"
                                onClick={() => toggleCompare(item.id)}
                                style={{
                                  border: `1px solid ${compared ? c.accent : c.divider}`,
                                  background: compared ? c.accent : 'transparent',
                                  color: compared ? '#FFFFFF' : c.muted,
                                  borderRadius: 999,
                                  padding: '3px 9px',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                {compared ? 'Added' : 'Compare'}
                              </button>
                            )}
                            <Link href={`/businesses/${item.slug}`} style={{ display: 'flex', color: c.accent }} aria-label={`View ${item.name}`}>
                              <ChevronRight size={18} strokeWidth={2.2} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'saved' && (
          <section>
            <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700 }}>Saved Businesses</h1>
            <p style={{ margin: '0 0 18px', fontSize: 13.5, color: c.muted }}>
              Your private shortlist of verified venues and event partners.
            </p>
            {savedIds.length === 0 ? (
              <div style={{ border: `1px solid ${c.divider}`, borderRadius: 16, padding: 28, textAlign: 'center', color: c.muted }}>
                Tap the heart icon on any business card to save it here for quick comparison.
              </div>
            ) : (
              <div className="ev8nt-biz-list">
                {filteredServices
                  .filter((s) => savedIds.includes(s.id))
                  .map((item) => (
                    <article key={item.id} className="ev8nt-card ev8nt-biz-card" style={{ border: `1px solid ${c.divider}` }}>
                      <img src={item.image} alt={item.name} className="ev8nt-biz-photo" />
                      <div className="ev8nt-biz-content">
                        <strong style={{ fontSize: 16 }}>{item.name}</strong>
                        <span style={{ fontSize: 12.5, color: c.muted }}>{item.city} · {formatPr01Display(item.minInr, item.basis)}</span>
                      </div>
                    </article>
                  ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'enquiries' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Your Enquiries</h1>
              <button
                type="button"
                className="ev8nt-cta"
                onClick={() => setRequirementOpen(true)}
                style={{ backgroundColor: c.accent, color: '#FFFFFF', border: 'none', borderRadius: 10, padding: '9px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                New Enquiry
              </button>
            </div>
            <div style={{ border: `1px solid ${c.divider}`, borderRadius: 16, padding: 18 }}>
              <strong style={{ fontSize: 16 }}>Corporate Annual Gala — {selectedCity}</strong>
              <p style={{ margin: '6px 0 10px', fontSize: 13.5, color: c.muted }}>Open · 6 Businesses Responded · 3 Active Threads</p>
              <div
                style={{
                  backgroundColor: isDark ? 'rgba(231,168,193,0.12)' : '#F8F1F4',
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 13,
                  color: c.text,
                }}
              >
                Upgrade to an Annual Subscription (₹3,600 + 18% GST) to view responding business identities and start private conversations.
              </div>
            </div>
          </section>
        )}

        {(activeTab === 'chat' || activeTab === 'workspace') && (
          <section style={{ border: `1px solid ${c.divider}`, borderRadius: 18, padding: 24 }}>
            <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700 }}>
              {activeTab === 'workspace' ? 'My Workspace' : 'Messages'}
            </h1>
            <p style={{ color: c.muted, fontSize: 14, lineHeight: 1.5, marginBottom: 18 }}>
              {activeTab === 'workspace'
                ? 'Manage your events, teams, guests, venue layouts, scanning, and business operations in one unified workspace.'
                : 'Connect directly with verified event partners and collaborate with your event teams in real time.'}
            </p>
            <Link
              href="/workspace"
              className="ev8nt-cta"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                backgroundColor: c.accent,
                color: '#FFFFFF',
                textDecoration: 'none',
                padding: '12px 20px',
                borderRadius: 12,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              <span>{activeTab === 'workspace' ? 'Enter My Workspace' : 'Open Workspace Inbox'}</span>
              <ArrowRight size={16} />
            </Link>
          </section>
        )}
      </main>

      {/* Signature 6-Tab Bottom Navigation Bar (Mobile & Tablet; Desktop uses Top Header Nav) */}
      <nav
        className="ev8nt-mobile-bottom-nav"
        aria-label="EV8NT Navigation"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 68,
          backgroundColor: c.canvas,
          borderTop: `1px solid ${c.divider}`,
          boxShadow: isDark ? 'none' : '0 -4px 18px rgba(48, 33, 41, 0.04)',
          gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1.18fr',
          alignItems: 'center',
          zIndex: 50,
        }}
      >
        {EV8NT_NAVIGATION.marketplaceTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isPinned = 'pinnedRight' in tab && tab.pinnedRight;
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
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                height: '100%',
                padding: '0 2px',
                background: 'none',
                border: 'none',
                borderLeft: isPinned ? `1px solid ${c.divider}` : 'none',
                color: isActive || isPinned ? c.accent : c.muted,
                fontWeight: isActive || isPinned ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    top: 0,
                    width: 28,
                    height: 3,
                    borderRadius: 999,
                    backgroundColor: c.accent,
                  }}
                />
              )}
              <Icon size={20} strokeWidth={1.85} />
              <span className="ev8nt-bottom-label">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
