import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { QrCode, Search, UserPlus, Users } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { parseEv8ntQrCode } from '../services/device-services';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  EmptyState,
  FeedbackBanner,
  FormField,
  ScreenHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

export function WorkspaceDirectoryHierarchyScreen(props: {
  theme: ResolvedTheme;
  workspaceId?: string;
  actorUserId?: string;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'all' | 'team' | 'client' | 'vendor'>('all');
  const [search, setSearch] = useState('');
  const [records, setRecords] = useState<
    Array<{ id: string; displayName: string; recordType: string; mobileE164?: string; designation?: string | null; accessState: string }>
  >([]);
  const [members, setMembers] = useState<Array<{ id: string; userId: string; contextualRoleType: string; reportingManagerMembershipId?: string | null }>>([]);
  const [msg, setMsg] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');
  const [mgrTargetId, setMgrTargetId] = useState('');
  const [mgrId, setMgrId] = useState('');
  const [disassocPaId, setDisassocPaId] = useState('');

  const [qrOpen, setQrOpen] = useState(false);
  const [qrInput, setQrInput] = useState('ev8nt://u/dev-qr-scanner-003');
  const [role, setRole] = useState<'team' | 'client' | 'vendor' | 'partner'>('team');

  const [addOpen, setAddOpen] = useState(false);
  const [dirName, setDirName] = useState('');
  const [dirMob, setDirMob] = useState('+919820010010');
  const [dirDesig, setDirDesig] = useState('');

  const loadData = async () => {
    if (!props.workspaceId) return;
    try {
      const [dir, mem] = await Promise.all([
        api.listDirectory(props.workspaceId),
        api.listMembers(props.workspaceId),
      ]);
      setRecords(dir);
      setMembers(mem);
    } catch {
      // Keep graceful empty state
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [props.workspaceId]);

  const handleValidateQr = async () => {
    const parsed = parseEv8ntQrCode(qrInput);
    if (!parsed.valid || parsed.scope !== 'U_OP') {
      setTone('error');
      setMsg('Please provide a valid personal EV8NT onboarding QR code.');
      return;
    }
    if (props.workspaceId && props.actorUserId) {
      try {
        await api.onboardViaPersonalQr(props.workspaceId, {
          actorUserId: props.actorUserId,
          personalQrUri: qrInput,
          contextualRoleType: role,
          permissions: ['task:execute'],
        });
        setQrOpen(false);
        setTone('success');
        setMsg(`Onboarded successfully as ${role[0]!.toUpperCase() + role.slice(1)}.`);
        await loadData();
        return;
      } catch (e) {
        setTone('warning');
        setMsg(`Onboarding check: ${String(e)}`);
        return;
      }
    }
    setQrOpen(false);
    setTone('success');
    setMsg(`Verified personal QR (${parsed.entityId}) for ${role} role. Sign in to complete activation.`);
  };

  const handleAddRecord = async () => {
    if (!dirName.trim() || !props.workspaceId) return;
    try {
      await api.addDirectoryRecord(props.workspaceId, {
        recordType: role === 'partner' ? 'team' : role,
        displayName: dirName.trim(),
        mobileE164: dirMob.trim(),
        designation: dirDesig.trim() || undefined,
      });
      setDirName('');
      setDirDesig('');
      setAddOpen(false);
      setTone('success');
      setMsg('Contact added to directory.');
      await loadData();
    } catch (e) {
      setTone('error');
      setMsg(`Could not add contact: ${String(e)}`);
    }
  };

  const handleAssignManager = async () => {
    if (!props.workspaceId || !mgrTargetId.trim()) return;
    try {
      await api.updateReportingManager(props.workspaceId, mgrTargetId.trim(), mgrId.trim() || null);
      setTone('success');
      setMsg('Reporting line updated.');
      await loadData();
    } catch (e) {
      setTone('error');
      setMsg(`Hierarchy check blocked update (e.g. circular chain): ${String(e)}`);
    }
  };

  const handleDisassociate = async (beneficiaryUserId: string) => {
    if (!props.workspaceId || !props.actorUserId || !disassocPaId.trim()) {
      setTone('warning');
      setMsg('Enter the Paid Association ID to evaluate disassociation rules.');
      return;
    }
    try {
      await api.enforceDisassociation(props.workspaceId, beneficiaryUserId, disassocPaId.trim(), props.actorUserId);
      setTone('success');
      setMsg('Disassociation evaluated under the earlier-of-two continuity rule.');
      await loadData();
    } catch (e) {
      setTone('error');
      setMsg(`Disassociation check failed: ${String(e)}`);
    }
  };

  const filtered = records.filter((r) => {
    if (tab !== 'all' && r.recordType !== tab) return false;
    if (search.trim()) {
      return r.displayName.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Team, Clients & Vendors"
        subtitle="Manage your directory, personal QR onboarding, and reporting lines."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <FeedbackBanner theme={props.theme} message={msg} tone={tone} />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <ActionButton
            theme={props.theme}
            label="Onboard via QR"
            icon={<QrCode size={16} color="#FFFFFF" />}
            onPress={() => setQrOpen(true)}
            style={{ flex: 1 }}
          />
          <ActionButton
            theme={props.theme}
            label="Add Contact"
            variant="secondary"
            icon={<UserPlus size={16} color={c.accent} />}
            onPress={() => setAddOpen(true)}
            style={{ flex: 1 }}
          />
        </View>

        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'all', label: 'All' },
            { id: 'team', label: 'Team' },
            { id: 'client', label: 'Clients' },
            { id: 'vendor', label: 'Vendors' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <View style={[styles.searchRow, { borderColor: c.divider }]}>
          <Search size={17} color={c.muted} />
          <View style={{ flex: 1 }}>
            <FormField
              theme={props.theme}
              label=""
              value={search}
              onChangeText={setSearch}
              placeholder="Search contacts..."
            />
          </View>
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            theme={props.theme}
            icon={<Users size={20} color={c.accent} />}
            title="No Contacts Found"
            message="Add a team member, client, or vendor contact or onboard them using their personal EV8NT QR."
            actionLabel="Add Contact"
            onAction={() => setAddOpen(true)}
          />
        ) : (
          filtered.map((rec) => (
            <SurfaceCard key={rec.id} theme={props.theme}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>{rec.displayName}</Text>
                  <Text style={{ fontSize: 12.5, color: c.muted }}>
                    {rec.designation ? `${rec.designation} · ` : ''}
                    {rec.mobileE164 ?? 'Verified contact'}
                  </Text>
                </View>
                <StatusBadge
                  theme={props.theme}
                  label={rec.recordType[0]!.toUpperCase() + rec.recordType.slice(1)}
                  tone={rec.recordType === 'team' ? 'accent' : rec.recordType === 'vendor' ? 'info' : 'neutral'}
                />
              </View>
              <StatusBadge
                theme={props.theme}
                label={rec.accessState === 'active' ? 'Active Workspace Access' : 'Directory Contact Only'}
                tone={rec.accessState === 'active' ? 'success' : 'neutral'}
              />
            </SurfaceCard>
          ))
        )}

        {members.length > 0 && (
          <SurfaceCard theme={props.theme}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>
              Active Workspace Members &amp; Hierarchy ({members.length})
            </Text>
            {members.map((m) => (
              <View key={m.id} style={{ gap: 6, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: 8 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12.5, color: c.text, flex: 1 }}>
                    Member: {m.id.slice(0, 8)}… {m.reportingManagerMembershipId ? `→ Mgr ${m.reportingManagerMembershipId.slice(0, 6)}…` : '(Top Level)'}
                  </Text>
                  <StatusBadge theme={props.theme} label={m.contextualRoleType} tone="accent" />
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <ActionButton
                    theme={props.theme}
                    label="Set as Target"
                    variant="outline"
                    compact
                    onPress={() => setMgrTargetId(m.id)}
                  />
                  <ActionButton
                    theme={props.theme}
                    label="Disassociate PA"
                    variant="outline"
                    compact
                    onPress={() => handleDisassociate(m.userId)}
                  />
                </View>
              </View>
            ))}
            <FormField theme={props.theme} label="Target Membership ID" value={mgrTargetId} onChangeText={setMgrTargetId} placeholder="Tap Set as Target above" />
            <FormField theme={props.theme} label="Reporting Manager Membership ID (blank = top)" value={mgrId} onChangeText={setMgrId} placeholder="Optional manager membership ID" />
            <FormField theme={props.theme} label="Paid Association ID (for Disassociation)" value={disassocPaId} onChangeText={setDisassocPaId} placeholder="Optional PA UUID" />
            <ActionButton theme={props.theme} label="Update Reporting Manager" compact onPress={handleAssignManager} />
          </SurfaceCard>
        )}
      </ScrollView>

      <SheetModal theme={props.theme} visible={qrOpen} title="Personal QR Onboarding" onClose={() => setQrOpen(false)}>
        <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
          Paste or scan a member’s personal EV8NT QR code to verify their identity and assign a workspace role.
        </Text>
        <FormField theme={props.theme} label="Personal QR Code" value={qrInput} onChangeText={setQrInput} />
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'team', label: 'Team' },
            { id: 'client', label: 'Client' },
            { id: 'vendor', label: 'Vendor' },
            { id: 'partner', label: 'Partner' },
          ]}
          activeId={role}
          onChange={setRole}
        />
        <ActionButton theme={props.theme} label="Verify & Onboard" onPress={handleValidateQr} />
      </SheetModal>

      <SheetModal theme={props.theme} visible={addOpen} title="Add Directory Contact" onClose={() => setAddOpen(false)}>
        <FormField theme={props.theme} label="Full Name" value={dirName} onChangeText={setDirName} placeholder="Contact or Vendor Name" />
        <FormField theme={props.theme} label="Mobile Number" value={dirMob} onChangeText={setDirMob} placeholder="+919820010010" keyboardType="phone-pad" />
        <FormField theme={props.theme} label="Role / Designation" value={dirDesig} onChangeText={setDirDesig} placeholder="e.g. Production Manager" />
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'team', label: 'Team' },
            { id: 'client', label: 'Client' },
            { id: 'vendor', label: 'Vendor' },
          ]}
          activeId={role === 'partner' ? 'team' : role}
          onChange={(r) => setRole(r)}
        />
        <ActionButton theme={props.theme} label="Save Contact" onPress={handleAddRecord} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4 },
});
