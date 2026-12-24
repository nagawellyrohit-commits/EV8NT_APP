import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatPr01Display } from '@ev8nt/contracts';
import { EV8NT_STATUS_TOKENS, type ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function BusinessMicrositeScreen(props: {
  theme: ResolvedTheme;
  establishmentName: string;
  slug: string;
  city: string;
  minInr: number;
  basis: string;
  onRaiseEnquiry: () => void;
}) {
  const { colors: c } = props.theme;
  const [live, setLive] = useState<{
    displayName: string;
    city: string | null;
    serviceListings: Array<{ id: string; title: string; minCommercialValueInr: number; pricingBasis: string }>;
  } | null>(null);

  useEffect(() => {
    new Ev8ntMobileApiClient()
      .getEstablishmentBySlug(props.slug)
      .then((res) => setLive(res))
      .catch(() => setLive(null));
  }, [props.slug]);

  const name = live?.displayName ?? props.establishmentName;
  const city = live?.city ?? props.city;
  const listings = live?.serviceListings ?? [
    { id: 'fallback-1', title: 'Primary Service Listing', minCommercialValueInr: props.minInr, pricingBasis: props.basis },
  ];

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <View style={[styles.badge, { backgroundColor: EV8NT_STATUS_TOKENS.softAccent }]}>
        <Text style={{ color: c.accent, fontWeight: '700', fontSize: 11.5 }}>
          Verified Establishment · No Native Ratings (BC02)
        </Text>
      </View>
      <Text style={[styles.h1, { color: c.text }]}>{name}</Text>
      <Text style={[styles.muted, { color: c.muted }]}>{city} · Public Microsite QR: ev8nt://biz/{props.slug}</Text>

      {listings.map((svc) => (
        <View key={svc.id} style={[styles.card, { borderColor: c.divider }]}>
          <Text style={[styles.h2, { color: c.text }]}>{svc.title}</Text>
          <Text style={{ color: c.accent, fontWeight: '700', fontSize: 15 }}>
            {formatPr01Display(svc.minCommercialValueInr, svc.pricingBasis)}
          </Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            Indicative minimum commercial value only — direct engagement without EV8NT transaction commission.
          </Text>
        </View>
      ))}

      <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={props.onRaiseEnquiry}>
        <Text style={styles.ctaText}>Raise Direct Multi-Vendor Enquiry</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  h1: { fontSize: 23, fontWeight: '700' },
  h2: { fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 12.5 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  cta: { paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
