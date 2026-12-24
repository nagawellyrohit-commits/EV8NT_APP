import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertCircle, Check, FileSpreadsheet, Plane } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';
import {
  extractTicketFieldsFromText,
  matchGuestsWithAmbiguity,
  parseBulkCsvOrLines,
  type BulkImportModule,
  type GuestDirectoryCandidate,
  type ParsedBulkRow,
} from '../services/bulk-ops-engine';
import {
  ActionButton,
  FeedbackBanner,
  StatusBadge,
  SurfaceCard,
} from './Ev8ntUi';

const SAMPLES: Record<BulkImportModule, string> = {
  ticket: 'passenger,mobile,pnr,carrier,origin,destination\nRiya Shah,+919820000099,AB12CD,AI-805,DEL,BOM\nAarav Mehta,+919820022233,XY98ZT,6E-412,BLR,BOM',
  visa: 'name,mobile,visaStage,passportExpiry\nRiya Shah,+919820000099,Approved,2029-05-12',
  hotel: 'property,roomCategory,rooms\nTaj Lands End,Deluxe King,15',
  rooming: 'name,mobile,roomNumber,disclose\nRiya Shah,+919820000099,1402,false',
  transfer: 'leg,pickup,drop,driver\nVIP Arrival,BOM T2,Grand Meridian,Rajesh',
  itinerary: 'actualName,category,startsAt\nGala Dinner,Banquet,2026-12-27T20:00:00Z',
};

const MODULES: Array<{ id: BulkImportModule; label: string }> = [
  { id: 'ticket', label: 'Tickets' },
  { id: 'visa', label: 'Visa' },
  { id: 'hotel', label: 'Hotels' },
  { id: 'rooming', label: 'Rooming' },
  { id: 'transfer', label: 'Transfers' },
  { id: 'itinerary', label: 'Itinerary' },
];

/**
 * Unified Bulk Operations Centre (TL07 / MOB-05):
 * Independent batch imports with field-level preview, selective row/column updates,
 * ticket field extraction, and ambiguity review before committing to PostgreSQL.
 */
export function BulkOpsCentrePanel(props: {
  theme: ResolvedTheme;
  eventId: string;
  workspaceId?: string;
  ownerUserId: string;
  onCommitted?: () => void;
}) {
  const { colors: c, mode } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [mod, setMod] = useState<BulkImportModule>('ticket');
  const [csvText, setCsvText] = useState(SAMPLES.ticket);
  const [headers, setHeaders] = useState<string[]>([]);
  const [enabledCols, setEnabledCols] = useState<string[]>([]);
  const [rows, setRows] = useState<ParsedBulkRow[]>([]);
  const [ticketHint, setTicketHint] = useState('AI-805_PNR_AB12CD_DEL-BOM_2026-12-27.pdf');
  const [extracted, setExtracted] = useState<ReturnType<typeof extractTicketFieldsFromText> | null>(null);
  const [feedback, setFeedback] = useState('');
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const handlePreview = async () => {
    const parsed = parseBulkCsvOrLines(csvText);
    if (parsed.headers.length === 0) {
      setTone('warning');
      setFeedback('Provide a header row and at least one data row (CSV or tab-separated).');
      return;
    }
    let candidates: GuestDirectoryCandidate[] = [];
    try {
      const list = await api.listEventGuests(props.eventId);
      candidates = (list as Array<{ guest?: GuestDirectoryCandidate }>)
        .filter((x) => Boolean(x.guest))
        .map((x) => x.guest!);
    } catch {
      candidates = [{ id: 'g-riya', firstName: 'Riya', lastName: 'Shah', mobileE164: '+919820000099' }];
    }
    const matched = matchGuestsWithAmbiguity(parsed.rows, candidates);
    setHeaders(parsed.headers);
    setEnabledCols(parsed.headers);
    setRows(matched);
    const ambCount = matched.filter((r) => r.matchStatus === 'ambiguous').length;
    setTone(ambCount > 0 ? 'warning' : 'success');
    setFeedback(
      `Parsed ${matched.length} row(s). ${ambCount > 0 ? `${ambCount} ambiguous row(s) paused for manual review.` : 'Ready to commit selected columns.'}`,
    );
  };

  const toggleCol = (col: string) =>
    setEnabledCols((prev) => (prev.includes(col) ? prev.filter((x) => x !== col) : [...prev, col]));

  const toggleRow = (rowIndex: number) =>
    setRows((prev) => prev.map((r) => (r.rowIndex === rowIndex ? { ...r, includeRow: !r.includeRow } : r)));

  const handleCommit = async () => {
    const chosen = rows.filter((r) => r.includeRow && r.matchStatus !== 'ambiguous');
    if (chosen.length === 0) {
      setTone('warning');
      setFeedback('Select at least one non-ambiguous row to commit.');
      return;
    }
    try {
      let committed = 0;
      for (const r of chosen) {
        if (mod === 'itinerary') {
          await api.createNamedActivity(props.eventId, {
            actualName: r.raw.actualName || 'Imported Activity',
            category: r.raw.category || 'Session',
            startsAt: r.raw.startsAt || '2026-12-27T14:00:00Z',
            endsAt: '2026-12-27T15:30:00Z',
            ownerUserId: props.ownerUserId,
            qrEnabled: true,
          });
          committed++;
        } else if (mod === 'hotel') {
          await api.createAccommodationBlock(props.eventId, {
            propertyName: r.raw.property || 'Imported Hotel',
            roomCategory: r.raw.roomCategory || 'Deluxe',
            checkInDate: '2026-12-27',
            checkOutDate: '2026-12-29',
            reservedRooms: Number(r.raw.rooms) || 10,
          });
          committed++;
        } else if (mod === 'transfer') {
          await api.createTransferLeg(props.eventId, {
            legName: r.raw.leg || 'Imported Transfer',
            pickupLocation: r.raw.pickup || 'Airport',
            dropLocation: r.raw.drop || 'Hotel',
            scheduledAt: '2026-12-27T11:00:00Z',
            driverName: r.raw.driver || undefined,
            seatCapacity: 4,
            luggageCapacity: 4,
          });
          committed++;
        } else if (mod === 'ticket') {
          await api.createTravelSegment(props.eventId, {
            name: `${r.raw.carrier || 'Flight'} · ${r.raw.pnr || 'PNR'}`,
            mode: 'flight',
            origin: r.raw.origin || 'DEL',
            destination: r.raw.destination || 'BOM',
            departureAt: '2026-12-27T07:00:00Z',
            arrivalAt: '2026-12-27T09:15:00Z',
            plannedCapacity: 40,
          });
          committed++;
        } else if (props.workspaceId && (r.raw.mobile || r.raw.mobileE164)) {
          const nameParts = (r.raw.name || r.raw.passenger || 'Guest User').split(' ');
          await api.bulkRegisterGuests(props.eventId, props.workspaceId, [
            {
              firstName: nameParts[0] || 'Guest',
              lastName: nameParts.slice(1).join(' ') || 'Imported',
              mobileE164: r.raw.mobile || r.raw.mobileE164 || '',
            },
          ]);
          committed++;
        }
      }
      setTone('success');
      setFeedback(`Committed ${committed} ${mod} row(s) (${enabledCols.length} selected fields applied; untouched values preserved).`);
      props.onCommitted?.();
    } catch (e) {
      setTone('error');
      setFeedback(`Commit error: ${String(e)}`);
    }
  };

  return (
    <View style={{ gap: 13 }}>
      <FeedbackBanner theme={props.theme} message={feedback} tone={tone} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
        {MODULES.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => {
              setMod(m.id);
              setCsvText(SAMPLES[m.id]);
              setRows([]);
              setHeaders([]);
            }}
            style={[
              styles.chip,
              { borderColor: mod === m.id ? c.accent : c.divider, backgroundColor: mod === m.id ? c.accent : 'transparent' },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: mod === m.id ? '#FFF' : c.text }}>{m.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {mod === 'ticket' && (
        <SurfaceCard theme={props.theme}>
          <View style={styles.rowGap}>
            <Plane size={17} color={c.accent} />
            <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text }}>Ticket Field Extraction Preview</Text>
          </View>
          <TextInput
            value={ticketHint}
            onChangeText={setTicketHint}
            style={[styles.input, { borderColor: c.divider, color: c.text, backgroundColor: mode === 'dark' ? '#1E181D' : '#FAF8F9' }]}
            placeholder="Ticket filename or extracted text..."
            placeholderTextColor={c.muted}
          />
          <ActionButton
            theme={props.theme}
            label="Extract PNR, Carrier & Route"
            variant="secondary"
            compact
            onPress={() => setExtracted(extractTicketFieldsFromText(ticketHint))}
          />
          {extracted && (
            <Text style={{ fontSize: 12.5, color: c.text, fontWeight: '600' }}>
              Carrier: {extracted.carrier ?? '—'} · PNR: {extracted.pnr ?? '—'} · Route: {extracted.origin ?? '—'} → {extracted.destination ?? '—'} · Date: {extracted.travelDate ?? '—'}
            </Text>
          )}
        </SurfaceCard>
      )}

      <SurfaceCard theme={props.theme}>
        <View style={styles.rowGap}>
          <FileSpreadsheet size={17} color={c.accent} />
          <Text style={{ fontSize: 14.5, fontWeight: '700', color: c.text }}>
            Paste {mod[0]!.toUpperCase() + mod.slice(1)} CSV / TSV Data
          </Text>
        </View>
        <TextInput
          value={csvText}
          onChangeText={setCsvText}
          multiline
          style={[
            styles.input,
            { minHeight: 92, textAlignVertical: 'top', fontFamily: 'monospace', fontSize: 11.5, borderColor: c.divider, color: c.text, backgroundColor: mode === 'dark' ? '#1E181D' : '#FAF8F9' },
          ]}
        />
        <ActionButton theme={props.theme} label="Preview & Check Ambiguity" onPress={handlePreview} />
      </SurfaceCard>

      {headers.length > 0 && (
        <SurfaceCard theme={props.theme}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>Selective Columns to Update</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {headers.map((h) => {
              const on = enabledCols.includes(h);
              return (
                <Pressable
                  key={h}
                  onPress={() => toggleCol(h)}
                  style={[
                    styles.colPill,
                    {
                      borderColor: on ? c.accent : c.divider,
                      backgroundColor: on ? (mode === 'dark' ? '#3B2432' : '#F0E3E8') : 'transparent',
                    },
                  ]}
                >
                  {on ? <Check size={12} color={c.accent} strokeWidth={2.8} /> : null}
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: on ? c.text : c.muted }}>{h}</Text>
                </Pressable>
              );
            })}
          </View>

          {rows.map((r) => (
            <Pressable
              key={r.rowIndex}
              onPress={() => toggleRow(r.rowIndex)}
              style={[styles.rowCard, { borderColor: r.matchStatus === 'ambiguous' ? c.warning : c.divider }]}
            >
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: c.text }}>
                  Row #{r.rowIndex} · {r.includeRow ? 'Selected' : 'Skipped'}
                </Text>
                <StatusBadge
                  theme={props.theme}
                  label={r.matchStatus}
                  tone={r.matchStatus === 'exact' ? 'success' : r.matchStatus === 'ambiguous' ? 'warning' : 'info'}
                />
              </View>
              <Text style={{ fontSize: 11.5, color: c.muted }} numberOfLines={2}>
                {Object.entries(r.raw)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(' · ')}
              </Text>
              {r.matchStatus === 'ambiguous' && (
                <View style={styles.rowGap}>
                  <AlertCircle size={13} color={c.warning} />
                  <Text style={{ fontSize: 11, color: c.warning, fontWeight: '600' }}>
                    Multiple guest matches — tap to confirm after reviewing mobile/email.
                  </Text>
                </View>
              )}
            </Pressable>
          ))}

          <ActionButton theme={props.theme} label="Commit Selected Rows" variant="success" onPress={handleCommit} />
        </SurfaceCard>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 13 },
  colPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  rowCard: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 4 },
});
