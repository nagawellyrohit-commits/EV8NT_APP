import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BadgeCheck,
  Calculator,
  FileCheck2,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient, setMobileAuthSession, type MobileLegalDoc } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
  QrMatrixGraphic,
  ScreenHeader,
  SegmentedTabs,
  SheetModal,
  StatusBadge,
  SurfaceCard,
  formatInr,
} from '../components/Ev8ntUi';

export function AuthBillingScreen(props: {
  theme: ResolvedTheme;
  existingSession?: { userId: string; fullName: string; personalQr: string; sessionId?: string } | null;
  onAuthenticated: (session: { userId: string; fullName: string; personalQr: string; sessionId?: string }) => void;
  onSignedOut?: () => void;
  onBack?: () => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'signin' | 'plans' | 'wallet'>(props.existingSession ? 'plans' : 'signin');

  const [mobile, setMobile] = useState('+919820000002');
  const [fullName, setFullName] = useState('');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const [userId, setUserId] = useState<string | null>(props.existingSession?.userId ?? null);
  const [personalQr, setPersonalQr] = useState<string | null>(props.existingSession?.personalQr ?? null);
  const [upiUri, setUpiUri] = useState<string | null>(null);
  const [upiLabel, setUpiLabel] = useState<string>('');

  const [legalDocs, setLegalDocs] = useState<MobileLegalDoc[]>([]);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [acceptedDocIds, setAcceptedDocIds] = useState<string[]>([]);
  const [reassignPsId, setReassignPsId] = useState('');
  const [reassignToUserId, setReassignToUserId] = useState('');

  const [tariff, setTariff] = useState<{
    psTotal: number;
    psBase: number;
    paTotal: number;
    paBase: number;
    freeThreshold: number;
    perGuestBase: number;
  }>({ psTotal: 4248, psBase: 3600, paTotal: 177, paBase: 150, freeThreshold: 50, perGuestBase: 10 });

  const [guestCount, setGuestCount] = useState('240');
  const [walletDeposit, setWalletDeposit] = useState('5000');
  const [walletPreview, setWalletPreview] = useState<{
    billableGuests: number;
    totalChargeInr: number;
    remainingBalanceInr: number;
    taxConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    api
      .getTariffs()
      .then((t) =>
        setTariff({
          psTotal: t.primarySubscription.grossInr,
          psBase: t.primarySubscription.baseInr,
          paTotal: t.paidAssociationOneMonth.grossInr,
          paBase: t.paidAssociationOneMonth.baseInr,
          freeThreshold: t.guestCheckinRule.freeThreshold,
          perGuestBase: t.guestCheckinRule.perAdditionalDistinctGuestInr,
        }),
      )
      .catch(() => {});
  }, []);

  const handleRequestOtp = async () => {
    setBusy(true);
    setFeedback('');
    try {
      const res = await api.requestOtp(mobile.trim(), 'login');
      setChallengeId(res.challengeId);
      if (res.sandboxOtp) setOtpCode(res.sandboxOtp);
      setFeedbackTone('success');
      setFeedback(
        res.sandboxOtp
          ? `Verification code sent. Development code ready: ${res.sandboxOtp}`
          : 'Verification code sent via SMS.',
      );
    } catch (e) {
      setFeedbackTone('error');
      setFeedback(`Could not send verification code: ${String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!challengeId) return;
    setBusy(true);
    setFeedback('');
    try {
      const res = await api.verifyOtp({
        challengeId,
        mobileE164: mobile.trim(),
        otpCode: otpCode.trim(),
        fullName: fullName.trim() || undefined,
      });
      setMobileAuthSession({ accessToken: res.accessToken, userId: res.user.id });
      setUserId(res.user.id);
      setPersonalQr(res.personalOperationalQr);
      setFeedbackTone('success');
      setFeedback(`Welcome, ${res.user.fullName}. Your personal EV8NT QR pass is active.`);
      props.onAuthenticated({
        userId: res.user.id,
        fullName: res.user.fullName,
        personalQr: res.personalOperationalQr,
        sessionId: res.sessionId,
      });
      setTab('plans');
    } catch (e) {
      setFeedbackTone('error');
      setFeedback(`Verification failed: ${String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const startCheckout = async (chargeType: 'PS' | 'PA', months?: number) => {
    if (!userId) {
      setFeedbackTone('warning');
      setFeedback('Please sign in with your mobile number first.');
      setTab('signin');
      return;
    }
    setBusy(true);
    setFeedback('');
    try {
      const intent = await api.createUpiIntent({
        idempotencyKey: `mob-${chargeType}-${Date.now()}`,
        chargeType,
        beneficiaryUserId: userId,
        payerUserId: userId,
        months,
      });
      if (intent.qr?.upiUri) {
        setUpiUri(intent.qr.upiUri);
        setUpiLabel(
          chargeType === 'PS'
            ? `Annual Primary Subscription · ${formatInr(tariff.psTotal)} incl. GST`
            : `Paid Association (${months ?? 1} mo) · ${formatInr(tariff.paTotal * (months ?? 1))} incl. GST`,
        );
        setFeedbackTone('success');
        setFeedback('Scan the UPI QR below using any UPI app to complete payment.');
      }
    } catch (err) {
      const httpErr = err as Error & { status?: number };
      if (httpErr.status === 451) {
        try {
          const docs = await api.getActiveLegalDocuments();
          setLegalDocs(docs);
          setAcceptedDocIds(docs.map((d) => d.id));
          setLegalModalOpen(true);
          setFeedbackTone('warning');
          setFeedback('Please review and accept the latest EV8NT Terms before proceeding to payment.');
        } catch {
          setFeedbackTone('warning');
          setFeedback('Please accept the current EV8NT Terms & Policies before payment.');
        }
      } else {
        setFeedbackTone('error');
        setFeedback(`Checkout error: ${String(err)}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const acceptLegalAndRetry = async () => {
    if (!userId || acceptedDocIds.length === 0) return;
    setBusy(true);
    try {
      await api.acceptLegalConsents(userId, acceptedDocIds, 'subscriber');
      setLegalModalOpen(false);
      setFeedbackTone('success');
      setFeedback('Policies accepted. Tap Subscribe to generate your UPI QR code.');
    } catch (e) {
      setFeedbackTone('error');
      setFeedback(`Could not record acceptance: ${String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (props.existingSession?.sessionId) {
      await api.logout(props.existingSession.sessionId).catch(() => {});
    }
    setMobileAuthSession({ accessToken: null, userId: null });
    setUserId(null);
    setPersonalQr(null);
    setChallengeId(null);
    setFeedbackTone('info');
    setFeedback('Signed out safely.');
    setTab('signin');
    props.onSignedOut?.();
  };

  const handleReassignPs = async () => {
    if (!userId || !reassignPsId.trim() || !reassignToUserId.trim()) {
      setFeedbackTone('warning');
      setFeedback('Enter both the Subscription ID and replacement User ID.');
      return;
    }
    try {
      await api.reassignPrimarySubscription(reassignPsId.trim(), userId, reassignToUserId.trim());
      setReassignPsId('');
      setReassignToUserId('');
      setFeedbackTone('success');
      setFeedback('Primary Subscription reassigned while preserving original expiry.');
    } catch (e) {
      setFeedbackTone('error');
      setFeedback(`Reassignment failed: ${String(e)}`);
    }
  };

  const openLegalCentre = async () => {
    try {
      const docs = await api.getActiveLegalDocuments();
      setLegalDocs(docs);
      setAcceptedDocIds(docs.map((d) => d.id));
      setLegalModalOpen(true);
    } catch {
      setFeedbackTone('warning');
      setFeedback('Could not load policy centre right now.');
    }
  };

  const calculateWallet = async () => {
    try {
      const res = await api.previewEventWallet(Number(guestCount) || 0, Number(walletDeposit) || 0);
      setWalletPreview({
        billableGuests: res.chargeableDistinctCount,
        totalChargeInr: res.totalChargeInr,
        remainingBalanceInr: res.surplusInr > 0 ? res.surplusInr : -res.shortfallInr,
        taxConfigured: res.taxConfigured,
      });
    } catch {
      const g = Number(guestCount) || 0;
      const dep = Number(walletDeposit) || 0;
      const billable = Math.max(0, g - tariff.freeThreshold);
      const total = Math.round(billable * tariff.perGuestBase);
      setWalletPreview({
        billableGuests: billable,
        totalChargeInr: total,
        remainingBalanceInr: dep - total,
        taxConfigured: false,
      });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Account & Subscriptions"
        subtitle="Verify your mobile identity, manage your plan, or access your personal QR."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'signin', label: 'Sign In' },
            { id: 'plans', label: 'Plans & QR' },
            { id: 'wallet', label: 'Event Billing' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <FeedbackBanner theme={props.theme} message={feedback} tone={feedbackTone} />

        {tab === 'signin' && (
          <>
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <Smartphone size={20} color={c.accent} />
                <Text style={[styles.cardTitle, { color: c.text }]}>Mobile Verification</Text>
              </View>
              <FormField
                theme={props.theme}
                label="Mobile Number"
                value={mobile}
                onChangeText={setMobile}
                placeholder="+919820000002"
                keyboardType="phone-pad"
              />
              {!challengeId ? (
                <ActionButton theme={props.theme} label="Send One-Time Code" loading={busy} onPress={handleRequestOtp} />
              ) : (
                <>
                  <FormField
                    theme={props.theme}
                    label="Full Name (for new accounts)"
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Optional"
                  />
                  <FormField
                    theme={props.theme}
                    label="6-Digit Verification Code"
                    value={otpCode}
                    onChangeText={setOtpCode}
                    placeholder="Enter OTP"
                    keyboardType="number-pad"
                  />
                  <ActionButton theme={props.theme} label="Verify & Continue" variant="success" loading={busy} onPress={handleVerifyOtp} />
                  <ActionButton theme={props.theme} label="Resend Code" variant="outline" compact onPress={handleRequestOtp} />
                </>
              )}
            </SurfaceCard>

            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <ShieldCheck size={18} color={c.success} />
                <Text style={[styles.cardTitle, { color: c.text, fontSize: 14 }]}>Quick Demo Roles</Text>
              </View>
              <Text style={{ fontSize: 12.5, color: c.muted }}>
                Tap any account to prefill your development login number.
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[
                  ['+919820000002', 'Subscriber Owner'],
                  ['+919820000003', 'Team Scanner'],
                  ['+919820000001', 'Provider Admin'],
                ].map(([num, label]) => (
                  <Pressable
                    key={num}
                    onPress={() => {
                      setMobile(num!);
                      setChallengeId(null);
                    }}
                    style={[styles.roleChip, { borderColor: c.divider }]}
                  >
                    <Text style={{ color: c.accent, fontSize: 12, fontWeight: '700' }}>{label}</Text>
                    <Text style={{ color: c.muted, fontSize: 11 }}>{num}</Text>
                  </Pressable>
                ))}
              </View>
            </SurfaceCard>
          </>
        )}

        {tab === 'plans' && (
          <>
            {personalQr && (
              <View style={styles.opaqueCard}>
                <View style={styles.rowGap}>
                  <QrCode size={18} color="#302129" />
                  <Text style={styles.opaqueTitle}>Your Personal Onboarding QR</Text>
                </View>
                <QrMatrixGraphic value={personalQr} size={148} />
                <Text style={styles.opaqueSub}>
                  Share this QR only when joining a workspace, team, client, or vendor role.
                </Text>
                <Text style={styles.opaqueCode}>{personalQr}</Text>
              </View>
            )}

            <SurfaceCard theme={props.theme}>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <BadgeCheck size={20} color={c.accent} />
                  <Text style={[styles.cardTitle, { color: c.text }]}>Primary Subscription</Text>
                </View>
                <StatusBadge theme={props.theme} label="Annual" tone="accent" />
              </View>
              <Text style={[styles.priceHero, { color: c.text }]}>
                {formatInr(tariff.psBase)} <Text style={[styles.priceSub, { color: c.muted }]}>/ year + GST ({formatInr(tariff.psTotal)} total)</Text>
              </Text>
              <Text style={{ color: c.muted, fontSize: 12.5, lineHeight: 18 }}>
                Unlocks direct marketplace enquiries, business messaging, workspace operations, team collaboration, and reporting.
              </Text>
              <ActionButton theme={props.theme} label="Subscribe via UPI QR" loading={busy} onPress={() => startCheckout('PS')} />
            </SurfaceCard>

            <SurfaceCard theme={props.theme}>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <FileCheck2 size={20} color={c.information} />
                  <Text style={[styles.cardTitle, { color: c.text }]}>Paid Association</Text>
                </View>
                <StatusBadge theme={props.theme} label="Monthly" tone="info" />
              </View>
              <Text style={[styles.priceHero, { color: c.text }]}>
                {formatInr(tariff.paBase)} <Text style={[styles.priceSub, { color: c.muted }]}>/ month + GST ({formatInr(tariff.paTotal)} total)</Text>
              </Text>
              <Text style={{ color: c.muted, fontSize: 12.5, lineHeight: 18 }}>
                Required to collaborate operationally inside a host business workspace alongside an active Primary Subscription.
              </Text>
              <ActionButton
                theme={props.theme}
                label="Add 1-Month Association (UPI)"
                variant="secondary"
                loading={busy}
                onPress={() => startCheckout('PA', 1)}
              />
            </SurfaceCard>

            {upiUri && (
              <View style={styles.opaqueCard}>
                <Text style={styles.opaqueTitle}>{upiLabel}</Text>
                <QrMatrixGraphic value={upiUri} size={172} />
                <Text style={styles.opaqueSub}>
                  Always displayed in high contrast for reliable banking app scanning.
                </Text>
                <Text style={styles.opaqueCode} numberOfLines={3}>
                  {upiUri}
                </Text>
              </View>
            )}

            <SurfaceCard theme={props.theme}>
              <Text style={[styles.cardTitle, { color: c.text }]}>Payer Subscription Reassignment</Text>
              <Text style={{ fontSize: 12, color: c.muted, lineHeight: 17 }}>
                Transfer a residual paid Primary Subscription term to a validated replacement user while preserving original expiry and audit history.
              </Text>
              <FormField theme={props.theme} label="Subscription ID" value={reassignPsId} onChangeText={setReassignPsId} placeholder="PS UUID" />
              <FormField theme={props.theme} label="Replacement User ID" value={reassignToUserId} onChangeText={setReassignToUserId} placeholder="User UUID" />
              <ActionButton theme={props.theme} label="Reassign Term" variant="secondary" onPress={handleReassignPs} />
            </SurfaceCard>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton theme={props.theme} label="Legal Centre" variant="outline" onPress={openLegalCentre} style={{ flex: 1 }} />
              {userId ? (
                <ActionButton theme={props.theme} label="Sign Out" variant="danger" onPress={handleLogout} style={{ flex: 1 }} />
              ) : null}
            </View>
          </>
        )}

        {tab === 'wallet' && (
          <SurfaceCard theme={props.theme}>
            <View style={styles.rowGap}>
              <Wallet size={20} color={c.accent} />
              <Text style={[styles.cardTitle, { color: c.text }]}>Event Guest Check-In Estimator</Text>
            </View>
            <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
              First {tariff.freeThreshold} distinct checked-in guests per event are included free. Gift scanning is always free.
            </Text>
            <FormField
              theme={props.theme}
              label="Expected Distinct Main Check-Ins"
              value={guestCount}
              onChangeText={setGuestCount}
              keyboardType="number-pad"
            />
            <FormField
              theme={props.theme}
              label="Event Wallet Deposit (₹)"
              value={walletDeposit}
              onChangeText={setWalletDeposit}
              keyboardType="number-pad"
            />
            <ActionButton
              theme={props.theme}
              label="Estimate Balance"
              icon={<Calculator size={16} color="#FFFFFF" />}
              onPress={calculateWallet}
            />
            {walletPreview && (
              <View style={[styles.estBox, { borderColor: c.divider }]}>
                <Text style={{ color: c.text, fontSize: 13 }}>
                  Billable Check-Ins: <Text style={{ fontWeight: '700' }}>{walletPreview.billableGuests}</Text>
                </Text>
                <Text style={{ color: c.text, fontSize: 13 }}>
                  Estimated Charge{walletPreview.taxConfigured ? ' (incl. GST)' : ' (excl. GST — pending tax config)'}:{' '}
                  <Text style={{ fontWeight: '700' }}>{formatInr(walletPreview.totalChargeInr)}</Text>
                </Text>
                <Text
                  style={{
                    color: walletPreview.remainingBalanceInr >= 0 ? c.success : c.warning,
                    fontSize: 13.5,
                    fontWeight: '700',
                  }}
                >
                  Remaining Wallet: {formatInr(walletPreview.remainingBalanceInr)}
                </Text>
              </View>
            )}
          </SurfaceCard>
        )}
      </ScrollView>

      <SheetModal theme={props.theme} visible={legalModalOpen} title="Accept Current Policies" onClose={() => setLegalModalOpen(false)}>
        <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
          Please review and accept the latest active EV8NT agreements personally before generating a payment QR.
        </Text>
        {legalDocs.map((doc) => (
          <View key={doc.id} style={[styles.docRow, { borderColor: c.divider }]}>
            <Text style={{ fontWeight: '700', fontSize: 13.5, color: c.text }}>
              {doc.title} ({doc.versionCode})
            </Text>
            <Text style={{ fontSize: 12, color: c.muted, lineHeight: 17 }}>{doc.synopsisMd}</Text>
            <Text style={{ fontSize: 11, color: c.accent, fontWeight: '600' }}>
              Full text &amp; synopsis audio read-aloud pending AWS Polly production credentials.
            </Text>
          </View>
        ))}
        <ActionButton theme={props.theme} label="I Accept All Listed Policies" loading={busy} onPress={acceptLegalAndRetry} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  priceHero: { fontSize: 22, fontWeight: '700' },
  priceSub: { fontSize: 13, fontWeight: '500' },
  roleChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, gap: 1 },
  opaqueCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#302129',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  opaqueTitle: { color: '#1A1317', fontWeight: '700', fontSize: 14.5, textAlign: 'center' },
  opaqueSub: { color: '#5A4F55', fontSize: 12, textAlign: 'center' },
  opaqueCode: { color: '#30272D', fontSize: 10.5, fontFamily: 'monospace', textAlign: 'center' },
  estBox: { borderTopWidth: 1, paddingTop: 10, gap: 5 },
  docRow: { borderWidth: 1, borderRadius: 11, padding: 12, gap: 4 },
});
