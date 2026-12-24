/**
 * Pure Client-Side Engines for Bulk Operations (TL07 / MOB-05),
 * Ambiguity Resolution, Ticket Extraction & Legal Consent Checklists (LBS-R03..R05).
 */

export type BulkImportModule = 'visa' | 'ticket' | 'hotel' | 'rooming' | 'transfer' | 'itinerary';

export interface ParsedBulkRow {
  rowIndex: number;
  raw: Record<string, string>;
  matchStatus: 'exact' | 'ambiguous' | 'unmatched';
  matchedGuestIds: string[];
  selectedGuestId: string | null;
  includeRow: boolean;
}

export interface GuestDirectoryCandidate {
  id: string;
  firstName: string;
  lastName: string;
  mobileE164: string;
  email?: string | null;
}

/** Parses pasted CSV / TSV lines with header row into trimmed key/value records. */
export function parseBulkCsvOrLines(text: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };

  const delimiter = lines[0]!.includes('\t') ? '\t' : ',';
  const splitLine = (line: string) =>
    line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ''));

  const headers = splitLine(lines[0]!);
  const rows = lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => {
      rec[h] = vals[i] ?? '';
    });
    return rec;
  });
  return { headers, rows };
}

/**
 * Matches parsed rows against existing guests by exact mobile/email/ID or fuzzy name.
 * Explicitly flags ambiguous multi-match rows so coordinators resolve them before commit (MOB-05).
 */
export function matchGuestsWithAmbiguity(
  rows: Array<Record<string, string>>,
  guests: GuestDirectoryCandidate[],
): ParsedBulkRow[] {
  return rows.map((raw, idx) => {
    const mob = (raw.mobile ?? raw.mobileE164 ?? raw.Mobile ?? '').replace(/\s+/g, '');
    const email = (raw.email ?? raw.Email ?? '').toLowerCase();
    const name = (raw.name ?? raw.passenger ?? raw.Guest ?? '').toLowerCase();

    const exactMatches = guests.filter(
      (g) =>
        (mob && g.mobileE164.replace(/\s+/g, '') === mob) ||
        (email && (g.email ?? '').toLowerCase() === email),
    );
    if (exactMatches.length === 1) {
      return {
        rowIndex: idx + 1,
        raw,
        matchStatus: 'exact',
        matchedGuestIds: [exactMatches[0]!.id],
        selectedGuestId: exactMatches[0]!.id,
        includeRow: true,
      };
    }

    const fuzzy = name
      ? guests.filter((g) => `${g.firstName} ${g.lastName}`.toLowerCase().includes(name))
      : [];
    if (fuzzy.length > 1 || exactMatches.length > 1) {
      const ids = (exactMatches.length > 1 ? exactMatches : fuzzy).map((g) => g.id);
      return {
        rowIndex: idx + 1,
        raw,
        matchStatus: 'ambiguous',
        matchedGuestIds: ids,
        selectedGuestId: null,
        includeRow: false,
      };
    }
    if (fuzzy.length === 1) {
      return {
        rowIndex: idx + 1,
        raw,
        matchStatus: 'exact',
        matchedGuestIds: [fuzzy[0]!.id],
        selectedGuestId: fuzzy[0]!.id,
        includeRow: true,
      };
    }
    return {
      rowIndex: idx + 1,
      raw,
      matchStatus: 'unmatched',
      matchedGuestIds: [],
      selectedGuestId: null,
      includeRow: true,
    };
  });
}

/** Selective field-level merge (TL07): updates ONLY chosen columns, preserving untouched values. */
export function applySelectiveFieldUpdate<T extends Record<string, unknown>>(
  existing: T,
  incoming: Record<string, unknown>,
  enabledFields: string[],
): T {
  const next = { ...existing };
  for (const field of enabledFields) {
    if (incoming[field] !== undefined && incoming[field] !== '') {
      (next as Record<string, unknown>)[field] = incoming[field];
    }
  }
  return next;
}

/** Client-side ticket field extraction preview before server mapping (MOB-05). */
export function extractTicketFieldsFromText(fileName: string, hintText = ''): {
  pnr: string | null;
  carrier: string | null;
  origin: string | null;
  destination: string | null;
  travelDate: string | null;
} {
  const combined = `${fileName} ${hintText}`.replace(/_/g, ' ');
  const carrierMatch = combined.match(/\b(AI|6E|UK|SG|QP|IX)[- ]?\d{2,4}\b/i);
  const routeMatch = combined.match(/\b([A-Z]{3})\s*(?:->|to|-)\s*([A-Z]{3})\b/i);
  const pnrMatch = combined.match(/\bPNR[:\s-]*([A-Z0-9]{6})\b/i) ?? combined.match(/\b([A-Z0-9]{6})\b/);
  const dateMatch = combined.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  return {
    pnr: pnrMatch?.[1]?.toUpperCase() ?? null,
    carrier: carrierMatch?.[0]?.toUpperCase() ?? null,
    origin: routeMatch?.[1]?.toUpperCase() ?? null,
    destination: routeMatch?.[2]?.toUpperCase() ?? null,
    travelDate: dateMatch?.[1] ?? null,
  };
}

/** LBS-R03..R05: Every required legal document must be individually accepted by the user. */
export function validateLegalConsentChecklist(
  requiredDocIds: string[],
  checkedDocIds: string[],
): { valid: boolean; missingIds: string[] } {
  const set = new Set(checkedDocIds);
  const missingIds = requiredDocIds.filter((id) => !set.has(id));
  return { valid: missingIds.length === 0, missingIds };
}
