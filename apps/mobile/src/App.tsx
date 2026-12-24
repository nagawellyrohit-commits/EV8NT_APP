import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Compass,
  Heart,
  House,
  LayoutDashboard,
  ListTodo,
  MessageSquareText,
  MessagesSquare,
  ScanLine,
  Store,
  UserCircle2,
  X,
} from 'lucide-react-native';
import {
  EV8NT_NAVIGATION,
  EV8NT_PALETTES,
  resolveTheme,
  type PaletteName,
  type SurfaceTreatment,
  type ThemeMode,
  type ThemeModePreference,
} from '@ev8nt/design-tokens';
import { OfflineBanner, SheetModal, StatusBadge, SurfaceCard } from './components/Ev8ntUi';
import {
  EMULATOR_API_URL,
  Ev8ntMobileApiClient,
  LAN_DEVICE_API_URL,
  getMobileApiBase,
  setMobileApiBase,
} from './services/api-client';
import { MobileShellController, type ActiveDomain } from './shell';
import { AskEv8ntSheet } from './components/AskEv8ntSheet';
import { MarketplaceHomeScreen } from './screens/MarketplaceHomeScreen';
import { ApprovedResultsScreen } from './screens/ApprovedResultsScreen';
import { ApprovedCompareScreen } from './screens/ApprovedCompareScreen';
import { AuthBillingScreen } from './screens/AuthBillingScreen';
import { WorkspaceOpsScreen } from './screens/WorkspaceOpsScreen';
import { LiveQrScannerScreen } from './screens/LiveQrScannerScreen';
import { ReportsAndThemeScreen } from './screens/ReportsAndThemeScreen';
import { MobilityAndVenueScreen } from './screens/MobilityAndVenueScreen';
import { ExtendedOpsCampaignsScreen } from './screens/ExtendedOpsCampaignsScreen';
import { BusinessMicrositeScreen } from './screens/BusinessMicrositeScreen';
import { WorkspaceDirectoryHierarchyScreen } from './screens/WorkspaceDirectoryHierarchyScreen';
import { GuestCompanionScreen } from './screens/GuestCompanionScreen';
import { GovernanceAndClosureScreen } from './screens/GovernanceAndClosureScreen';
import { CampaignsAndChatScreen } from './screens/CampaignsAndChatScreen';
import { ProviderAdminScreen } from './screens/ProviderAdminScreen';

const EV8NT_LOGO = require('../assets/images/ev8nt_logo_white.png');

type WsTab =
  | 'overview'
  | 'events'
  | 'scan'
  | 'tasks'
  | 'venue'
  | 'ops'
  | 'directory'
  | 'governance'
  | 'campaigns'
  | 'companion'
  | 'microsite'
  | 'theme'
  | 'admin';

/**
 * EV8NT Native Expo React Native Application Root (Android & iOS)
 * Complete 6-Domain, Marketplace-First Mobile Application.
 */
export default function App() {
  const shell = useMemo(() => new MobileShellController(), []);
  const [domain, setDomain] = useState<ActiveDomain>('marketplace');
  const [mktTab, setMktTab] = useState<'home' | 'explore' | 'saved' | 'enquiries' | 'chat'>('home');
  const [wsTab, setWsTab] = useState<WsTab>('overview');
  const systemScheme = useColorScheme();
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [palette, setPalette] = useState<PaletteName>('control');
  const [modePref, setModePref] = useState<ThemeModePreference>('light');
  const mode: ThemeMode = modePref === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : modePref;
  const setMode = (next: ThemeMode) => setModePref(next);
  const [treatment, setTreatment] = useState<SurfaceTreatment>('control-deck');
  const [apiTarget, setApiTarget] = useState<string>(getMobileApiBase());
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[] | undefined>(undefined);
  const [resultsCategory, setResultsCategory] = useState<string | undefined>(undefined);
  const [resultsCity, setResultsCity] = useState<string | undefined>(undefined);
  const [activeBusiness, setActiveBusiness] = useState<{ slug: string; name: string }>({
    slug: 'grand-meridian-ballroom',
    name: 'Grand Meridian Ballroom',
  });
  const [userSession, setUserSession] = useState<{ userId: string; fullName: string; personalQr: string; sessionId?: string } | null>(null);
  const [ctxIds, setCtxIds] = useState<{
    ownerUserId: string;
    workspaceId: string;
    establishmentId: string;
    eventId: string;
    channels: Array<{ id: string; channelType: string; provider: string; senderIdentifier: string }>;
  }>({
    ownerUserId: 'dev-owner-001',
    workspaceId: 'dev-workspace-001',
    establishmentId: 'dev-est-001',
    eventId: 'demo-event-001',
    channels: [],
  });

  const refreshBackendCtx = () => {
    const api = new Ev8ntMobileApiClient();
    if (userSession?.userId) {
      api
        .listWorkspaces(userSession.userId)
        .then((list) => {
          setApiOffline(false);
          const first = list[0] as { id: string; establishmentId?: string | null; events?: Array<{ id: string }> } | undefined;
          setCtxIds((prev) => ({
            ownerUserId: userSession.userId,
            workspaceId: first?.id ?? prev.workspaceId,
            establishmentId: first?.establishmentId ?? prev.establishmentId,
            eventId: first?.events?.[0]?.id ?? prev.eventId,
            channels: prev.channels,
          }));
        })
        .catch(() => setApiOffline(true));
      return;
    }
    api
      .getDevPreviewContext()
      .then((ctx) => {
        setApiOffline(false);
        setCtxIds({
          ownerUserId: ctx.ownerUserId ?? 'dev-owner-001',
          workspaceId: ctx.workspaceId ?? 'dev-workspace-001',
          establishmentId: ctx.establishmentId ?? 'dev-est-001',
          eventId: ctx.events[0]?.id ?? 'demo-event-001',
          channels: ctx.channels ?? [],
        });
      })
      .catch(() => setApiOffline(true));
  };

  useEffect(() => {
    refreshBackendCtx();
  }, [apiTarget, userSession?.userId]);

  const isScanner = domain === 'workspace' && wsTab === 'scan';
  const theme = resolveTheme({
    palette,
    mode,
    treatment,
    criticalSurface: isScanner ? 'qr-scanner' : undefined,
  });
  const c = theme.colors;

  const openBusinessMicrosite = (slug: string, name: string) => {
    setActiveBusiness({ slug, name });
    setCompareOpen(false);
    setDomain('workspace');
    setWsTab('microsite');
  };

  const renderMktIcon = (id: string, color: string) => {
    switch (id) {
      case 'home':
        return <House size={21} strokeWidth={1.85} color={color} />;
      case 'explore':
        return <Compass size={21} strokeWidth={1.85} color={color} />;
      case 'saved':
        return <Heart size={21} strokeWidth={1.85} color={color} />;
      case 'enquiries':
        return <MessageSquareText size={21} strokeWidth={1.85} color={color} />;
      case 'chat':
        return <MessagesSquare size={21} strokeWidth={1.85} color={color} />;
      default:
        return <BriefcaseBusiness size={21} strokeWidth={1.85} color={color} />;
    }
  };

  const renderWsIcon = (id: string, color: string) => {
    switch (id) {
      case 'overview':
        return <LayoutDashboard size={21} strokeWidth={1.85} color={color} />;
      case 'events':
        return <CalendarDays size={21} strokeWidth={1.85} color={color} />;
      case 'scan':
        return <ScanLine size={21} strokeWidth={1.85} color={color} />;
      case 'tasks':
        return <ListTodo size={21} strokeWidth={1.85} color={color} />;
      default:
        return <Store size={21} strokeWidth={1.85} color={color} />;
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.canvas }]}>
      <StatusBar style="light" />

      {/* Authentic EV8NT Header: Original Wordmark Left + Clean Profile Icon Right (exact Page 01 parity) */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: c.header,
            paddingTop: Platform.OS === 'android' ? Math.max(RNStatusBar.currentHeight ?? 36, 36) : 0,
            height: Platform.OS === 'android' ? 58 + Math.max(RNStatusBar.currentHeight ?? 36, 36) : 60,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            setShowAuth(false);
            setCompareOpen(false);
            setDomain('marketplace');
            setMktTab('home');
          }}
        >
          <Image source={EV8NT_LOGO} style={styles.logo} resizeMode="contain" />
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {domain === 'workspace' && (
            <Pressable
              onPress={() => setNotifOpen(true)}
              accessibilityLabel="Notifications"
              style={styles.profileBtn}
            >
              <Bell size={22} strokeWidth={1.85} color="#FFFFFF" />
            </Pressable>
          )}
          <Pressable
            onPress={() => setProfileSheetOpen(true)}
            accessibilityLabel="Account and Appearance"
            style={styles.profileBtn}
          >
            <UserCircle2 size={28} strokeWidth={1.7} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <OfflineBanner theme={theme} visible={apiOffline} onRetry={refreshBackendCtx} />

      {/* Account, Theme & Dev Connectivity Sheet */}
      <Modal
        visible={profileSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileSheetOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setProfileSheetOpen(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: c.canvas, borderColor: c.divider }]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Account &amp; Appearance</Text>
              <Pressable onPress={() => setProfileSheetOpen(false)}>
                <X size={20} color={c.muted} />
              </Pressable>
            </View>
            <Text style={[styles.modalSub, { color: c.muted }]}>
              {userSession ? `Signed in as ${userSession.fullName}` : 'Choose a theme palette or sign in to access your workspace.'}
            </Text>

            <View style={styles.modeRow}>
              {(['light', 'dark', 'system'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setModePref(m)}
                  style={[
                    styles.modePill,
                    {
                      borderColor: modePref === m ? c.accent : c.divider,
                      backgroundColor: modePref === m ? c.accent : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ fontWeight: '700', fontSize: 12.5, color: modePref === m ? '#FFFFFF' : c.text }}>
                    {m === 'light' ? 'Light' : m === 'dark' ? 'Dark' : 'System'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.paletteRow}>
              {(Object.keys(EV8NT_PALETTES) as PaletteName[]).map((p) => {
                const swatch = EV8NT_PALETTES[p].light.accent;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPalette(p)}
                    style={[
                      styles.palettePill,
                      { borderColor: palette === p ? swatch : c.divider },
                    ]}
                  >
                    <View style={[styles.swatchDot, { backgroundColor: swatch }]} />
                    <Text style={{ fontSize: 12, color: c.text, fontWeight: palette === p ? '700' : '500' }}>
                      {p[0]!.toUpperCase() + p.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.modalSub, { color: c.muted }]}>
              Dev API Target (no rebuild needed):
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(
                [
                  ['http://127.0.0.1:4000', 'USB (adb)'],
                  [LAN_DEVICE_API_URL, 'Wi-Fi LAN'],
                  [EMULATOR_API_URL, 'Emulator'],
                ] as const
              ).map(([url, label]) => (
                <Pressable
                  key={url}
                  onPress={() => {
                    setMobileApiBase(url);
                    setApiTarget(url);
                  }}
                  style={[
                    styles.modePill,
                    {
                      borderColor: apiTarget === url ? c.accent : c.divider,
                      backgroundColor: apiTarget === url ? (mode === 'dark' ? '#3B2432' : '#F0E3E8') : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ fontWeight: '700', fontSize: 11.5, color: apiTarget === url ? c.text : c.muted }}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: c.accent, flex: 1 }]}
                onPress={() => {
                  setProfileSheetOpen(false);
                  setShowAuth(true);
                }}
              >
                <Text style={styles.primaryBtnText}>{userSession ? 'Manage Account' : 'Sign In / Subscribe'}</Text>
              </Pressable>
              <Pressable
                style={[styles.modePill, { borderColor: c.divider, justifyContent: 'center', flex: 0.55 }]}
                onPress={() => {
                  setProfileSheetOpen(false);
                  setNotifOpen(true);
                }}
              >
                <Text style={{ fontWeight: '700', fontSize: 12.5, color: c.text }}>Alerts</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {domain === 'workspace' && !showAuth && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.subNav, { borderBottomColor: c.divider, backgroundColor: c.canvas }]}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 6, alignItems: 'center' }}
        >
          {(
            [
              ['overview', 'Overview'],
              ['events', 'Events'],
              ['tasks', 'Tasks'],
              ['scan', 'QR Scanner'],
              ['venue', 'Venue & Travel'],
              ['ops', 'Operations'],
              ['directory', 'Directory'],
              ['campaigns', 'Campaigns'],
              ['governance', 'Governance'],
              ['companion', 'Guest Pass'],
              ['microsite', 'Microsite'],
              ['theme', 'Reports & Theme'],
              ['admin', 'Admin'],
            ] as const
          ).map(([id, label]) => (
            <Pressable
              key={id}
              onPress={() => setWsTab(id)}
              style={[
                styles.subChip,
                {
                  borderColor: wsTab === id ? c.accent : c.divider,
                  backgroundColor: wsTab === id ? c.accent : 'transparent',
                },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: wsTab === id ? '#FFFFFF' : c.text }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View style={styles.body}>
        {showAuth ? (
          <AuthBillingScreen
            theme={theme}
            existingSession={userSession}
            eventId={ctxIds.eventId}
            onBack={() => setShowAuth(false)}
            onSignedOut={() => setUserSession(null)}
            onAuthenticated={(sess) => {
              setUserSession(sess);
            }}
          />
        ) : domain === 'marketplace' ? (
          compareOpen ? (
            <ApprovedCompareScreen
              theme={theme}
              initialIds={compareIds}
              onBack={() => setCompareOpen(false)}
              onOpenAskEv8nt={() => setAskOpen(true)}
              onCreateEnquiry={() => {
                setCompareOpen(false);
                setMktTab('enquiries');
              }}
            />
          ) : mktTab === 'explore' ? (
            <ApprovedResultsScreen
              theme={theme}
              category={resultsCategory}
              city={resultsCity}
              onBack={() => setMktTab('home')}
              onOpenAskEv8nt={() => setAskOpen(true)}
              onOpenCompare={(ids) => {
                setCompareIds(ids);
                setCompareOpen(true);
              }}
              onOpenBusiness={openBusinessMicrosite}
            />
          ) : (
            <MarketplaceHomeScreen
              theme={theme}
              activeTab={mktTab}
              userId={userSession?.userId}
              onSelectTab={(t) => {
                setCompareOpen(false);
                setMktTab(t);
              }}
              onOpenAskEv8nt={() => setAskOpen(true)}
              onOpenResults={(cat, city) => {
                setResultsCategory(cat);
                setResultsCity(city);
                setCompareOpen(false);
                setMktTab('explore');
              }}
              onOpenCompare={(ids) => {
                setCompareIds(ids);
                setCompareOpen(true);
              }}
              onOpenBusiness={openBusinessMicrosite}
              onOpenAuthCheckout={() => setShowAuth(true)}
            />
          )
        ) : wsTab === 'scan' ? (
          <LiveQrScannerScreen
            theme={theme}
            shell={shell}
            eventId={ctxIds.eventId}
            scannerUserId={userSession?.userId ?? ctxIds.ownerUserId}
          />
        ) : wsTab === 'venue' ? (
          <MobilityAndVenueScreen
            theme={theme}
            eventId={ctxIds.eventId}
            workspaceId={ctxIds.workspaceId}
            ownerUserId={userSession?.userId ?? ctxIds.ownerUserId}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'ops' ? (
          <ExtendedOpsCampaignsScreen
            theme={theme}
            workspaceId={ctxIds.workspaceId}
            eventId={ctxIds.eventId}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'directory' ? (
          <WorkspaceDirectoryHierarchyScreen
            theme={theme}
            workspaceId={ctxIds.workspaceId}
            actorUserId={userSession?.userId ?? ctxIds.ownerUserId}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'governance' ? (
          <GovernanceAndClosureScreen
            theme={theme}
            eventId={ctxIds.eventId}
            workspaceId={ctxIds.workspaceId}
            actorUserId={userSession?.userId ?? ctxIds.ownerUserId}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'campaigns' ? (
          <CampaignsAndChatScreen
            theme={theme}
            workspaceId={ctxIds.workspaceId}
            eventId={ctxIds.eventId}
            senderUserId={userSession?.userId ?? ctxIds.ownerUserId}
            channels={ctxIds.channels}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'companion' ? (
          <GuestCompanionScreen
            theme={theme}
            guestName="Riya Shah"
            eventName="EV8NT Leadership Summit 2026"
            companionToken="demo-guest-pass-riya"
            checkedIn={false}
            hostReleasedSeat={false}
            roomDisclosed={false}
            eventId={ctxIds.eventId}
            workspaceId={ctxIds.workspaceId}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'microsite' ? (
          <BusinessMicrositeScreen
            theme={theme}
            establishmentName={activeBusiness.name}
            slug={activeBusiness.slug}
            city="Mumbai"
            minInr={500000}
            basis="Event"
            userId={userSession?.userId}
            requesterEstablishmentId={ctxIds.establishmentId}
            onBack={() => {
              setDomain('marketplace');
              setMktTab('home');
            }}
            onRaiseEnquiry={() => {
              setDomain('marketplace');
              setMktTab('enquiries');
            }}
          />
        ) : wsTab === 'admin' ? (
          <ProviderAdminScreen
            theme={theme}
            actorUserId={userSession?.userId ?? ctxIds.ownerUserId}
            onBack={() => setWsTab('overview')}
          />
        ) : wsTab === 'theme' ? (
          <ReportsAndThemeScreen
            theme={theme}
            palette={palette}
            mode={mode}
            treatment={treatment}
            onBack={() => setWsTab('overview')}
            onChangeTheme={(next) => {
              if (next.palette) setPalette(next.palette);
              if (next.mode) setMode(next.mode);
              if (next.treatment) setTreatment(next.treatment);
              shell.setThemePreference(next);
            }}
          />
        ) : (
          <WorkspaceOpsScreen
            theme={theme}
            section={wsTab}
            userId={userSession?.userId}
            onOpenAskEv8nt={() => setAskOpen(true)}
            onNavigate={(target) => setWsTab(target)}
          />
        )}
      </View>

      {/* Live Ask EV8NT Sheet */}
      <AskEv8ntSheet
        theme={theme}
        visible={askOpen}
        onClose={() => setAskOpen(false)}
        callerUserId={userSession?.userId ?? ctxIds.ownerUserId}
        workspaceId={ctxIds.workspaceId}
        eventId={ctxIds.eventId}
      />

      {/* Actionable Notifications Centre */}
      <SheetModal theme={theme} visible={notifOpen} title="Notifications" onClose={() => setNotifOpen(false)}>
        {[
          { title: 'Event Check-In Wallet Ready', msg: 'First 50 distinct check-ins are free; scanning continues safely even on low balance.', tone: 'success' as const, nav: () => { setDomain('workspace'); setWsTab('scan'); } },
          { title: 'Legal Policy Re-Acceptance', msg: 'Review plain-language synopsis and full text before any UPI QR payment.', tone: 'info' as const, nav: () => setShowAuth(true) },
          { title: 'Pending Task & Licence Checks', msg: 'Ensure obtained licence copies are attached before marking Obtained.', tone: 'warning' as const, nav: () => { setDomain('workspace'); setWsTab('governance'); } },
          { title: 'Bulk Operations Centre Ready', msg: 'Preview CSV imports and resolve ambiguous guest rows before committing.', tone: 'accent' as const, nav: () => { setDomain('workspace'); setWsTab('venue'); } },
        ].map((n, i) => (
          <SurfaceCard
            key={i}
            theme={theme}
            onPress={() => {
              setNotifOpen(false);
              n.nav();
            }}
          >
            <StatusBadge theme={theme} label={n.title} tone={n.tone} />
            <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 17 }}>{n.msg}</Text>
          </SurfaceCard>
        ))}
      </SheetModal>

      {/* Signature 6-Tab Marketplace / 5-Tab Workspace Bottom Navigation Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: c.canvas,
            borderTopColor: c.divider,
            paddingBottom: Platform.OS === 'android' ? 14 : 0,
            height: Platform.OS === 'android' ? 78 : 68,
          },
        ]}
      >
        {domain === 'marketplace'
          ? EV8NT_NAVIGATION.marketplaceTabs.map((tab) => {
              const isSwitch = tab.id === 'workspace';
              const active = !isSwitch && mktTab === tab.id;
              const tint = active || isSwitch ? c.accent : c.muted;
              return (
                <Pressable
                  key={tab.id}
                  style={[
                    styles.tabBtn,
                    isSwitch && { flex: 1.24, borderLeftWidth: 1, borderLeftColor: c.divider },
                  ]}
                  onPress={() => {
                    setShowAuth(false);
                    setCompareOpen(false);
                    if (isSwitch) {
                      setDomain('workspace');
                      shell.switchDomain('workspace');
                    } else {
                      setMktTab(tab.id as typeof mktTab);
                    }
                  }}
                >
                  {active && <View style={[styles.activeTopPill, { backgroundColor: c.accent }]} />}
                  {renderMktIcon(tab.id, tint)}
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabLabel,
                      { color: tint, fontWeight: active || isSwitch ? '700' : '500' },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })
          : EV8NT_NAVIGATION.workspaceTabs.map((tab) => {
              const isSwitch = tab.id === 'marketplace';
              const active = !isSwitch && wsTab === tab.id;
              const tint = active || isSwitch ? c.accent : c.muted;
              return (
                <Pressable
                  key={tab.id}
                  style={[
                    styles.tabBtn,
                    isSwitch && { borderLeftWidth: 1, borderLeftColor: c.divider },
                  ]}
                  onPress={() => {
                    if (isSwitch) {
                      setDomain('marketplace');
                      shell.switchDomain('marketplace');
                    } else {
                      setWsTab(tab.id as 'overview' | 'events' | 'scan' | 'tasks');
                    }
                  }}
                >
                  {active && <View style={[styles.activeTopPill, { backgroundColor: c.accent }]} />}
                  {renderWsIcon(tab.id, tint)}
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabLabel,
                      { color: tint, fontWeight: active || isSwitch ? '700' : '500' },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    height: 60,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: { width: 96, height: 34 },
  profileBtn: { padding: 4 },
  subNav: { maxHeight: 44, borderBottomWidth: 1 },
  subChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  body: { flex: 1 },
  bottomBar: {
    height: 68,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3,
    position: 'relative',
  },
  activeTopPill: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 30,
    height: 3,
    borderRadius: 999,
  },
  tabLabel: { fontSize: 10 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(32,20,26,0.52)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalSub: { fontSize: 13, lineHeight: 18 },
  modeRow: { flexDirection: 'row', gap: 10 },
  modePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  paletteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  palettePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.25,
  },
  swatchDot: { width: 11, height: 11, borderRadius: 6 },
  primaryBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
