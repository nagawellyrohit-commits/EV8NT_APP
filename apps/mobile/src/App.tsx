import React, { useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  EV8NT_NAVIGATION,
  resolveTheme,
  type PaletteName,
  type SurfaceTreatment,
  type ThemeMode,
} from '@ev8nt/design-tokens';
import { MobileShellController, type ActiveDomain } from './shell';
import { MarketplaceHomeScreen } from './screens/MarketplaceHomeScreen';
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

/**
 * EV8NT Native Expo React Native Application Root (Android & iOS)
 * Preserves DEC-01 Marketplace-First Navigation:
 * - Opens directly into Public Marketplace Home without mandatory login
 * - Bottom-right permanent switch: My Workspace <-> Marketplace
 */
export default function App() {
  const shell = useMemo(() => new MobileShellController(), []);
  const [domain, setDomain] = useState<ActiveDomain>('marketplace');
  const [mktTab, setMktTab] = useState<'home' | 'explore' | 'saved' | 'enquiries' | 'chat'>('home');
  const [wsTab, setWsTab] = useState<'overview' | 'events' | 'scan' | 'tasks' | 'venue' | 'ops' | 'directory' | 'governance' | 'campaigns' | 'companion' | 'microsite' | 'theme'>('overview');
  const [showAuth, setShowAuth] = useState(false);
  const [palette, setPalette] = useState<PaletteName>('control');
  const [mode, setMode] = useState<ThemeMode>('light');
  const [treatment, setTreatment] = useState<SurfaceTreatment>('control-deck');
  const [userSession, setUserSession] = useState<{ userId: string; fullName: string; personalQr: string } | null>(null);

  const isScanner = domain === 'workspace' && wsTab === 'scan';
  const theme = resolveTheme({
    palette,
    mode,
    treatment,
    criticalSurface: isScanner ? 'qr-scanner' : undefined,
  });
  const c = theme.colors;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.canvas }]}>
      <StatusBar style="light" />
      <View style={[styles.header, { backgroundColor: c.header }]}>
        <View>
          <Text style={styles.brand}>EV8NT</Text>
          <Text style={styles.sub}>
            {domain === 'marketplace' ? 'Public Home · No Mandatory Login' : userSession ? userSession.fullName : 'My Workspace · Active PS'}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            if (domain === 'workspace') {
              setWsTab((prev) => (prev === 'theme' ? 'overview' : 'theme'));
            } else {
              setShowAuth((s) => !s);
            }
          }}
          style={styles.hdrBtn}
        >
          <Text style={styles.hdrBtnText}>{domain === 'workspace' ? (wsTab === 'theme' ? 'Back' : 'Theme & 136') : showAuth ? 'Close Auth' : 'OTP / PS'}</Text>
        </Pressable>
      </View>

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
              ['venue', 'Venue & Mobility'],
              ['ops', 'Extended Ops'],
              ['directory', 'Directory'],
              ['campaigns', 'Campaigns & Chat'],
              ['governance', 'Governance'],
              ['companion', 'Guest Pass'],
              ['microsite', 'Microsite'],
              ['theme', 'Theme & 136'],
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
            onAuthenticated={(sess) => {
              setUserSession(sess);
              setShowAuth(false);
            }}
          />
        ) : domain === 'marketplace' ? (
          <MarketplaceHomeScreen
            theme={theme}
            activeTab={mktTab}
            onOpenAuthCheckout={() => setShowAuth(true)}
          />
        ) : wsTab === 'scan' ? (
          <LiveQrScannerScreen
            theme={theme}
            shell={shell}
            eventId="demo-event-001"
            scannerUserId={userSession?.userId ?? 'dev-scanner-001'}
          />
        ) : wsTab === 'venue' ? (
          <MobilityAndVenueScreen
            theme={theme}
            eventId="demo-event-001"
            ownerUserId={userSession?.userId ?? 'dev-owner-001'}
          />
        ) : wsTab === 'ops' ? (
          <ExtendedOpsCampaignsScreen
            theme={theme}
            workspaceId="dev-workspace-001"
            eventId="demo-event-001"
          />
        ) : wsTab === 'directory' ? (
          <WorkspaceDirectoryHierarchyScreen
            theme={theme}
            workspaceId="dev-workspace-001"
            actorUserId={userSession?.userId}
          />
        ) : wsTab === 'governance' ? (
          <GovernanceAndClosureScreen theme={theme} eventId="demo-event-001" />
        ) : wsTab === 'campaigns' ? (
          <CampaignsAndChatScreen
            theme={theme}
            workspaceId="dev-workspace-001"
            eventId="demo-event-001"
            senderUserId={userSession?.userId}
          />
        ) : wsTab === 'companion' ? (
          <GuestCompanionScreen
            theme={theme}
            guestName="Riya Shah (Demo Guest)"
            eventName="EV8NT Leadership Summit 2026"
            companionToken="demo-guest-pass-riya"
            checkedIn={false}
            hostReleasedSeat={false}
            roomDisclosed={false}
          />
        ) : wsTab === 'microsite' ? (
          <BusinessMicrositeScreen
            theme={theme}
            establishmentName="Grand Meridian Ballroom"
            slug="grand-meridian-ballroom"
            city="Mumbai"
            minInr={500000}
            basis="Event"
            onRaiseEnquiry={() => {
              setDomain('marketplace');
              setMktTab('enquiries');
            }}
          />
        ) : wsTab === 'theme' ? (
          <ReportsAndThemeScreen
            theme={theme}
            palette={palette}
            mode={mode}
            treatment={treatment}
            onChangeTheme={(next) => {
              if (next.palette) setPalette(next.palette);
              if (next.mode) setMode(next.mode);
              if (next.treatment) setTreatment(next.treatment);
              shell.setThemePreference(next);
            }}
          />
        ) : (
          <WorkspaceOpsScreen theme={theme} section={wsTab} />
        )}
      </View>

      {/* Permanent DEC-01 Bottom Bar */}
      <View style={[styles.bottomBar, { backgroundColor: c.canvas, borderTopColor: c.divider }]}>
        {domain === 'marketplace'
          ? EV8NT_NAVIGATION.marketplaceTabs.map((tab) => {
              const isSwitch = tab.id === 'workspace';
              const active = !isSwitch && mktTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  style={[styles.tabBtn, isSwitch && { borderLeftWidth: 1, borderLeftColor: c.divider }]}
                  onPress={() => {
                    setShowAuth(false);
                    if (isSwitch) {
                      setDomain('workspace');
                      shell.switchDomain('workspace');
                    } else {
                      setMktTab(tab.id as typeof mktTab);
                    }
                  }}
                >
                  <Text style={[styles.tabLabel, { color: active || isSwitch ? c.accent : c.muted, fontWeight: active || isSwitch ? '700' : '500' }]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })
          : EV8NT_NAVIGATION.workspaceTabs.map((tab) => {
              const isSwitch = tab.id === 'marketplace';
              const active = !isSwitch && wsTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  style={[styles.tabBtn, isSwitch && { borderLeftWidth: 1, borderLeftColor: c.divider }]}
                  onPress={() => {
                    if (isSwitch) {
                      setDomain('marketplace');
                      shell.switchDomain('marketplace');
                    } else {
                      setWsTab(tab.id as 'overview' | 'events' | 'scan' | 'tasks');
                    }
                  }}
                >
                  <Text style={[styles.tabLabel, { color: active || isSwitch ? c.accent : c.muted, fontWeight: active || isSwitch ? '700' : '500' }]}>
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
  header: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', letterSpacing: 1 },
  sub: { color: '#E7A8C1', fontSize: 11.5 },
  hdrBtn: { backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  hdrBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  subNav: { maxHeight: 44, borderBottomWidth: 1 },
  subChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  body: { flex: 1 },
  bottomBar: { height: 68, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center' },
  tabBtn: { flex: 1, height: '100%', justifyContent: 'center', alignItems: 'center' },
  tabLabel: { fontSize: 10.5 },
});
