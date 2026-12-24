import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BarChart3, Download, Palette, Search, ShieldCheck, Sparkles } from 'lucide-react-native';
import {
  EV8NT_PALETTES,
  type PaletteName,
  type ResolvedTheme,
  type SurfaceTreatment,
  type ThemeMode,
} from '@ev8nt/design-tokens';
import { CANONICAL_REPORTS, REPORT_HUBS, type ReportRoleFamily } from '@ev8nt/report-specs';
import { Ev8ntMobileApiClient, type MobileReportResult } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  ScreenHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

const ROLE_FAMILIES: Array<{ id: 'all' | ReportRoleFamily; label: string }> = [
  { id: 'all', label: 'All (136)' },
  { id: 'provider_admin', label: 'Provider' },
  { id: 'marketplace_admin', label: 'Marketplace' },
  { id: 'event_operations', label: 'Events' },
  { id: 'workspace_partner_client', label: 'Workspace' },
  { id: 'vendor', label: 'Vendor' },
  { id: 'individual_user', label: 'Personal' },
  { id: 'personal_guest', label: 'Guest' },
  { id: 'marketplace_publisher', label: 'Publisher' },
];

export function ReportsAndThemeScreen(props: {
  theme: ResolvedTheme;
  palette: PaletteName;
  mode: ThemeMode;
  treatment: SurfaceTreatment;
  onChangeTheme: (next: { palette?: PaletteName; mode?: ThemeMode; treatment?: SurfaceTreatment }) => void;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'reports' | 'theme'>('reports');
  const [roleFilter, setRoleFilter] = useState<'all' | ReportRoleFamily>('all');
  const [search, setSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [hubModalOpen, setHubModalOpen] = useState(false);
  const [selectedHub, setSelectedHub] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<MobileReportResult | null>(null);
  const [notice, setNotice] = useState('');

  const filteredReports = useMemo(() => {
    return CANONICAL_REPORTS.filter((r) => {
      if (roleFilter !== 'all' && r.roleFamily !== roleFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return r.id.toLowerCase().includes(q) || r.title.toLowerCase().includes(q);
      }
      return true;
    });
  }, [roleFilter, search]);

  const runReport = async (id: string) => {
    setBusyId(id);
    setNotice('');
    try {
      const res = await api.executeCanonicalReport(id);
      setActiveReport(res);
    } catch {
      setNotice(`Could not execute report ${id} right now. Check server connectivity in Profile.`);
    } finally {
      setBusyId(null);
    }
  };

  const openExport = (reportId: string, fmt: 'csv' | 'excel' | 'pdf_html' | 'json') => {
    const url = api.getReportExportUrl(reportId, fmt);
    Linking.openURL(url).catch(() => setNotice(`Export URL ready: ${url}`));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Reports & Theme Studio"
        subtitle={`Explore all ${CANONICAL_REPORTS.length} live reports across ${REPORT_HUBS.length} hubs, or customise appearance.`}
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'reports', label: `Reports (${CANONICAL_REPORTS.length})` },
            { id: 'theme', label: 'Theme Studio' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <FeedbackBanner theme={props.theme} message={notice} tone="warning" />

        {tab === 'theme' ? (
          <>
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <Palette size={19} color={c.accent} />
                <Text style={[styles.h2, { color: c.text }]}>Color Palettes</Text>
              </View>
              <View style={styles.chipWrap}>
                {(Object.keys(EV8NT_PALETTES) as PaletteName[]).map((p) => {
                  const swatch = EV8NT_PALETTES[p].light.accent;
                  const active = props.palette === p;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => props.onChangeTheme({ palette: p })}
                      style={[
                        styles.paletteCard,
                        { borderColor: active ? swatch : c.divider, borderWidth: active ? 2 : 1 },
                      ]}
                    >
                      <View style={[styles.swatchCircle, { backgroundColor: swatch }]} />
                      <Text style={{ fontSize: 13, fontWeight: active ? '700' : '600', color: c.text }}>
                        {p[0]!.toUpperCase() + p.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </SurfaceCard>

            <SurfaceCard theme={props.theme}>
              <Text style={[styles.h2, { color: c.text }]}>Appearance Mode</Text>
              <SegmentedTabs
                theme={props.theme}
                tabs={[
                  { id: 'light', label: 'Light Mode' },
                  { id: 'dark', label: 'Dark Mode' },
                ]}
                activeId={props.mode}
                onChange={(m) => props.onChangeTheme({ mode: m })}
              />
            </SurfaceCard>

            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <Sparkles size={18} color={c.accent} />
                <Text style={[styles.h2, { color: c.text }]}>Surface Treatment</Text>
              </View>
              <View style={styles.chipWrap}>
                {(
                  [
                    ['control-deck', 'Control Deck'],
                    ['glassmorphism', 'Glassmorphism'],
                    ['neumorphism', 'Neumorphism'],
                    ['minimalism', 'Minimalism'],
                  ] as const
                ).map(([id, label]) => {
                  const active = props.treatment === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => props.onChangeTheme({ treatment: id })}
                      style={[
                        styles.chip,
                        { borderColor: active ? c.accent : c.divider, backgroundColor: active ? c.accent : 'transparent' },
                      ]}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: active ? '#FFF' : c.text }}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <ShieldCheck size={15} color={c.success} />
                <Text style={{ fontSize: 11.5, color: c.muted, flex: 1 }}>
                  QR codes, live scanner, UPI checkout, and safety screens always stay opaque and high contrast.
                </Text>
              </View>
            </SurfaceCard>
          </>
        ) : (
          <>
            <View style={[styles.searchBox, { borderColor: c.divider, backgroundColor: props.theme.mode === 'dark' ? '#1E181D' : '#FAF8F9' }]}>
              <Search size={17} color={c.muted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search report ID or title (e.g. P01, U06, Guest)..."
                placeholderTextColor={c.muted}
                style={{ flex: 1, fontSize: 13.5, color: c.text, paddingVertical: 6 }}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              {ROLE_FAMILIES.map((rf) => {
                const active = roleFilter === rf.id;
                return (
                  <Pressable
                    key={rf.id}
                    onPress={() => setRoleFilter(rf.id)}
                    style={[
                      styles.chip,
                      { borderColor: active ? c.accent : c.divider, backgroundColor: active ? c.accent : 'transparent' },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFF' : c.text }}>
                      {rf.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 12, color: c.muted }}>
                Showing {Math.min(visibleLimit, filteredReports.length)} of {filteredReports.length} canonical reports ({REPORT_HUBS.length} hubs).
              </Text>
              <ActionButton
                theme={props.theme}
                label={selectedHub ? 'Hub Filter On' : `All ${REPORT_HUBS.length} Hubs`}
                variant="outline"
                compact
                onPress={() => setHubModalOpen(true)}
              />
            </View>

            {filteredReports.slice(0, visibleLimit).map((rep) => (
              <SurfaceCard key={rep.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowGap}>
                    <BarChart3 size={16} color={c.accent} />
                    <StatusBadge theme={props.theme} label={rep.id} tone="accent" />
                  </View>
                  <StatusBadge theme={props.theme} label={rep.roleFamily.replace(/_/g, ' ')} tone="neutral" />
                </View>
                <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text }}>{rep.title}</Text>
                <Text style={{ fontSize: 12, color: c.muted, lineHeight: 17 }} numberOfLines={2}>
                  {rep.measures}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <ActionButton
                    theme={props.theme}
                    label="Run Live Report"
                    loading={busyId === rep.id}
                    onPress={() => runReport(rep.id)}
                    compact
                    style={{ flex: 1 }}
                  />
                  <ActionButton
                    theme={props.theme}
                    label="CSV"
                    variant="outline"
                    icon={<Download size={13} color={c.text} />}
                    onPress={() => openExport(rep.id, 'csv')}
                    compact
                  />
                </View>
              </SurfaceCard>
            ))}

            {filteredReports.length > visibleLimit && (
              <ActionButton
                theme={props.theme}
                label={`Show More (${filteredReports.length - visibleLimit} remaining)`}
                variant="secondary"
                onPress={() => setVisibleLimit((n) => n + 50)}
              />
            )}
          </>
        )}
      </ScrollView>

      <SheetModal
        theme={props.theme}
        visible={Boolean(activeReport)}
        title={activeReport ? `${activeReport.reportId} · ${activeReport.title}` : 'Report Result'}
        onClose={() => setActiveReport(null)}
      >
        {activeReport && (
          <>
            <StatusBadge
              theme={props.theme}
              label={`Status: ${activeReport.truthState.toUpperCase()}`}
              tone={activeReport.truthState === 'actual' ? 'success' : 'info'}
            />
            {Object.entries(activeReport.metrics ?? {}).map(([k, v]) => (
              <View key={k} style={[styles.kvRow, { borderBottomColor: c.divider }]}>
                <Text style={{ fontSize: 12.5, color: c.muted, flex: 1 }}>{k}</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: c.text, maxWidth: '55%', textAlign: 'right' }}>
                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                </Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
              <ActionButton theme={props.theme} label="CSV" variant="outline" compact onPress={() => openExport(activeReport.reportId, 'csv')} style={{ flex: 1 }} />
              <ActionButton theme={props.theme} label="Excel" variant="outline" compact onPress={() => openExport(activeReport.reportId, 'excel')} style={{ flex: 1 }} />
              <ActionButton theme={props.theme} label="PDF" variant="outline" compact onPress={() => openExport(activeReport.reportId, 'pdf_html')} style={{ flex: 1 }} />
              <ActionButton theme={props.theme} label="JSON" variant="outline" compact onPress={() => openExport(activeReport.reportId, 'json')} style={{ flex: 1 }} />
            </View>
          </>
        )}
      </SheetModal>

      <SheetModal theme={props.theme} visible={hubModalOpen} title={`All ${REPORT_HUBS.length} Contextual Report Hubs`} onClose={() => setHubModalOpen(false)}>
        <ActionButton
          theme={props.theme}
          label="Show All Hubs"
          variant={selectedHub === null ? 'primary' : 'outline'}
          compact
          onPress={() => {
            setSelectedHub(null);
            setHubModalOpen(false);
          }}
        />
        {REPORT_HUBS.map((hub) => (
          <Pressable
            key={hub.id}
            onPress={() => {
              setSelectedHub(hub.id);
              setSearch(hub.name.split(' ')[0] ?? '');
              setHubModalOpen(false);
            }}
            style={{
              borderWidth: 1,
              borderColor: selectedHub === hub.id ? c.accent : c.divider,
              borderRadius: 10,
              padding: 10,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '600', color: c.text, flex: 1 }}>{hub.name}</Text>
            <StatusBadge theme={props.theme} label={hub.id} tone="neutral" />
          </Pressable>
        ))}
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 13, paddingBottom: 36 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  h2: { fontSize: 15.5, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  paletteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },
  swatchCircle: { width: 14, height: 14, borderRadius: 7 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
});
