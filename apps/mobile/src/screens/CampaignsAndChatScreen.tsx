import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Mail, MessageCircle, Send } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  ActionButton,
  FeedbackBanner,
  FormField,
  ScreenHeader,
  SegmentedTabs,
  StatusBadge,
  SurfaceCard,
} from '../components/Ev8ntUi';

export function CampaignsAndChatScreen(props: {
  theme: ResolvedTheme;
  workspaceId?: string;
  eventId?: string;
  senderUserId?: string;
  channels?: Array<{ id: string; channelType: string; provider: string; senderIdentifier: string }>;
  onBack?: () => void;
}) {
  const { colors: c, mode } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [tab, setTab] = useState<'chat' | 'campaigns' | 'channels'>('chat');
  const [templateApproved, setTemplateApproved] = useState(true);
  const [chatText, setChatText] = useState('');
  const [messages, setMessages] = useState<string[]>(['Stage rigging approved, doors open 08:30.']);
  const [templates, setTemplates] = useState<Array<{ id: string; name: string; channelType: string; metaApprovalStatus: string }>>([]);
  const [campaignsCount, setCampaignsCount] = useState<number>(0);
  const [tplName, setTplName] = useState('');
  const [tplBody, setTplBody] = useState('');
  const [notice, setNotice] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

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
        .then((d) => {
          setTemplates(d.templates ?? []);
          setCampaignsCount(d.campaigns?.length ?? 0);
        })
        .catch(() => {});
    }
  }, [props.eventId, props.workspaceId]);

  const sendChat = async () => {
    const text = chatText.trim();
    if (!text) return;
    setMessages((prev) => [...prev, text]);
    setChatText('');
    if (props.eventId && props.senderUserId) {
      api
        .postChatMessage({
          contextType: 'event',
          contextId: props.eventId,
          senderUserId: props.senderUserId,
          workspaceId: props.workspaceId,
          bodyText: text,
        })
        .catch(() => {});
    }
  };

  const saveTemplate = async () => {
    if (!tplName.trim() || !tplBody.trim() || !props.workspaceId) return;
    try {
      await api.createTemplate({
        workspaceId: props.workspaceId,
        channelType: 'whatsapp',
        name: tplName.trim(),
        bodyContent: tplBody.trim(),
        metaApprovalStatus: 'pending',
      });
      setTplName('');
      setTplBody('');
      setTone('success');
      setNotice('Template submitted for approval.');
      const d = await api.listWorkspaceCampaigns(props.workspaceId);
      setTemplates(d.templates ?? []);
    } catch (e) {
      setTone('error');
      setNotice(`Could not save template: ${String(e)}`);
    }
  };

  const dispatchCampaign = async () => {
    if (!props.workspaceId) return;
    const channel = props.channels?.[0];
    const template = templates[0];
    if (!channel || !template) {
      setTone('warning');
      setNotice(
        templateApproved
          ? 'Connect a WhatsApp/Email channel and create a template first to dispatch live campaigns.'
          : 'WhatsApp bulk campaigns require an approved Meta template before sending.',
      );
      return;
    }
    try {
      const res = await api.dispatchCampaign({
        workspaceId: props.workspaceId,
        eventId: props.eventId,
        channelId: channel.id,
        templateId: template.id,
        name: `Event Update ${new Date().toLocaleDateString('en-IN')}`,
        audienceType: 'dynamic',
      });
      setTone('success');
      setNotice(`Campaign dispatched to ${res.recipientCount} dynamic recipients (sandbox mode — direct third-party billing).`);
    } catch (e) {
      setTone('warning');
      setNotice(`Server gate blocked dispatch: ${String(e)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScreenHeader
        theme={props.theme}
        title="Communication & Campaigns"
        subtitle="Team chat, WhatsApp Business, emailers, and connected channels."
        onBack={props.onBack}
        backLabel="Back"
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <SegmentedTabs
          theme={props.theme}
          tabs={[
            { id: 'chat', label: 'Event Chat' },
            { id: 'campaigns', label: 'Campaigns' },
            { id: 'channels', label: 'Channels' },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <FeedbackBanner theme={props.theme} message={notice} tone={tone} />

        {tab === 'chat' && (
          <SurfaceCard theme={props.theme}>
            <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>Event Operations Thread</Text>
            {messages.map((m, idx) => (
              <View
                key={idx}
                style={[
                  styles.bubble,
                  { backgroundColor: idx % 2 === 0 ? (mode === 'dark' ? '#332831' : '#F4EFF1') : c.accent, alignSelf: idx % 2 === 0 ? 'flex-start' : 'flex-end' },
                ]}
              >
                <Text style={{ fontSize: 13, color: idx % 2 === 0 ? c.text : '#FFFFFF' }}>{m}</Text>
              </View>
            ))}
            <View style={[styles.composer, { borderColor: c.divider }]}>
              <TextInput
                value={chatText}
                onChangeText={setChatText}
                placeholder="Write a message..."
                placeholderTextColor={c.muted}
                style={{ flex: 1, fontSize: 13.5, color: c.text, paddingVertical: 6 }}
                onSubmitEditing={sendChat}
              />
              <Pressable onPress={sendChat} style={[styles.sendBtn, { backgroundColor: c.accent }]}>
                <Send size={15} color="#FFFFFF" />
              </Pressable>
            </View>
          </SurfaceCard>
        )}

        {tab === 'campaigns' && (
          <>
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>WhatsApp &amp; Email Dispatch</Text>
                <StatusBadge theme={props.theme} label={templateApproved ? 'Approved' : 'Pending'} tone={templateApproved ? 'success' : 'warning'} />
              </View>
              <Pressable onPress={() => setTemplateApproved((v) => !v)} style={[styles.toggle, { borderColor: c.divider }]}>
                <Text style={{ color: c.text, fontSize: 12.5, fontWeight: '600' }}>
                  Template Status: {templateApproved ? 'Meta Approved (ev8nt_invite_v1)' : 'Pending Approval'}
                </Text>
              </Pressable>
              <ActionButton theme={props.theme} label="Send Guest Campaign" variant="success" onPress={dispatchCampaign} />
            </SurfaceCard>

            <SurfaceCard theme={props.theme}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>Create Reusable Template</Text>
              <FormField theme={props.theme} label="Template Name" value={tplName} onChangeText={setTplName} placeholder="e.g. gala_reminder_v1" />
              <FormField theme={props.theme} label="Message Body" value={tplBody} onChangeText={setTplBody} placeholder="Hello {{guest_name}}, your pass is ready..." multiline />
              <ActionButton theme={props.theme} label="Save Template" onPress={saveTemplate} />
            </SurfaceCard>

            {templates.map((t) => (
              <SurfaceCard key={t.id} theme={props.theme}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontWeight: '700', color: c.text }}>{t.name}</Text>
                  <StatusBadge theme={props.theme} label={t.channelType.toUpperCase()} tone="info" />
                </View>
              </SurfaceCard>
            ))}
          </>
        )}

        {tab === 'channels' && (
          <>
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <MessageCircle size={20} color="#237A57" />
                <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>WhatsApp Business Platform</Text>
              </View>
              <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
                Connect your own verified Meta Business account for two-way messaging and template campaigns. Messaging fees are billed directly by Meta.
              </Text>
              <StatusBadge
                theme={props.theme}
                label={props.channels && props.channels.some((ch) => ch.channelType === 'whatsapp') ? 'Sandbox Connected' : 'Pending Meta Verification'}
                tone={props.channels && props.channels.some((ch) => ch.channelType === 'whatsapp') ? 'success' : 'warning'}
              />
            </SurfaceCard>
            <SurfaceCard theme={props.theme}>
              <View style={styles.rowGap}>
                <Mail size={20} color={c.information} />
                <Text style={{ fontSize: 15.5, fontWeight: '700', color: c.text }}>Email (Google / Microsoft / SES)</Text>
              </View>
              <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
                Connect your business email domain for personalised HTML emailers, RSVP invitations, and delivery tracking.
              </Text>
              <StatusBadge theme={props.theme} label="Ready for OAuth Setup" tone="info" />
            </SurfaceCard>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 36 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bubble: { maxWidth: '86%', borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 },
  composer: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingTop: 8, gap: 8 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  toggle: { borderWidth: 1, borderRadius: 10, padding: 11 },
});
