import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Eye, ImagePlus, Layers, Plus } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from './Ev8ntUi';

const HALL_BG = require('../../assets/images/event_banner_hall.png');
const FLORAL_REF = require('../../assets/images/venue-floral-hd.jpg');

interface ArtworkRecord {
  id: string;
  areaTag: string;
  title: string;
  version: number;
  dimensionsFt: string;
  material: string;
  dpiOrNote: string;
  uri?: string;
}

const DEFAULT_AREAS = ['Main Stage', 'Entrance Arch', 'Pre-Function Foyer', 'Dining Zone', 'VIP Lounge'];

/**
 * Area-Wise Creative Gallery & Flat Production Artwork Superimposition Viewer (VEN-06 / VP-Q001..Q007).
 * Strictly reference-only: never alters authoritative 2D seating geometry; no creative approval workflow.
 */
export function CreativeArtworkPanel(props: { theme: ResolvedTheme }) {
  const { colors: c } = props.theme;
  const [selectedArea, setSelectedArea] = useState('Main Stage');
  const [overlayOpacity, setOverlayOpacity] = useState(0.55);
  const [showOverlay, setShowOverlay] = useState(true);
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [dims, setDims] = useState('28ft × 12ft');
  const [material, setMaterial] = useState('Star Flex / Matte Print');
  const [dpiNote, setDpiNote] = useState('150 DPI · 2-inch bleed');
  const [pickedUri, setPickedUri] = useState<string | undefined>(undefined);

  const [artworks, setArtworks] = useState<ArtworkRecord[]>([
    {
      id: 'art-1',
      areaTag: 'Main Stage',
      title: 'Keynote Backdrop Fascia',
      version: 2,
      dimensionsFt: '28ft × 12ft',
      material: 'Fabric Tension Print',
      dpiOrNote: '150 DPI · Seamless join',
    },
    {
      id: 'art-2',
      areaTag: 'Entrance Arch',
      title: 'Arrival Welcome Archway',
      version: 1,
      dimensionsFt: '16ft × 10ft',
      material: 'Sunboard + Floral Frame',
      dpiOrNote: '120 DPI · Matte finish',
    },
  ]);

  const pickArtworkFile = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setNotice('Photo permission is needed to attach production artwork.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (!res.canceled && res.assets[0]?.uri) {
        setPickedUri(res.assets[0].uri);
      }
    } catch {
      setNotice('Unable to open photo picker.');
    }
  };

  const addArtwork = () => {
    if (!title.trim()) return;
    const prior = artworks.filter((a) => a.areaTag === selectedArea && a.title.toLowerCase() === title.trim().toLowerCase());
    const nextVer = prior.length > 0 ? Math.max(...prior.map((x) => x.version)) + 1 : 1;
    setArtworks((prev) => [
      {
        id: `art-${Date.now()}`,
        areaTag: selectedArea,
        title: title.trim(),
        version: nextVer,
        dimensionsFt: dims.trim() || 'TBC',
        material: material.trim() || 'Print',
        dpiOrNote: dpiNote.trim(),
        uri: pickedUri,
      },
      ...prev,
    ]);
    setTitle('');
    setPickedUri(undefined);
    setModalOpen(false);
    setNotice(`Added "${title.trim()}" (v${nextVer}) under ${selectedArea} — reference only.`);
  };

  const visible = artworks.filter((a) => a.areaTag === selectedArea);
  const activeArt = visible[0] ?? artworks[0];

  return (
    <View style={{ gap: 13 }}>
      <FeedbackBanner theme={props.theme} message={notice} tone="info" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
        {DEFAULT_AREAS.map((area) => {
          const active = area === selectedArea;
          return (
            <Pressable
              key={area}
              onPress={() => setSelectedArea(area)}
              style={[
                styles.areaChip,
                { borderColor: active ? c.accent : c.divider, backgroundColor: active ? c.accent : 'transparent' },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFF' : c.text }}>{area}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Flat Production Artwork Superimposition Proofing Viewer */}
      <SurfaceCard theme={props.theme}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap}>
            <Layers size={18} color={c.accent} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Superimposition Preview</Text>
          </View>
          <StatusBadge theme={props.theme} label="Reference Only" tone="neutral" />
        </View>
        <Text style={{ fontSize: 12, color: c.muted }}>
          Flat visual preview over the venue backdrop. Never modifies authoritative 2D seating geometry.
        </Text>

        <View style={styles.proofFrame}>
          <Image source={HALL_BG} style={styles.proofImg} resizeMode="cover" />
          {showOverlay && (
            <Image
              source={activeArt?.uri ? { uri: activeArt.uri } : FLORAL_REF}
              style={[styles.overlayArt, { opacity: overlayOpacity }]}
              resizeMode="cover"
            />
          )}
          <View style={styles.proofTag}>
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>
              {activeArt ? `${activeArt.title} · v${activeArt.version} (${activeArt.dimensionsFt})` : selectedArea}
            </Text>
          </View>
        </View>

        <View style={styles.rowBetween}>
          <ActionButton
            theme={props.theme}
            label={showOverlay ? 'Hide Overlay' : 'Show Overlay'}
            variant="outline"
            icon={<Eye size={14} color={c.text} />}
            compact
            onPress={() => setShowOverlay((v) => !v)}
          />
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[0.25, 0.55, 0.85].map((op) => (
              <Pressable
                key={op}
                onPress={() => setOverlayOpacity(op)}
                style={[
                  styles.opPill,
                  { borderColor: overlayOpacity === op ? c.accent : c.divider, backgroundColor: overlayOpacity === op ? c.accent : 'transparent' },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: overlayOpacity === op ? '#FFF' : c.text }}>
                  {Math.round(op * 100)}%
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </SurfaceCard>

      <ActionButton
        theme={props.theme}
        label={`Add Artwork / Render to ${selectedArea}`}
        icon={<Plus size={16} color="#FFFFFF" />}
        onPress={() => setModalOpen(true)}
      />

      {visible.map((art) => (
        <SurfaceCard key={art.id} theme={props.theme}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text, flex: 1 }}>{art.title}</Text>
            <StatusBadge theme={props.theme} label={`v${art.version}`} tone="accent" />
          </View>
          <Text style={{ fontSize: 12.5, color: c.muted }}>
            {art.dimensionsFt} · {art.material}
          </Text>
          <Text style={{ fontSize: 11.5, color: c.muted }}>{art.dpiOrNote}</Text>
        </SurfaceCard>
      ))}

      <SheetModal theme={props.theme} visible={modalOpen} title={`Upload Artwork (${selectedArea})`} onClose={() => setModalOpen(false)}>
        <FormField theme={props.theme} label="Artwork Title" value={title} onChangeText={setTitle} placeholder="e.g. Stage Side Wings" />
        <FormField theme={props.theme} label="Dimensions (ft / in)" value={dims} onChangeText={setDims} />
        <FormField theme={props.theme} label="Production Material" value={material} onChangeText={setMaterial} />
        <FormField theme={props.theme} label="Bleed / Resolution Note" value={dpiNote} onChangeText={setDpiNote} />
        <ActionButton
          theme={props.theme}
          label={pickedUri ? 'Artwork File Attached ✓' : 'Pick Artwork / 3D Render Image'}
          variant="secondary"
          icon={<ImagePlus size={16} color={c.accent} />}
          onPress={pickArtworkFile}
        />
        <ActionButton theme={props.theme} label="Save Version" onPress={addArtwork} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  areaChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  proofFrame: { height: 174, borderRadius: 12, overflow: 'hidden', position: 'relative', backgroundColor: '#1E1519' },
  proofImg: { width: '100%', height: '100%' },
  overlayArt: { position: 'absolute', top: '14%', left: '16%', width: '68%', height: '62%', borderRadius: 6, borderWidth: 1.5, borderColor: '#FFFFFF' },
  proofTag: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(28,17,24,0.78)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  opPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
});
