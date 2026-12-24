import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BadgeCheck, Building2, CheckCircle2, MapPin, MessageSquareText, Share2, UserPlus } from 'lucide-react-native';
import { formatPr01Display } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  QrMatrixGraphic,
  ScreenHeader,
  SectionHeader,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

const MERIDIAN_IMG = require('../../assets/images/meridian-hd.jpg');
const BANQUET_IMG = require('../../assets/images/venue-banquet-hd.jpg');
const FLORAL_IMG = require('../../assets/images/venue-floral-hd.jpg');
const HALL_IMG = require('../../assets/images/event_banner_hall.png');

export function BusinessMicrositeScreen(props: {
  theme: ResolvedTheme;
  establishmentName: string;
  slug: string;
  city: string;
  minInr: number;
  basis: string;
  userId?: string;
  requesterEstablishmentId?: string;
  onRaiseEnquiry: () => void;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [live, setLive] = useState<{
    id: string;
    displayName: string;
    city: string | null;
    serviceListings: Array<{ id: string; title: string; description?: string; minCommercialValueInr: number; pricingBasis: string; coverageLocations?: string[] }>;
  } | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .getEstablishmentBySlug(props.slug)
      .then((res) => setLive(res))
      .catch(() => setLive(null));
  }, [props.slug]);

  const name = live?.displayName ?? props.establishmentName;
  const city = live?.city ?? props.city;
  const listings = live?.serviceListings ?? [
    {
      id: 'fallback-1',
      title: 'Grand Ballroom & Full Banquet Experience',
      description: 'Dedicated pre-function foyer, acoustic hall, bridal suite, and flexible seating arrangements.',
      minCommercialValueInr: props.minInr,
      pricingBasis: props.basis,
      coverageLocations: [city, 'Navi Mumbai', 'Thane'],
    },
  ];
  const micrositeUri = `https://ev8nt.in/biz/${props.slug}`;

  const handleConnect = async () => {
    if (!props.userId || !live?.id) {
      setNotice('Sign in with your business account to send a networking request.');
      return;
    }
    try {
      await api.createNetworking({
        requesterUserId: props.userId,
        requesterEstablishmentId: props.requesterEstablishmentId ?? live.id,
        recipientEstablishmentId: live.id,
      });
      setNotice('Networking connection request sent.');
    } catch {
      setNotice('Networking request queued — verify your account connection.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title={name}
        subtitle={`${city} · Verified Event Business`}
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={styles.heroWrap}>
          <Image source={MERIDIAN_IMG} style={styles.heroImg} resizeMode="cover" />
          <View style={styles.heroBadgeRow}>
            <StatusBadge theme={props.theme} label="Verified Profile" tone="success" />
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <MapPin size={15} color={c.accent} />
            <Text style={{ fontSize: 13, color: c.text, fontWeight: '600' }}>{city}</Text>
          </View>
          <View style={styles.metaItem}>
            <BadgeCheck size={15} color={c.success} />
            <Text style={{ fontSize: 13, color: c.muted }}>Objective Credentials Only</Text>
          </View>
        </View>

        <FeedbackBanner theme={props.theme} message={notice} tone="info" />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <ActionButton
            theme={props.theme}
            label="Raise Enquiry"
            icon={<MessageSquareText size={16} color="#FFFFFF" />}
            onPress={props.onRaiseEnquiry}
            style={{ flex: 1.3 }}
          />
          <ActionButton
            theme={props.theme}
            label="Connect"
            variant="secondary"
            icon={<UserPlus size={16} color={c.accent} />}
            onPress={handleConnect}
            style={{ flex: 1 }}
          />
          <ActionButton
            theme={props.theme}
            label="QR"
            variant="outline"
            icon={<Share2 size={15} color={c.text} />}
            onPress={() => setQrOpen(true)}
          />
        </View>

        <SectionHeader theme={props.theme} title="Portfolio Gallery" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {[BANQUET_IMG, FLORAL_IMG, HALL_IMG, MERIDIAN_IMG].map((img, i) => (
            <Image key={i} source={img} style={styles.galleryImg} resizeMode="cover" />
          ))}
        </ScrollView>

        <SectionHeader theme={props.theme} title="Independent Service Listings" />
        {listings.map((svc) => (
          <SurfaceCard key={svc.id} theme={props.theme}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Building2 size={17} color={c.accent} />
                <Text style={[styles.svcTitle, { color: c.text }]}>{svc.title}</Text>
              </View>
            </View>
            {svc.description ? (
              <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>{svc.description}</Text>
            ) : null}
            <Text style={{ color: c.accent, fontWeight: '700', fontSize: 16 }}>
              {formatPr01Display(svc.minCommercialValueInr, svc.pricingBasis)}
            </Text>
            {svc.coverageLocations && svc.coverageLocations.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {svc.coverageLocations.map((loc) => (
                  <StatusBadge key={loc} theme={props.theme} label={loc} tone="neutral" />
                ))}
              </View>
            )}
            <Text style={{ fontSize: 11.5, color: c.muted }}>
              Indicative minimum commercial value only. Direct engagement with zero EV8NT commission.
            </Text>
          </SurfaceCard>
        ))}

        <SurfaceCard theme={props.theme}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={17} color={c.success} />
            <Text style={{ fontWeight: '700', fontSize: 13.5, color: c.text }}>Verified Business Information</Text>
          </View>
          <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
            EV8NT never shows subjective star ratings or paid ranking boosts. Profiles are verified through objective business credentials.
          </Text>
        </SurfaceCard>
      </ScrollView>

      <SheetModal theme={props.theme} visible={qrOpen} title="Public Microsite QR" onClose={() => setQrOpen(false)}>
        <QrMatrixGraphic value={micrositeUri} size={172} />
        <Text style={{ textAlign: 'center', fontSize: 13, fontWeight: '700', color: c.text }}>{name}</Text>
        <Text style={{ textAlign: 'center', fontSize: 12, color: c.muted }}>{micrositeUri}</Text>
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  heroWrap: { height: 190, borderRadius: 16, overflow: 'hidden', position: 'relative' },
  heroImg: { width: '100%', height: '100%' },
  heroBadgeRow: { position: 'absolute', bottom: 12, left: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  galleryImg: { width: 140, height: 96, borderRadius: 12 },
  svcTitle: { fontSize: 15.5, fontWeight: '700', flex: 1 },
});
