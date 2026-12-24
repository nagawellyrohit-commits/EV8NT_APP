import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Send, Sparkles } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import { SheetModal, StatusBadge } from './Ev8ntUi';

const SUGGESTIONS = [
  'How many events and tasks are active?',
  'Show guest check-in summary',
  'Which wedding venues fit 300+ guests in Mumbai?',
  'What licences are still pending?',
];

export function AskEv8ntSheet(props: {
  theme: ResolvedTheme;
  visible: boolean;
  onClose: () => void;
  callerUserId?: string;
  workspaceId?: string;
  eventId?: string;
}) {
  const { colors: c, mode } = props.theme;
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<Array<{ q: string; a: string }>>([]);

  const submitQuestion = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || busy) return;
    setBusy(true);
    setQuestion('');
    try {
      const res = await new Ev8ntMobileApiClient().askEv8nt({
        callerUserId: props.callerUserId ?? 'dev-owner-001',
        workspaceId: props.workspaceId,
        eventId: props.eventId,
        question: clean,
      });
      const grounded = res.groundedMetrics as Record<string, unknown> | undefined;
      const answerText =
        typeof res.answer === 'string'
          ? res.answer
          : grounded && typeof grounded === 'object'
            ? [
                res.citedReportTitle ? `Based on live report: ${String(res.citedReportTitle)}` : null,
                ...Object.entries(grounded).map(
                  ([k, v]) => `• ${k.replace(/([A-Z])/g, ' $1').replace(/^./, (ch) => ch.toUpperCase())}: ${String(v)}`,
                ),
                typeof res.boundaryNotice === 'string' ? res.boundaryNotice : null,
              ]
                .filter(Boolean)
                .join('\n')
            : typeof res.summary === 'string'
              ? res.summary
              : 'Live data checked. Try asking about published venues, events, or tasks.';
      setHistory((prev) => [{ q: clean, a: answerText }, ...prev]);
    } catch {
      setHistory((prev) => [
        {
          q: clean,
          a: 'Unable to reach EV8NT Intelligence right now. Check your API target in the Profile menu and try again.',
        },
        ...prev,
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SheetModal theme={props.theme} visible={props.visible} title="Ask EV8NT" onClose={props.onClose}>
      <StatusBadge theme={props.theme} label="Read-Only Workspace & Marketplace Assistant" tone="accent" />
      <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
        Ask questions about venues, event readiness, tasks, guest check-ins, or governance. Answers stay strictly within your authorised access.
      </Text>

      <View style={styles.chipWrap}>
        {SUGGESTIONS.map((s) => (
          <Pressable
            key={s}
            onPress={() => submitQuestion(s)}
            style={[
              styles.chip,
              { borderColor: c.divider, backgroundColor: mode === 'dark' ? '#2A2228' : '#F8F4F6' },
            ]}
          >
            <Sparkles size={12} color={c.accent} />
            <Text style={{ fontSize: 11.5, color: c.text, fontWeight: '600' }}>{s}</Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.inputBar, { borderColor: c.divider, backgroundColor: mode === 'dark' ? '#1E181D' : '#FAF8F9' }]}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Ask anything about your venues or events..."
          placeholderTextColor={c.muted}
          style={[styles.input, { color: c.text }]}
          onSubmitEditing={() => submitQuestion(question)}
        />
        <Pressable
          onPress={() => submitQuestion(question)}
          disabled={busy || !question.trim()}
          style={[styles.sendBtn, { backgroundColor: c.accent, opacity: busy || !question.trim() ? 0.5 : 1 }]}
        >
          <Send size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      {history.map((item, idx) => (
        <View
          key={idx}
          style={[
            styles.answerCard,
            { borderColor: c.divider, backgroundColor: mode === 'dark' ? '#261F24' : '#FFFFFF' },
          ]}
        >
          <Text style={[styles.qText, { color: c.accent }]}>{item.q}</Text>
          <Text style={[styles.aText, { color: c.text }]}>{item.a}</Text>
        </View>
      ))}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  input: { flex: 1, fontSize: 13.5, paddingVertical: 6 },
  sendBtn: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  answerCard: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  qText: { fontSize: 12.5, fontWeight: '700' },
  aText: { fontSize: 13, lineHeight: 19 },
});
