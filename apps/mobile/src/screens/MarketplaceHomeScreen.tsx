import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Flower2,
  Heart,
  Lightbulb,
  MapPin,
  Music2,
  Search,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Users,
  Utensils,
  X,
} from 'lucide-react-native';
import { formatPr01Display } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient, type MobileServiceItem } from '../services/api-client';

const HERO_IMG = require('../../assets/images/hero-indian-wedding.jpg');
const MERIDIAN_IMG = require('../../assets/images/meridian-hd.jpg');
const BANQUET_IMG = require('../../assets/images/venue-banquet-hd.jpg');
const FLORAL_IMG = require('../../assets/images/venue-floral-hd.jpg');
const HALL_IMG = require('../../assets/images/event_banner_hall.png');

const CITIES = ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Pune', 'Goa', 'Hyderabad'];

const CATEGORIES = [
  { slug: 'venues', label: 'Venues', tint: '#F0E3E8', color: '#833E60', Icon: Building2 },
  { slug: 'photography', label: 'Photography', tint: '#EBF1ED', color: '#3B7469', Icon: Camera },
  { slug: 'artists', label: 'Artists', tint: '#F5EDE4', color: '#9C4C32', Icon: Music2 },
  { slug: 'decor', label: 'Décor', tint: '#E8EFF7', color: '#305FA6', Icon: Flower2 },
  { slug: 'catering', label: 'Catering', tint: '#F0E3E8', color: '#833E60', Icon: Utensils },
  { slug: 'av-lighting', label: 'AV & Light', tint: '#ECE8F7', color: '#6548A4', Icon: Lightbulb },
  { slug: 'logistics', label: 'Logistics', tint: '#EBF1ED', color: '#3B7469', Icon: Truck },
  { slug: 'manpower', label: 'Crew', tint: '#F5EDE4', color: '#9C4C32', Icon: Users },
];

const CURATED_FALLBACK: MobileServiceItem[] = [
  {
    serviceId: 'svc-1',
    establishmentId: 'est-1',
    establishmentName: 'Grand Meridian Ballroom',
    slug: 'grand-meridian-ballroom',
    city: 'Mumbai',
    category: 'venues',
    title: 'Indoor · 350 Guests',
    pr01Display: 'Above ₹5,00,000 / Event',
    minCommercialValueInr: 500000,
    pricingBasis: 'Event',
  },
  {
    serviceId: 'svc-2',
    establishmentId: 'est-2',
    establishmentName: 'The Ivory Pavilion',
    slug: 'the-ivory-pavilion',
    city: 'Mumbai',
    category: 'decor',
    title: 'Floral & Banquet · 450 Guests',
    pr01Display: 'Above ₹6,00,000 / Event',
    minCommercialValueInr: 600000,
    pricingBasis: 'Event',
  },
  {
    serviceId: 'svc-3',
    establishmentId: 'est-3',
    establishmentName: 'Harbour Convention',
    slug: 'harbour-convention',
    city: 'Mumbai',
    category: 'venues',
    title: 'Gala & Summits · 500 Guests',
    pr01Display: 'Above ₹4,00,000 / Event',
    minCommercialValueInr: 400000,
    pricingBasis: 'Event',
  },
];

function getBusinessPhoto(category: string, index: number) {
  const cat = category.toLowerCase();
  if (cat.includes('decor')) return FLORAL_IMG;
  if (cat.includes('cater')) return BANQUET_IMG;
  if (cat.includes('convention')) return HALL_IMG;
  const pool = [MERIDIAN_IMG, BANQUET_IMG, HALL_IMG, FLORAL_IMG];
  return pool[index % pool.length];
}

export function MarketplaceHomeScreen(props: {
  theme: ResolvedTheme;
  activeTab: 'home' | 'explore' | 'saved' | 'enquiries' | 'chat';
  onSelectTab?: (tab: 'home' | 'explore' | 'saved' | 'enquiries' | 'chat') => void;
  onOpenAuthCheckout: () => void;
}) {
  const { colors: c } = props.theme;
  const isDark = props.theme.mode === 'dark';
  const softSurface = isDark ? 'rgba(255,255,255,0.08)' : '#F5F2F4';

  const [city, setCity] = useState('Mumbai');
  const [cityModal, setCityModal] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [services, setServices] = useState<MobileServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reqModal, setReqModal] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqMobile, setReqMobile] = useState('');
  const [reqFeedback, setReqFeedback] = useState('');
  const [askModal, setAskModal] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    new Ev8ntMobileApiClient()
      .searchMarketplace({ q: query.trim() || undefined, category: selectedCat ?? undefined })
      .then((rows) => {
        if (!mounted) return;
        setServices(rows);
      })
      .catch(() => {
        if (!mounted) return;
        setServices([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [query, selectedCat]);

  const displayedServices = (services.length > 0 ? services : CURATED_FALLBACK).filter((s) => {
    if (selectedCat && s.category !== selectedCat) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        s.establishmentName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.city ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const submitRequirement = async () => {
    if (!reqTitle.trim() || !reqMobile.trim()) {
      setReqFeedback('Please enter an event title and mobile number.');
      return;
    }
    setReqFeedback('Your requirement has been shared with matching partners.');
    setReqTitle('');
  };

  if (props.activeTab === 'enquiries') {
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <Text style={[styles.h1, { color: c.text }]}>Your Enquiries</Text>
        <View style={[styles.infoCard, { borderColor: c.divider, backgroundColor: c.canvas }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Corporate Annual Gala — {city}</Text>
          <Text style={[styles.muted, { color: c.muted }]}>Open · 6 Businesses Responded · 3 Active Threads</Text>
          <Text style={[styles.softNote, { color: c.accent }]}>
            Upgrade to an Annual Subscription (₹3,600 + 18% GST) to view responding businesses and chat directly.
          </Text>
          <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onOpenAuthCheckout}>
            <Text style={styles.ctaText}>View Subscription Plans</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  if (props.activeTab === 'saved') {
    const savedList = displayedServices.filter((s) => savedIds.includes(s.serviceId));
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <Text style={[styles.h1, { color: c.text }]}>Saved Businesses</Text>
        {savedList.length === 0 ? (
          <Text style={[styles.muted, { color: c.muted }]}>
            Tap the heart icon on any venue or service card to build your private shortlist.
          </Text>
        ) : (
          savedList.map((s, idx) => (
            <View key={s.serviceId} style={[styles.bizCard, { borderColor: c.divider, backgroundColor: c.canvas }]}>
              <Image source={getBusinessPhoto(s.category, idx)} style={styles.bizPhoto} />
              <View style={styles.bizRight}>
                <Text style={[styles.bizTitle, { color: c.text }]}>{s.establishmentName}</Text>
                <Text style={[styles.bizSub, { color: c.muted }]}>{s.city ?? city}</Text>
                <Text style={[styles.bizPrice, { color: c.muted }]}>{formatPr01Display(s.minCommercialValueInr, s.pricingBasis)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    );
  }

  if (props.activeTab === 'chat') {
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <Text style={[styles.h1, { color: c.text }]}>Messages</Text>
        <View style={[styles.infoCard, { borderColor: c.divider, backgroundColor: c.canvas }]}>
          <Text style={[styles.muted, { color: c.muted }]}>
            Connect directly with verified event partners and collaborate with your teams in real time.
          </Text>
          <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onOpenAuthCheckout}>
            <Text style={styles.ctaText}>Sign In With Mobile</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const visibleCats = expanded ? CATEGORIES : CATEGORIES.slice(0, 4);

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      {/* City Picker & Ask EV8NT Pill */}
      <View style={styles.rowBetween}>
        <Pressable style={styles.cityBtn} onPress={() => setCityModal(true)}>
          <MapPin size={19} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.cityText, { color: c.text }]}>{city}</Text>
          <ChevronDown size={15} strokeWidth={2} color={c.text} />
        </Pressable>

        <Pressable
          onPress={() => setAskModal(true)}
          style={[styles.askPill, { borderColor: c.divider, backgroundColor: c.canvas }]}
        >
          <Sparkles size={15} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.askText, { color: c.accent }]}>Ask EV8NT</Text>
        </Pressable>
      </View>

      {/* Soft Search Bar */}
      <View style={[styles.searchBar, { backgroundColor: softSurface }]}>
        <Search size={19} strokeWidth={1.85} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Find Event Services"
          placeholderTextColor={c.muted}
          style={[styles.searchInput, { color: c.text }]}
        />
        <SlidersHorizontal size={18} strokeWidth={1.9} color={c.accent} />
      </View>

      {/* Signature Editorial Hero Banner */}
      {props.activeTab === 'home' && !query.trim() && !selectedCat && (
        <View style={styles.heroCard}>
          <Image source={HERO_IMG} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay}>
            <Text style={styles.heroTitle}>Find Your Next{'\n'}Event Partner</Text>
            <Pressable
              style={styles.heroCta}
              onPress={() => {
                setSelectedCat('venues');
                props.onSelectTab?.('explore');
              }}
            >
              <Text style={styles.heroCtaText}>Explore Venues</Text>
              <ArrowUpRight size={16} strokeWidth={2.2} color="#30272D" />
            </Pressable>
          </View>
        </View>
      )}

      {/* Expandable Services Icon Grid */}
      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Explore Services</Text>
        <Pressable style={styles.linkBtn} onPress={() => setExpanded((e) => !e)}>
          <Text style={[styles.linkText, { color: c.accent }]}>{expanded ? 'Show Less' : 'View All'}</Text>
          {expanded ? <ChevronUp size={15} color={c.accent} /> : <ChevronDown size={15} color={c.accent} />}
        </Pressable>
      </View>

      <View style={styles.catGrid}>
        {visibleCats.map((cat) => {
          const active = selectedCat === cat.slug;
          const IconComp = cat.Icon;
          return (
            <Pressable
              key={cat.slug}
              onPress={() => setSelectedCat(active ? null : cat.slug)}
              style={styles.catItem}
            >
              <View
                style={[
                  styles.catIconBox,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : cat.tint,
                    borderColor: active ? c.accent : 'transparent',
                    borderWidth: active ? 2 : 0,
                  },
                ]}
              >
                <IconComp size={24} strokeWidth={1.75} color={isDark ? '#F8F1F5' : cat.color} />
              </View>
              <Text
                numberOfLines={1}
                style={[styles.catLabel, { color: active ? c.accent : c.text, fontWeight: active ? '700' : '500' }]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Full-Width Plum "Post a Requirement" CTA Bar */}
      <Pressable
        style={[styles.reqBanner, { backgroundColor: isDark ? '#833E60' : c.accent }]}
        onPress={() => {
          setReqFeedback('');
          setReqModal(true);
        }}
      >
        <View style={styles.reqLeft}>
          <ClipboardList size={21} strokeWidth={1.9} color="#FFFFFF" />
          <Text style={styles.reqBannerText}>Post a Requirement</Text>
        </View>
        <ArrowRight size={20} strokeWidth={2.2} color="#FFFFFF" />
      </Pressable>

      {/* Discover Businesses Rich Multimedia Cards */}
      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Discover Businesses</Text>
        <Pressable
          style={styles.linkBtn}
          onPress={() => {
            setSelectedCat(null);
            props.onSelectTab?.('explore');
          }}
        >
          <Text style={[styles.linkText, { color: c.accent }]}>View All</Text>
          <ChevronRight size={15} color={c.accent} />
        </Pressable>
      </View>

      {loading && services.length === 0 ? (
        <ActivityIndicator color={c.accent} style={{ marginVertical: 16 }} />
      ) : (
        displayedServices.map((svc, idx) => {
          const isSaved = savedIds.includes(svc.serviceId);
          return (
            <View
              key={svc.serviceId}
              style={[styles.bizCard, { borderColor: c.divider, backgroundColor: c.canvas }]}
            >
              <Image source={getBusinessPhoto(svc.category, idx)} style={styles.bizPhoto} resizeMode="cover" />
              <View style={styles.bizRight}>
                <View style={styles.bizTopRow}>
                  <View style={{ flex: 1, paddingRight: 6 }}>
                    <Text numberOfLines={2} style={[styles.bizTitle, { color: c.text }]}>
                      {svc.establishmentName}
                    </Text>
                    <Text numberOfLines={1} style={[styles.bizSub, { color: c.muted }]}>
                      {svc.city ?? city} · {svc.title}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => toggleSave(svc.serviceId)}
                    style={[styles.heartBtn, { borderColor: c.divider, backgroundColor: c.canvas }]}
                  >
                    <Heart size={16} strokeWidth={1.9} color={c.accent} fill={isSaved ? c.accent : 'none'} />
                  </Pressable>
                </View>

                <View style={styles.bizBottomRow}>
                  <Text style={[styles.bizPrice, { color: c.muted }]}>
                    {formatPr01Display(svc.minCommercialValueInr, svc.pricingBasis)}
                  </Text>
                  <ChevronRight size={18} strokeWidth={2.2} color={c.accent} />
                </View>
              </View>
            </View>
          );
        })
      )}

      {/* City Picker Modal */}
      <Modal visible={cityModal} transparent animationType="fade" onRequestClose={() => setCityModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCityModal(false)}>
          <View style={[styles.modalCard, { backgroundColor: c.canvas, borderColor: c.divider }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Select City</Text>
            {CITIES.map((ct) => (
              <Pressable
                key={ct}
                onPress={() => {
                  setCity(ct);
                  setCityModal(false);
                }}
                style={{ paddingVertical: 10 }}
              >
                <Text style={{ fontSize: 15, color: ct === city ? c.accent : c.text, fontWeight: ct === city ? '700' : '500' }}>
                  {ct}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Ask EV8NT Sheet */}
      <Modal visible={askModal} transparent animationType="fade" onRequestClose={() => setAskModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAskModal(false)}>
          <View style={[styles.modalCard, { backgroundColor: c.canvas, borderColor: c.divider }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Ask EV8NT</Text>
              <Pressable onPress={() => setAskModal(false)}>
                <X size={20} color={c.muted} />
              </Pressable>
            </View>
            <Text style={[styles.muted, { color: c.muted }]}>
              Discover verified venues, photographers, artists, and décor partners in {city}, compare indicative fees, or post a requirement.
            </Text>
          </View>
        </Pressable>
      </Modal>

      {/* Post a Requirement Modal */}
      <Modal visible={reqModal} transparent animationType="fade" onRequestClose={() => setReqModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setReqModal(false)}>
          <View style={[styles.modalCard, { backgroundColor: c.canvas, borderColor: c.divider }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Post a Requirement</Text>
              <Pressable onPress={() => setReqModal(false)}>
                <X size={20} color={c.muted} />
              </Pressable>
            </View>
            <TextInput
              value={reqTitle}
              onChangeText={setReqTitle}
              placeholder="Event title (e.g. Grand Wedding Reception)"
              placeholderTextColor={c.muted}
              style={[styles.modalInput, { borderColor: c.divider, color: c.text, backgroundColor: softSurface }]}
            />
            <TextInput
              value={reqMobile}
              onChangeText={setReqMobile}
              placeholder="Mobile number (+91)"
              placeholderTextColor={c.muted}
              style={[styles.modalInput, { borderColor: c.divider, color: c.text, backgroundColor: softSurface }]}
            />
            <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={submitRequirement}>
              <Text style={styles.ctaText}>Share Requirement</Text>
            </Pressable>
            {Boolean(reqFeedback) && <Text style={{ color: c.accent, fontSize: 12.5, fontWeight: '600' }}>{reqFeedback}</Text>}
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 18, gap: 14, paddingBottom: 32 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cityBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  cityText: { fontSize: 16, fontWeight: '700' },
  askPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  askText: { fontSize: 13, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  searchInput: { flex: 1, fontSize: 14.5, paddingVertical: 0 },
  heroCard: {
    height: 196,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(34,19,27,0.52)',
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  heroTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '700', lineHeight: 31 },
  heroCta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  heroCtaText: { color: '#30272D', fontSize: 13.5, fontWeight: '700' },
  sectionTitle: { fontSize: 18.5, fontWeight: '700' },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  linkText: { fontSize: 13, fontWeight: '600' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  catItem: { width: '23%', alignItems: 'center', gap: 6 },
  catIconBox: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: { fontSize: 12 },
  reqBanner: {
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reqLeft: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  reqBannerText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '700' },
  bizCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    padding: 10,
    gap: 12,
  },
  bizPhoto: { width: 122, height: 100, borderRadius: 12 },
  bizRight: { flex: 1, justifyContent: 'space-between' },
  bizTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bizBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bizTitle: { fontSize: 16, fontWeight: '700', lineHeight: 20 },
  bizSub: { fontSize: 12, marginTop: 2 },
  bizPrice: { fontSize: 12.5, fontWeight: '600' },
  heartBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  h1: { fontSize: 22, fontWeight: '700' },
  infoCard: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 13, lineHeight: 18 },
  softNote: { fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  cta: { paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(32,20,26,0.52)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
});
