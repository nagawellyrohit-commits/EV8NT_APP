import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function AuthBillingScreen(props: {
  theme: ResolvedTheme;
  onAuthenticated: (session: { userId: string; fullName: string; personalQr: string }) => void;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [mobile, setMobile] = useState('+919820000002');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [personalQr, setPersonalQr] = useState<string | null>(null);
  const [upiUri, setUpiUri] = useState<string | null>(null);

  const handleRequestOtp = async () => {
    setStatusMsg('Requesting OTP via EV8NT API...');
    try {
      const res = await api.requestOtp(mobile, 'login');
      setChallengeId(res.challengeId);
      if (res.sandboxOtp) setOtpCode(res.sandboxOtp);
      setStatusMsg(`OTP dispatched (Sandbox OTP prefilled: ${res.sandboxOtp ?? 'check SMS'}).`);
    } catch (e) {
      setStatusMsg(`OTP Error: ${String(e)}`);
    }
  };

  const handleVerifyOtp = async () => {
    if (!challengeId) return;
    setStatusMsg('Verifying mobile identity...');
    try {
      const res = await api.verifyOtp({ challengeId, mobileE164: mobile, otpCode });
      setPersonalQr(res.personalOperationalQr);
      setStatusMsg(`Verified ${res.user.fullName} — Universal Personal QR issued.`);
      props.onAuthenticated({
        userId: res.user.id,
        fullName: res.user.fullName,
        personalQr: res.personalOperationalQr,
      });

      // Attempt UPI QR checkout to verify LBS-R04 451 gate or generate ₹4,248 QR
      try {
        const intent = await api.createUpiIntent({
          idempotencyKey: `mob-ps-${Date.now()}`,
          chargeType: 'PS',
          beneficiaryUserId: res.user.id,
          payerUserId: res.user.id,
        });
        if (intent.qr?.upiUri) setUpiUri(intent.qr.upiUri);
      } catch (err) {
        const httpErr = err as Error & { status?: number };
        if (httpErr.status === 451) {
          setStatusMsg('HTTP 451 Enforced (LBS-R04): Accept current Legal Terms personally before UPI QR checkout.');
        }
      }
    } catch (e) {
      setStatusMsg(`Verification Error: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Mobile OTP & UPI Subscription</Text>
      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.label, { color: c.muted }]}>Mobile Number (E.164)</Text>
        <TextInput value={mobile} onChangeText={setMobile} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={handleRequestOtp}>
          <Text style={styles.ctaText}>Send OTP</Text>
        </Pressable>

        {challengeId && (
          <>
            <Text style={[styles.label, { color: c.muted, marginTop: 10 }]}>6-Digit OTP</Text>
            <TextInput value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" style={[styles.input, { borderColor: c.divider, color: c.text }]} />
            <Pressable style={[styles.cta, { backgroundColor: '#237A57' }]} onPress={handleVerifyOtp}>
              <Text style={styles.ctaText}>Verify Identity & Issue Personal QR</Text>
            </Pressable>
          </>
        )}
        {Boolean(statusMsg) && <Text style={[styles.status, { color: c.accent }]}>{statusMsg}</Text>}
      </View>

      {personalQr && (
        <View style={[styles.opaqueQrCard]}>
          <Text style={styles.qrTitle}>Universal Personal Operational QR (U_OP · Opaque High-Contrast)</Text>
          <Text style={styles.qrToken}>{personalQr}</Text>
        </View>
      )}

      {upiUri && (
        <View style={[styles.opaqueQrCard]}>
          <Text style={styles.qrTitle}>Annual Primary Subscription UPI QR (₹3,600 + 18% GST = ₹4,248)</Text>
          <Text style={styles.qrToken}>{upiUri}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 22, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8 },
  label: { fontSize: 12.5, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14 },
  cta: { paddingVertical: 13, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  status: { fontSize: 12.5, fontWeight: '600', marginTop: 6 },
  opaqueQrCard: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#302129', borderRadius: 14, padding: 16, gap: 6 },
  qrTitle: { color: '#111111', fontWeight: '700', fontSize: 13.5 },
  qrToken: { color: '#30272D', fontSize: 11.5, fontFamily: 'monospace' },
});
