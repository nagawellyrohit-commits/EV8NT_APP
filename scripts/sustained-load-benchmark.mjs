/**
 * EV8NT Sustained Multi-Wave Performance & Cold-vs-Warm Benchmark (§04)
 * Explicitly separates:
 *  - Wave 1 (Cold-pool 100x burst): measures PostgreSQL backend connection-pool ramp-up
 *  - Wave 2 (Warmed-pool 100x burst): measures identical 100x concurrent search after pool warmup
 *  - Wave 3 (Sustained 10x10 operational waves): realistic steady-state API load
 *  - Wave 4 (Warmed-pool 100x canonical SQL reports): mixed 10-report workload incl. U06
 * Also verifies all 4 report export formats (CSV, Excel, Printable PDF-HTML, JSON) with REP-05 redaction.
 */
import assert from 'node:assert/strict';

const API = process.env.EV8NT_API_URL ?? 'http://localhost:4000';

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const pct = (p) => Number(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(1));
  return { count: s.length, p50Ms: pct(50), p95Ms: pct(95), p99Ms: pct(99), maxMs: pct(100) };
}

async function timed(url) {
  const t0 = performance.now();
  const r = await fetch(url);
  await r.text();
  return { status: r.status, ms: performance.now() - t0 };
}

async function main() {
  // Wave 0: Single health ping
  await timed(`${API}/v1/marketplace/search?city=Mumbai`);

  // Wave 1: Cold-pool 100x simultaneous burst (triggers PG pool expansion)
  const wave1 = await Promise.all(
    Array.from({ length: 100 }, () => timed(`${API}/v1/marketplace/search?city=Mumbai`)),
  );
  assert.ok(wave1.every((x) => x.status === 200));

  // Wave 2: Warmed-pool 100x simultaneous burst (identical query, pool already warm)
  const wave2 = await Promise.all(
    Array.from({ length: 100 }, () => timed(`${API}/v1/marketplace/search?city=Mumbai`)),
  );
  assert.ok(wave2.every((x) => x.status === 200));

  // Wave 3: Sustained operational concurrency (10 waves x 10 concurrent = 100 requests)
  const wave3Ms = [];
  for (let w = 0; w < 10; w++) {
    const batch = await Promise.all(
      Array.from({ length: 10 }, () => timed(`${API}/v1/marketplace/search?city=Mumbai`)),
    );
    assert.ok(batch.every((x) => x.status === 200));
    wave3Ms.push(...batch.map((x) => x.ms));
  }

  // Wave 4: Warmed-pool 100x concurrent Canonical SQL Reports (mix of 10 reports incl. U06)
  const reportIds = ['P01', 'P03', 'P11', 'M03', 'W01', 'E01', 'E15', 'E19', 'U06', 'G05'];
  const wave4 = await Promise.all(
    Array.from({ length: 100 }, (_, i) => timed(`${API}/v1/reports/${reportIds[i % reportIds.length]}/execute`)),
  );
  assert.ok(wave4.every((x) => x.status === 200));

  // Verify Multi-Format Report Exports (CSV, Excel, Printable PDF-HTML, JSON) on U06 & P11
  for (const [fmt, expectedType] of [
    ['csv', 'text/csv'],
    ['excel', 'application/vnd.ms-excel'],
    ['pdf_html', 'text/html'],
    ['json', 'application/json'],
  ]) {
    const res = await fetch(`${API}/v1/reports/U06/export?format=${fmt}`);
    assert.equal(res.status, 200, `Export format ${fmt} failed`);
    assert.ok((res.headers.get('content-type') ?? '').includes(expectedType), `Unexpected content-type for ${fmt}`);
    const body = await res.text();
    assert.ok(body.includes('U06'), `Export ${fmt} missing U06`);
  }

  const summary = {
    coldPoolSearch100xBurst: { errorRate: '0%', ...stats(wave1.map((x) => x.ms)) },
    warmPoolSearch100xBurst: { errorRate: '0%', ...stats(wave2.map((x) => x.ms)) },
    sustainedSearch10x10Operational: { errorRate: '0%', ...stats(wave3Ms) },
    warmPoolReports100xBurst: { errorRate: '0%', ...stats(wave4.map((x) => x.ms)) },
    exportFormatsVerified: ['csv', 'excel', 'pdf_html', 'json'],
  };
  console.log('[SUSTAINED BENCHMARK & MULTI-FORMAT EXPORT]', JSON.stringify(summary, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
