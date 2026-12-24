import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function CampaignsAndChatScreen(props: { theme: ResolvedTheme; workspaceId?: string; eventId?: string; senderUserId?: string }) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [templateApproved, setTemplateApproved] = useState(true);
  const [chatText, setChatText] = useState('');
  const [messages, setMessages] = useState<string[]>(['Stage rigging approved, doors open 08:30.']);
  const [campaignsCount, setCampaignsCount] = useState<number>(0);
  const [campaignNotice, setCampaignNotice] = useState('');

  useEffect(() => {
    if (props.eventId) {
      api
        .listChatThreads('event', props.eventId)
        .then((threads) => {
          const all = threads.flatMap((t) => t.messages.map((m) => m.bodyText));
          if (all.length > 0) setMessages(all.reverse());
        })
        .catch(() => {});
    }
    if (props.workspaceId) {
      api
        .listWorkspaceCampaigns(props.workspaceId)
        .then((d) => setCampaignsCount(d.campaigns.length))
        .catch(() => {});
    }
  }, [props.eventId, props.workspaceId]);

  const sendChat = async () => {
    if (!chatText.trim()) return;
    const text = chatText.trim();
    setMessages((prev) => [...prev, text]);
    setChatText('');
    if (props.eventId && props.senderUserId) {
      try {
        await api.postChatMessage({
          contextType: 'event',
          contextId: props.eventId,
          senderUserId: props.senderUserId,
          workspaceId: props.workspaceId,
          bodyText: text,
        });
      } catch {
        // Retain optimistic message with offline notice
      }
    }
  };

  const dispatchWa = () => {
    setCampaignNotice(
      templateApproved
        ? `Ready for Meta WABA dispatch (${campaignsCount} prior campaigns synced from PostgreSQL · direct third-party billing).`
        : 'HTTP 403 Blocked (MSG-04): Meta-approved WhatsApp template required for bulk campaigns.',
    );
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Contextual Chat & Business Campaigns</Text>
      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Event Contextual Chat (Quarantine-Safe)</Text>
        {messages.map((m, idx) => (
          <Text key={idx} style={{ color: c.text, fontSize: 13 }}>• {m}</Text>
        ))}
        <TextInput value={chatText} onChangeText={setChatText} placeholder="Write contextual message..." placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={sendChat}>
          <Text style={styles.ctaText}>Send Message</Text>
        </Pressable>
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>WhatsApp & Email Campaign Gate (MSG-04)</Text>
        <Pressable onPress={() => setTemplateApproved((v) => !v)} style={[styles.toggle, { borderColor: c.divider }]}>
          <Text style={{ color: c.text, fontSize: 12.5, fontWeight: '600' }}>
            Meta Template Status: {templateApproved ? 'APPROVED (ev8nt_invite_v1)' : 'PENDING (Will Block 403)'}
          </Text>
        </Pressable>
        <Pressable style={[styles.cta, { backgroundColor: '#237A57' }]} onPress={dispatchWa}>
          <Text style={styles.ctaText}>Dispatch Dynamic Guest Campaign</Text>
        </Pressable>
        {Boolean(campaignNotice) && <Text style={{ color: c.accent, fontSize: 12.5, fontWeight: '600' }}>{campaignNotice}</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14 },
  h1: { fontSize: 20, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13.5 },
  toggle: { borderWidth: 1, borderRadius: 8, padding: 10 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700' },
});
