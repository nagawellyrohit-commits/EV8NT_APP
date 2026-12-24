import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatPr01Display } from '@ev8nt/contracts';
import { EV8NT_STATUS_TOKENS, type ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient, type MobileServiceItem } from '../services/api-client';

const CATEGORIES = [
  { slug: 'venues', label: 'Venues' },
  { slug: 'photography', label: 'Photo' },
  { slug: 'artists', label: 'Artists' },
  { slug: 'decor', label: 'Décor' },
  { slug: 'catering', label: 'Catering' },
  { slug: 'av-lighting', label: 'AV & Light' },
  { slug: 'logistics', label: 'Logistics' },
  { slug: 'manpower', label: 'Crew' },
];

export function MarketplaceHomeScreen(props: {
  theme: ResolvedTheme;
  activeTab: 'home' | 'explore' | 'saved' | 'enquiries' | 'chat';
  onOpenAuthCheckout: () => void;
}) {
  const { colors: c } = props.theme;
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [services, setServices] = useState<MobileServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineFallback, setOfflineFallback] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    new Ev8ntMobileApiClient()
      .searchMarketplace({ q: query.trim() || undefined, category: selectedCat ?? undefined })
      .then((rows) => {
        if (!mounted) return;
        setServices(rows);
        setOfflineFallback(false);
      })
      .catch(() => {
        if (!mounted) return;
        setOfflineFallback(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [query, selectedCat]);

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  if (props.activeTab === 'enquiries') {
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <Text style={[styles.h1, { color: c.text }]}>Enquiries (Visitor Count-Only Gate)</Text>
        <View style={[styles.card, { borderColor: c.divider, backgroundColor: c.canvas }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Corporate Annual Gala — Mumbai</Text>
          <Text style={[styles.muted, { color: c.muted }]}>Open · 6 Businesses Responded · 3 Active Threads</Text>
          <Text style={[styles.accentNote, { color: c.accent }]}>
            ENQ-04/05: Respondent identities & messages unlock only with active Primary Subscription (₹4,248/yr via UPI QR).
          </Text>
          <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onOpenAuthCheckout}>
            <Text style={styles.ctaText}>Activate Primary Subscription (UPI QR)</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  if (props.activeTab === 'saved') {
    const savedList = services.filter((s) => savedIds.includes(s.serviceId));
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <Text style={[styles.h1, { color: c.text }]}>Saved Shortlist ({savedIds.length})</Text>
        {savedList.length === 0 ? (
          <Text style={[styles.muted, { color: c.muted }]}>Tap Save on any verified service listing to build your private shortlist.</Text>
        ) : (
          savedList.map((s) => (
            <View key={s.serviceId} style={[styles.card, { borderColor: c.divider }]}>
              <Text style={[styles.cardTitle, { color: c.text }]}>{s.establishmentName}</Text>
              <Text style={[styles.accentNote, { color: c.accent }]}>{formatPr01Display(s.minCommercialValueInr, s.pricingBasis)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    );
  }

  if (props.activeTab === 'chat') {
    return (
      <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
        <Text style={[styles.h1, { color: c.text }]}>Contextual Chat</Text>
        <View style={[styles.card, { borderColor: c.divider }]}>
          <Text style={[styles.muted, { color: c.muted }]}>
            Two-way contextual Marketplace & Workspace chat requires an active Primary Subscription and mutual contact acceptance.
          </Text>
          <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onOpenAuthCheckout}>
            <Text style={styles.ctaText}>Sign In With Mobile OTP</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const visibleCats = expanded ? CATEGORIES : CATEGORIES.slice(0, 4);

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Find Event Services (PR01 · Zero Paid Ranking)"
        placeholderTextColor={c.muted}
        style={[styles.search, { borderColor: c.divider, color: c.text }]}
      />

      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Explore Services</Text>
        <Pressable onPress={() => setExpanded((e) => !e)}>
          <Text style={[styles.linkText, { color: c.accent }]}>{expanded ? 'Show Less' : 'View All'}</Text>
        </Pressable>
      </View>

      <View style={styles.catGrid}>
        {visibleCats.map((cat) => {
          const active = selectedCat === cat.slug;
          return (
            <Pressable
              key={cat.slug}
              onPress={() => setSelectedCat(active ? null : cat.slug)}
              style={[
                styles.catTile,
                {
                  backgroundColor: active ? c.accent : EV8NT_STATUS_TOKENS.softAccent,
                  borderColor: active ? c.accent : c.divider,
                },
              ]}
            >
              <Text style={[styles.catLabel, { color: active ? '#FFFFFF' : '#30272D' }]}>{cat.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Discover Businesses ({services.length})</Text>
        <Text style={[styles.smallTag, { color: c.muted }]}>{offlineFallback ? 'Offline' : 'Live PG16'}</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={c.accent} style={{ marginVertical: 24 }} />
      ) : services.length === 0 ? (
        <View style={[styles.card, { borderColor: c.divider }]}>
          <Text style={[styles.muted, { color: c.muted }]}>
            {offlineFallback
              ? 'Local API unreachable. Connect to EV8NT API on port 4000 for live PostgreSQL discovery.'
              : 'No verified businesses match your current search filters.'}
          </Text>
        </View>
      ) : (
        services.map((svc) => {
          const isSaved = savedIds.includes(svc.serviceId);
          return (
            <View key={svc.serviceId} style={[styles.card, { borderColor: c.divider }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: c.text }]}>{svc.establishmentName}</Text>
                <Pressable onPress={() => toggleSave(svc.serviceId)}>
                  <Text style={[styles.linkText, { color: c.accent }]}>{isSaved ? 'Saved ★' : 'Save'}</Text>
                </Pressable>
              </View>
              <Text style={[styles.muted, { color: c.muted }]}>{svc.city ?? 'India'} · {svc.title}</Text>
              <Text style={[styles.accentNote, { color: c.accent }]}>{formatPr01Display(svc.minCommercialValueInr, svc.pricingBasis)}</Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 40 },
  h1: { fontSize: 22, fontWeight: '700' },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  search: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catTile: { width: '22.5%', paddingVertical: 14, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  catLabel: { fontSize: 12, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 6 },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  muted: { fontSize: 12.5 },
  accentNote: { fontSize: 13, fontWeight: '700' },
  linkText: { fontSize: 13, fontWeight: '700' },
  smallTag: { fontSize: 11.5 },
  cta: { marginTop: 8, paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
