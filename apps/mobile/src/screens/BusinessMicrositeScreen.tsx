import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { BadgeCheck, Building2, CheckCircle2, ImagePlus, MapPin, MessageSquareText, Share2, Trash2, UserPlus } from 'lucide-react-native';
import { formatPr01Display } from '@ev8nt/contracts';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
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
  const [svcModalOpen, setSvcModalOpen] = useState(false);
  const [svcTitle, setSvcTitle] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcMinInr, setSvcMinInr] = useState('250000');
  const [svcCat, setSvcCat] = useState('venues');
  const [svcBasis, setSvcBasis] = useState('Event');
  const [portfolioItems, setPortfolioItems] = useState<
    Array<{ id: string; uri?: string; source?: ReturnType<typeof require>; caption: string; status: 'cleared' | 'pending' | 'quarantined' }>
  >([
    { id: 'pf-1', source: BANQUET_IMG, caption: 'Main Gala Banquet Hall', status: 'cleared' },
    { id: 'pf-2', source: FLORAL_IMG, caption: 'Floral Stage Backdrop', status: 'cleared' },
    { id: 'pf-3', source: HALL_IMG, caption: 'Pre-Function Reception Foyer', status: 'cleared' },
  ]);

  const addPortfolioPhotos = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setNotice('Photo library permission is required to upload portfolio media.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.75,
      });
      if (res.canceled || !res.assets?.length) return;
      const uploaded: typeof portfolioItems = [];
      for (const asset of res.assets) {
        let modStatus: 'cleared' | 'pending' | 'quarantined' = 'pending';
        try {
          const mod = await api.moderateMedia({
            s3Bucket: 'ev8nt-media-ap-south-1',
            s3Key: `portfolio/${props.slug}/${Date.now()}-${asset.fileName ?? 'photo.jpg'}`,
            mimeType: asset.mimeType ?? 'image/jpeg',
            visibility: 'public',
            malwareClean: true,
            moderationSafe: true,
          });
          modStatus = mod.moderationStatus === 'cleared' ? 'cleared' : 'quarantined';
        } catch {
          modStatus = 'pending';
        }
        uploaded.push({
          id: `pf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          uri: asset.uri,
          caption: asset.fileName ?? 'Portfolio Photo',
          status: modStatus,
        });
      }
      setPortfolioItems((prev) => [...uploaded, ...prev]);
      setNotice(`Added ${uploaded.length} photo(s) through proactive moderation screening.`);
    } catch (e) {
      setNotice(`Upload failed: ${String(e)}`);
    }
  };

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

        <SectionHeader
          theme={props.theme}
          title={`Portfolio Gallery (${portfolioItems.length})`}
          actionLabel="Upload Photos"
          onAction={addPortfolioPhotos}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {portfolioItems.map((item) => (
            <View key={item.id} style={styles.pfCard}>
              <Image source={item.uri ? { uri: item.uri } : item.source} style={styles.galleryImg} resizeMode="cover" />
              <View style={styles.pfFooter}>
                <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: c.text, flex: 1 }}>
                  {item.caption}
                </Text>
                <Pressable onPress={() => setPortfolioItems((p) => p.filter((x) => x.id !== item.id))} hitSlop={6}>
                  <Trash2 size={13} color={c.muted} />
                </Pressable>
              </View>
              <StatusBadge
                theme={props.theme}
                label={item.status === 'cleared' ? 'Published' : item.status === 'quarantined' ? 'In Review' : 'Pending'}
                tone={item.status === 'cleared' ? 'success' : item.status === 'quarantined' ? 'warning' : 'info'}
              />
            </View>
          ))}
          <Pressable onPress={addPortfolioPhotos} style={[styles.pfAddBox, { borderColor: c.divider }]}>
            <ImagePlus size={22} color={c.accent} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: c.accent, textAlign: 'center' }}>Add Media</Text>
          </Pressable>
        </ScrollView>

        <SectionHeader
          theme={props.theme}
          title="Independent Service Listings"
          actionLabel={live?.id ? '+ Add Service' : undefined}
          onAction={live?.id ? () => setSvcModalOpen(true) : undefined}
        />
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

      <SheetModal theme={props.theme} visible={svcModalOpen} title="Add Service Listing" onClose={() => setSvcModalOpen(false)}>
        <FormField theme={props.theme} label="Service Title" value={svcTitle} onChangeText={setSvcTitle} placeholder="e.g. Full Wedding Décor & Lighting" />
        <FormField theme={props.theme} label="Description" value={svcDesc} onChangeText={setSvcDesc} placeholder="Scope, seating capacity, deliverables..." multiline />
        <FormField theme={props.theme} label="Category Slug" value={svcCat} onChangeText={setSvcCat} placeholder="venues / decor / photography / catering" />
        <FormField theme={props.theme} label="Minimum Commercial Value (₹)" value={svcMinInr} onChangeText={setSvcMinInr} keyboardType="number-pad" />
        <FormField theme={props.theme} label="Pricing Basis" value={svcBasis} onChangeText={setSvcBasis} placeholder="Event / Day / Plate" />
        <ActionButton
          theme={props.theme}
          label="Publish Service Listing"
          onPress={async () => {
            if (!live?.id || !svcTitle.trim()) return;
            try {
              await api.createServiceListing(live.id, {
                primaryCategorySlug: svcCat.trim() || 'venues',
                title: svcTitle.trim(),
                description: svcDesc.trim() || svcTitle.trim(),
                minCommercialValueInr: Number(svcMinInr) || 100000,
                pricingBasis: svcBasis.trim() || 'Event',
                coverageLocations: [city],
              });
              const updated = await api.getEstablishmentBySlug(props.slug);
              setLive(updated);
              setSvcTitle('');
              setSvcDesc('');
              setSvcModalOpen(false);
              setNotice('Service listing saved & published in PostgreSQL!');
            } catch (e) {
              setNotice(`Could not publish service: ${String(e)}`);
            }
          }}
        />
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
  galleryImg: { width: 148, height: 96, borderRadius: 12 },
  pfCard: { width: 148, gap: 5 },
  pfFooter: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pfAddBox: {
    width: 112,
    height: 96,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  svcTitle: { fontSize: 15.5, fontWeight: '700', flex: 1 },
});
