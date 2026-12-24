/**
 * Programmatic Verification of docs/EV8NT_JOURNEY_TRACEABILITY.md
 * Verifies exact approved Section / Journey / Primary Step / Conditional Branch counts.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const docPath = join(process.cwd(), 'docs', 'EV8NT_JOURNEY_TRACEABILITY.md');
const md = readFileSync(docPath, 'utf8');

const sectionMatches = [...md.matchAll(/\*\*Scope:\*\*\s+(\d+)\s+journeys.*?(\d+)\s+primary steps.*?(\d+)\s+conditional branches/g)];
const sections = sectionMatches.length;
const journeys = sectionMatches.reduce((s, m) => s + Number(m[1]), 0);
const steps = sectionMatches.reduce((s, m) => s + Number(m[2]), 0);
const branches = sectionMatches.reduce((s, m) => s + Number(m[3]), 0);
const journeyHeadings = (md.match(/^### `[A-Z0-9-]+`/gm) ?? []).length;

console.log(JSON.stringify({ docPath, sections, journeys, journeyHeadings, steps, branches }, null, 2));

if (sections !== 18 || journeys !== 123 || journeyHeadings !== 123 || steps !== 702 || branches !== 260) {
  console.error('TRACEABILITY_MISMATCH', { sections, journeys, journeyHeadings, steps, branches });
  process.exit(1);
}
console.log('TRACEABILITY_EXACT_MATCH: 18 sections · 123 journeys · 702 primary steps · 260 conditional branches');
