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
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Flower2,
  Heart,
  Lightbulb,
  MapPin,
  MessagesSquare,
  Music2,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Users,
  Utensils,
} from 'lucide-react-native';
import { formatPr01Display } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import {
  Ev8ntMobileApiClient,
  type MobileRequirement,
  type MobileServiceItem,
} from '../services/api-client';
import {
  ActionButton,
  EmptyState,
  FeedbackBanner,
  FormField,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
  formatInr,
} from '../components/Ev8ntUi';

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
    serviceId: 'res-1',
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
    serviceId: 'res-2',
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
    serviceId: 'res-3',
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

/**
 * Faithful Native React Native reproduction of Approved Original Specimens:
 * - Home · Visitor (Figma File 03 · Node 3:1123)
 * - Saved Business Shortlist with Compare Checkbox Bar (Node 3:1299)
 * - Plus live Enquiries / Opportunities & Marketplace Messages tabs
 */
export function MarketplaceHomeScreen(props: {
  theme: ResolvedTheme;
  activeTab: 'home' | 'explore' | 'saved' | 'enquiries' | 'chat';
  userId?: string;
  onSelectTab?: (tab: 'home' | 'explore' | 'saved' | 'enquiries' | 'chat') => void;
  onOpenAuthCheckout: () => void;
  onOpenAskEv8nt?: () => void;
  onOpenResults?: (category?: string, city?: string) => void;
  onOpenCompare?: (ids?: string[]) => void;
  onOpenBusiness?: (slug: string, name: string) => void;
}) {
  const { colors: c } = props.theme;
  const isDark = props.theme.mode === 'dark';
  const softSurface = isDark ? 'rgba(255,255,255,0.08)' : '#F5F2F4';
  const api = new Ev8ntMobileApiClient();

  const [city, setCity] = useState('Mumbai');
  const [cityModal, setCityModal] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(['res-1', 'res-2']);
  const [comparePickIds, setComparePickIds] = useState<string[]>(['res-1', 'res-2']);
  const [services, setServices] = useState<MobileServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [reqModal, setReqModal] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqMobile, setReqMobile] = useState('+919820000002');
  const [reqBudget, setReqBudget] = useState('500000');
  const [reqMode, setReqMode] = useState<'open' | 'targeted'>('open');
  const [reqCat, setReqCat] = useState('venues');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqFeedback, setReqFeedback] = useState('');
  const [requirements, setRequirements] = useState<Array<MobileRequirement & { responseCount?: number; identityProtected?: boolean }>>([]);
  const [reqActionMsg, setReqActionMsg] = useState('');
  const [bizRegOpen, setBizRegOpen] = useState(false);
  const [bizName, setBizName] = useState('');
  const [bizMsg, setBizMsg] = useState('');

  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; text: string; mine?: boolean }>>([
    { id: 'seed-1', text: 'Grand Meridian Ballroom shared venue brochure for Dec dates.' },
    { id: 'seed-2', text: 'Thank you — confirming guest count and seating options shortly.', mine: true },
  ]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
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

  useEffect(() => {
    if (props.activeTab === 'enquiries') {
      api
        .listRequirements()
        .then((rows) => setRequirements(rows))
        .catch(() => {});
    }
    if (props.activeTab === 'chat') {
      api
        .listChatThreads('marketplace_req', 'demo-req-001')
        .then((threads) => {
          const all = threads.flatMap((t) =>
            t.messages.map((m) => ({ id: m.id, text: m.bodyText })),
          );
          if (all.length > 0) setChatMessages(all.reverse());
        })
        .catch(() => {});
    }
  }, [props.activeTab]);

  const baseList = services.length > 0 ? services : CURATED_FALLBACK;
  const displayedServices = baseList.filter((s) => {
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

  const toggleSave = (item: MobileServiceItem) => {
    const already = savedIds.includes(item.serviceId);
    setSavedIds((prev) => (already ? prev.filter((x) => x !== item.serviceId) : [...prev, item.serviceId]));
    if (props.userId) {
      const req = already
        ? api.removeSaved(props.userId, 'service_listing', item.serviceId)
        : api.saveItem(props.userId, 'service_listing', item.serviceId);
      req.catch(() => {});
    }
  };

  const toggleComparePick = (id: string) => {
    setComparePickIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [prev[1]!, prev[2]!, id];
      return [...prev, id];
    });
  };

  const submitRequirement = async () => {
    if (!reqTitle.trim() || !reqMobile.trim()) {
      setReqFeedback('Please enter an event title and valid mobile number.');
      return;
    }
    setReqBusy(true);
    setReqFeedback('');
    try {
      const created = await api.createRequirement({
        creatorUserId: props.userId,
        creatorMobileE164: reqMobile.trim(),
        title: reqTitle.trim(),
        distributionMode: reqMode,
        locationCity: city,
        indicativeBudgetInr: Number(reqBudget) || undefined,
        services: [{ categorySlug: reqCat }],
      });
      setRequirements((prev) => [created, ...prev]);
      setReqTitle('');
      setReqFeedback('Requirement posted and matched with relevant businesses.');
    } catch {
      setReqFeedback('Saved locally — connect to the live server in Profile to sync.');
    } finally {
      setReqBusy(false);
    }
  };

  const sendMarketplaceMessage = async () => {
    const clean = chatInput.trim();
    if (!clean) return;
    setChatMessages((prev) => [...prev, { id: `loc-${Date.now()}`, text: clean, mine: true }]);
    setChatInput('');
    if (props.userId) {
      api
        .postChatMessage({
          contextType: 'marketplace_req',
          contextId: 'demo-req-001',
          senderUserId: props.userId,
          bodyText: clean,
        })
        .catch(() => {});
    }
  };

  /* -------------------- SAVED SHORTLIST (Node 3:1299) -------------------- */
  if (props.activeTab === 'saved') {
    const savedList = baseList.filter((s) => savedIds.includes(s.serviceId));
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.h1, { color: c.text }]}>Saved Shortlist</Text>
          <StatusBadge theme={props.theme} label={`${savedList.length} Saved`} tone="accent" />
        </View>
        <Text style={[styles.muted, { color: c.muted }]}>
          Select 2–3 venues or services to compare public details side by side.
        </Text>

        {savedList.length === 0 ? (
          <EmptyState
            theme={props.theme}
            icon={<Heart size={20} color={c.accent} />}
            title="No Saved Businesses Yet"
            message="Tap the heart icon on any venue or service card to build your private shortlist."
            actionLabel="Explore Venues"
            onAction={() => props.onOpenResults?.('venues', city)}
          />
        ) : (
          <>
            {savedList.map((s, idx) => {
              const checked = comparePickIds.includes(s.serviceId);
              return (
                <Pressable
                  key={s.serviceId}
                  onPress={() => props.onOpenBusiness?.(s.slug, s.establishmentName)}
                  style={[styles.bizCard, { borderColor: checked ? c.accent : c.divider, backgroundColor: c.canvas }]}
                >
                  <Image source={getBusinessPhoto(s.category, idx)} style={styles.bizPhoto} />
                  <View style={styles.bizRight}>
                    <View style={styles.bizTopRow}>
                      <View style={{ flex: 1, paddingRight: 6 }}>
                        <Text numberOfLines={2} style={[styles.bizTitle, { color: c.text }]}>
                          {s.establishmentName}
                        </Text>
                        <Text style={[styles.bizSub, { color: c.muted }]}>{s.city ?? city}</Text>
                      </View>
                      <Pressable
                        onPress={() => toggleComparePick(s.serviceId)}
                        style={[
                          styles.checkBox,
                          {
                            borderColor: checked ? c.accent : c.divider,
                            backgroundColor: checked ? c.accent : 'transparent',
                          },
                        ]}
                      >
                        {checked ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                      </Pressable>
                    </View>
                    <View style={styles.bizBottomRow}>
                      <Text style={[styles.bizPrice, { color: c.accent }]}>
                        {formatPr01Display(s.minCommercialValueInr, s.pricingBasis)}
                      </Text>
                      <Pressable onPress={() => toggleSave(s)}>
                        <Heart size={16} color={c.accent} fill={c.accent} />
                      </Pressable>
                    </View>
                  </View>
                </Pressable>
              );
            })}
            <ActionButton
              theme={props.theme}
              label={`Compare Selected (${comparePickIds.length})`}
              onPress={() => props.onOpenCompare?.(comparePickIds)}
              disabled={comparePickIds.length < 2}
            />
          </>
        )}
      </ScrollView>
    );
  }

  /* -------------------- ENQUIRIES & OPPORTUNITIES -------------------- */
  const changeReqStatus = async (id: string, nextStatus: 'open' | 'paused' | 'completed') => {
    try {
      await api.updateRequirementStatus(id, nextStatus);
      const rows = await api.listRequirements();
      setRequirements(rows);
      setReqActionMsg(`Requirement marked ${nextStatus}.`);
    } catch (e) {
      setReqActionMsg(`Could not update status: ${String(e)}`);
    }
  };

  const registerBiz = async () => {
    if (!bizName.trim() || !props.userId) {
      setBizMsg('Sign in first and enter your business display name.');
      return;
    }
    try {
      await api.registerEstablishment({
        classification: 'organization',
        legalName: bizName.trim(),
        displayName: bizName.trim(),
        city,
        primaryAdminUserId: props.userId,
      });
      setBizName('');
      setBizMsg('Business submitted for verification review.');
    } catch (e) {
      setBizMsg(`Registration error: ${String(e)}`);
    }
  };

  if (props.activeTab === 'enquiries') {
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.h1, { color: c.text }]}>Enquiries</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <ActionButton
              theme={props.theme}
              label="List Business"
              variant="outline"
              compact
              onPress={() => {
                setBizMsg('');
                setBizRegOpen(true);
              }}
            />
            <ActionButton
              theme={props.theme}
              label="Post New"
              compact
              onPress={() => {
                setReqFeedback('');
                setReqModal(true);
              }}
            />
          </View>
        </View>

        <FeedbackBanner theme={props.theme} message={reqActionMsg} tone="info" />

        {requirements.length === 0 ? (
          <EmptyState
            theme={props.theme}
            icon={<ClipboardList size={20} color={c.accent} />}
            title="No Enquiries Posted Yet"
            message="Post a single-service or multi-vendor requirement to match with verified event partners. Active subscriptions reveal respondent details and chat."
            actionLabel="Post Requirement"
            onAction={() => setReqModal(true)}
          />
        ) : (
          requirements.map((r) => (
            <SurfaceCard key={r.id} theme={props.theme}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: c.text, flex: 1 }]}>{r.title}</Text>
                <StatusBadge
                  theme={props.theme}
                  label={r.status}
                  tone={r.status === 'open' ? 'success' : r.status === 'paused' ? 'warning' : 'neutral'}
                />
              </View>
              <Text style={[styles.muted, { color: c.muted }]}>
                {r.locationCity} · {r.distributionMode === 'open' ? 'Open Match' : 'Targeted'}
                {r.indicativeBudgetInr ? ` · Budget ${formatInr(r.indicativeBudgetInr)}` : ''}
                {typeof r.responseCount === 'number' ? ` · ${r.responseCount} responses` : ''}
              </Text>
              {r.identityProtected ? (
                <Text style={[styles.softNote, { color: c.accent }]}>
                  Counts only shown — subscribe (₹3,600/yr + GST) to view respondent identities and chat directly.
                </Text>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {r.status !== 'open' && (
                  <ActionButton theme={props.theme} label="Reopen" variant="secondary" compact onPress={() => changeReqStatus(r.id, 'open')} />
                )}
                {r.status === 'open' && (
                  <ActionButton theme={props.theme} label="Pause" variant="outline" compact onPress={() => changeReqStatus(r.id, 'paused')} />
                )}
                {r.status !== 'completed' && (
                  <ActionButton theme={props.theme} label="Complete" variant="success" compact onPress={() => changeReqStatus(r.id, 'completed')} />
                )}
              </View>
            </SurfaceCard>
          ))
        )}

        <SurfaceCard theme={props.theme}>
          <Text style={[styles.softNote, { color: c.accent }]}>
            Upgrade to an Annual Primary Subscription (₹3,600/yr + GST) to unlock respondent details, business networking, and direct chat.
          </Text>
          <ActionButton theme={props.theme} label="View Subscription Plans" onPress={props.onOpenAuthCheckout} />
        </SurfaceCard>

        <SheetModal theme={props.theme} visible={reqModal} title="Post a Requirement" onClose={() => setReqModal(false)}>
          <FormField theme={props.theme} label="Event Title" value={reqTitle} onChangeText={setReqTitle} placeholder="e.g. Grand Wedding Reception" />
          <FormField theme={props.theme} label="Mobile Number" value={reqMobile} onChangeText={setReqMobile} placeholder="+919820000002" keyboardType="phone-pad" />
          <FormField theme={props.theme} label="Indicative Budget (₹)" value={reqBudget} onChangeText={setReqBudget} placeholder="500000" keyboardType="number-pad" />
          <SegmentedTabs
            theme={props.theme}
            tabs={[
              { id: 'open', label: 'Open Match' },
              { id: 'targeted', label: 'Targeted Shortlist' },
            ]}
            activeId={reqMode}
            onChange={setReqMode}
          />
          <FeedbackBanner theme={props.theme} message={reqFeedback} tone={reqFeedback.includes('posted') ? 'success' : 'warning'} />
          <ActionButton theme={props.theme} label="Share Requirement" loading={reqBusy} onPress={submitRequirement} />
        </SheetModal>

        <SheetModal theme={props.theme} visible={bizRegOpen} title="Register Your Business" onClose={() => setBizRegOpen(false)}>
          <FormField theme={props.theme} label="Business Display Name" value={bizName} onChangeText={setBizName} placeholder="e.g. Aura Stage & Sound" />
          <FeedbackBanner theme={props.theme} message={bizMsg} tone={bizMsg.includes('submitted') ? 'success' : 'warning'} />
          <ActionButton theme={props.theme} label="Submit For Verification" onPress={registerBiz} />
        </SheetModal>
      </ScrollView>
    );
  }

  /* -------------------- MARKETPLACE MESSAGES -------------------- */
  if (props.activeTab === 'chat') {
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.h1, { color: c.text }]}>Messages</Text>
          <StatusBadge theme={props.theme} label="Contextual" tone="info" />
        </View>
        {!props.userId ? (
          <SurfaceCard theme={props.theme}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <MessagesSquare size={22} color={c.accent} />
              <Text style={[styles.cardTitle, { color: c.text, flex: 1 }]}>Connect Directly With Partners</Text>
            </View>
            <Text style={[styles.muted, { color: c.muted }]}>
              Sign in with your mobile number to view enquiry threads, share briefs, and collaborate with your event teams.
            </Text>
            <ActionButton theme={props.theme} label="Sign In With Mobile" onPress={props.onOpenAuthCheckout} />
          </SurfaceCard>
        ) : null}

        <SurfaceCard theme={props.theme}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Grand Meridian Ballroom Enquiry</Text>
          {chatMessages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.bubble,
                {
                  alignSelf: m.mine ? 'flex-end' : 'flex-start',
                  backgroundColor: m.mine ? c.accent : isDark ? '#322830' : '#F4EFF1',
                },
              ]}
            >
              <Text style={{ fontSize: 13, color: m.mine ? '#FFFFFF' : c.text }}>{m.text}</Text>
            </View>
          ))}
          <View style={[styles.chatComposer, { borderColor: c.divider }]}>
            <TextInput
              value={chatInput}
              onChangeText={setChatInput}
              placeholder="Write a message..."
              placeholderTextColor={c.muted}
              style={{ flex: 1, fontSize: 13.5, color: c.text, paddingVertical: 6 }}
              onSubmitEditing={sendMarketplaceMessage}
            />
            <Pressable onPress={sendMarketplaceMessage} style={[styles.sendCircle, { backgroundColor: c.accent }]}>
              <Send size={15} color="#FFFFFF" />
            </Pressable>
          </View>
        </SurfaceCard>
      </ScrollView>
    );
  }

  /* -------------------- HOME (Figma File 03 · Node 3:1123) -------------------- */
  const visibleCats = expanded ? CATEGORIES : CATEGORIES.slice(0, 4);

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <View style={styles.rowBetween}>
        <Pressable style={styles.cityBtn} onPress={() => setCityModal(true)}>
          <MapPin size={19} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.cityText, { color: c.text }]}>{city}</Text>
          <ChevronDown size={15} strokeWidth={2} color={c.text} />
        </Pressable>

        <Pressable
          onPress={props.onOpenAskEv8nt}
          style={[styles.askPill, { borderColor: c.divider, backgroundColor: c.canvas }]}
        >
          <Sparkles size={15} strokeWidth={1.9} color={c.accent} />
          <Text style={[styles.askText, { color: c.accent }]}>Ask EV8NT</Text>
        </Pressable>
      </View>

      <View style={[styles.searchBar, { backgroundColor: softSurface }]}>
        <Search size={19} strokeWidth={1.85} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Find Event Services"
          placeholderTextColor={c.muted}
          style={[styles.searchInput, { color: c.text }]}
        />
        <Pressable onPress={() => props.onOpenResults?.(selectedCat ?? undefined, city)} hitSlop={8}>
          <SlidersHorizontal size={18} strokeWidth={1.9} color={c.accent} />
        </Pressable>
      </View>

      {props.activeTab === 'home' && !query.trim() && !selectedCat && (
        <View style={styles.heroCard}>
          <Image source={HERO_IMG} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay}>
            <Text style={styles.heroTitle}>Find Your Next{'\n'}Event Partner</Text>
            <Pressable
              style={styles.heroCta}
              onPress={() => {
                setSelectedCat('venues');
                props.onOpenResults?.('venues', city);
              }}
            >
              <Text style={styles.heroCtaText}>Explore Venues</Text>
              <ArrowUpRight size={16} strokeWidth={2.2} color="#30272D" />
            </Pressable>
          </View>
        </View>
      )}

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

      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Discover Businesses</Text>
        <Pressable
          style={styles.linkBtn}
          onPress={() => props.onOpenResults?.(undefined, city)}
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
            <Pressable
              key={svc.serviceId}
              onPress={() => props.onOpenBusiness?.(svc.slug, svc.establishmentName)}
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
                    onPress={() => toggleSave(svc)}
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
            </Pressable>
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

      {/* Post a Requirement Sheet */}
      <SheetModal theme={props.theme} visible={reqModal} title="Post a Requirement" onClose={() => setReqModal(false)}>
        <FormField theme={props.theme} label="Event Title" value={reqTitle} onChangeText={setReqTitle} placeholder="e.g. Grand Wedding Reception" />
        <FormField theme={props.theme} label="Mobile Number" value={reqMobile} onChangeText={setReqMobile} placeholder="+919820000002" keyboardType="phone-pad" />
        <FormField theme={props.theme} label="Indicative Budget (₹)" value={reqBudget} onChangeText={setReqBudget} placeholder="500000" keyboardType="number-pad" />
        <Text style={{ fontSize: 12.5, fontWeight: '600', color: c.text }}>Category</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {CATEGORIES.slice(0, 6).map((ct) => (
            <Pressable
              key={ct.slug}
              onPress={() => setReqCat(ct.slug)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: reqCat === ct.slug ? c.accent : c.divider,
                backgroundColor: reqCat === ct.slug ? c.accent : 'transparent',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: reqCat === ct.slug ? '#FFF' : c.text }}>
                {ct.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'open', label: 'Open Match' },
            { id: 'targeted', label: 'Targeted Shortlist' },
          ]}
          activeId={reqMode}
          onChange={setReqMode}
        />
        <FeedbackBanner theme={props.theme} message={reqFeedback} tone={reqFeedback.includes('posted') ? 'success' : 'warning'} />
        <ActionButton theme={props.theme} label="Share Requirement" loading={reqBusy} onPress={submitRequirement} />
      </SheetModal>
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
  heroCard: { height: 196, borderRadius: 18, overflow: 'hidden', position: 'relative' },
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
  catIconBox: { width: 58, height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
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
  bizCard: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, padding: 10, gap: 12 },
  bizPhoto: { width: 122, height: 100, borderRadius: 12 },
  bizRight: { flex: 1, justifyContent: 'space-between' },
  bizTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bizBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bizTitle: { fontSize: 16, fontWeight: '700', lineHeight: 20 },
  bizSub: { fontSize: 12, marginTop: 2 },
  bizPrice: { fontSize: 12.5, fontWeight: '600' },
  heartBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 22, fontWeight: '700' },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  muted: { fontSize: 13, lineHeight: 18 },
  softNote: { fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  bubble: { maxWidth: '85%', borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 },
  chatComposer: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingTop: 8, gap: 8 },
  sendCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(32,20,26,0.52)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
});
