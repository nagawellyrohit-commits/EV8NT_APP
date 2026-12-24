/**
 * EV8NT Live End-to-End Web/API Verification & Concurrent Load Benchmark (§06)
 * Targets live running preview servers:
 *  - API:            http://localhost:4000
 *  - Web Marketplace / Microsites / Workspace / Guest Companion: http://localhost:3000
 *  - Provider Admin: http://localhost:3001
 */
import assert from 'node:assert/strict';

const API = process.env.EV8NT_API_URL ?? 'http://localhost:4000';
const WEB = process.env.EV8NT_WEB_URL ?? 'http://localhost:3000';
const PROV = process.env.EV8NT_PROV_URL ?? 'http://localhost:3001';

function percentile(sortedMs, p) {
  const idx = Math.min(sortedMs.length - 1, Math.floor((p / 100) * sortedMs.length));
  return Number(sortedMs[idx].toFixed(1));
}

async function timedFetch(url) {
  const t0 = performance.now();
  const res = await fetch(url);
  const body = await res.text();
  const ms = performance.now() - t0;
  return { status: res.status, ms, body };
}

async function main() {
  console.log('[E2E] 1/3 Verifying live SSR HTML & UI markers across all 5 web preview routes...');
  const webChecks = [
    [`${WEB}/`, 'EV8NT'],
    [`${WEB}/businesses/grand-meridian-ballroom`, 'Grand Meridian Ballroom'],
    [`${WEB}/workspace`, 'My Workspace'],
    [`${WEB}/g/demo-guest-pass-riya`, 'Guest Companion'],
    [`${PROV}/`, 'Provider Governance Web Console'],
  ];

  for (const [url, expectedText] of webChecks) {
    const r = await timedFetch(url);
    assert.equal(r.status, 200, `Expected 200 on ${url}, got ${r.status}`);
    assert.ok(r.body.includes(expectedText), `Expected "${expectedText}" in HTML from ${url}`);
    console.log(`  PASS HTTP 200 (${r.ms.toFixed(1)}ms) ${url} contains "${expectedText}"`);
  }

  console.log('[E2E] 2/3 Verifying live Requirement creation & Visitor Count-Only Masking (ENQ-04/05)...');
  const reqCreate = await fetch(`${API}/v1/requirements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      creatorMobileE164: '+919820077777',
      title: 'Live E2E Verification Gala',
      distributionMode: 'open',
      locationCity: 'Mumbai',
      indicativeBudgetInr: 600000,
      services: [{ categorySlug: 'venues' }],
    }),
  });
  assert.equal(reqCreate.status, 201);
  const createdReq = await reqCreate.json();

  const visitorView = await (await fetch(`${API}/v1/requirements/${createdReq.id}`)).json();
  assert.equal(visitorView.identityProtected, true);
  assert.equal(visitorView.responses, null);
  console.log(`  PASS Live Requirement ${createdReq.id.slice(0, 8)} created & Visitor identity masked`);

  console.log('[LOAD] 3/3 Executing 50 concurrent Marketplace Searches + 50 concurrent Live SQL Reports...');
  const searchBatch = await Promise.all(
    Array.from({ length: 50 }, () => timedFetch(`${API}/v1/marketplace/search?city=Mumbai`)),
  );
  assert.ok(searchBatch.every((r) => r.status === 200), 'All 50 concurrent search requests must return 200');
  const searchTimes = searchBatch.map((r) => r.ms).sort((a, b) => a - b);

  const reportIds = ['P01', 'P03', 'P11', 'M03', 'W01', 'E01', 'E15', 'E19', 'U06', 'G05'];
  const reportBatch = await Promise.all(
    Array.from({ length: 50 }, (_, i) => timedFetch(`${API}/v1/reports/${reportIds[i % reportIds.length]}/execute`)),
  );
  assert.ok(reportBatch.every((r) => r.status === 200), 'All 50 concurrent report SQL queries must return 200');
  const reportTimes = reportBatch.map((r) => r.ms).sort((a, b) => a - b);

  const metrics = {
    marketplaceSearch50x: {
      errorRate: '0%',
      p50Ms: percentile(searchTimes, 50),
      p95Ms: percentile(searchTimes, 95),
      maxMs: percentile(searchTimes, 100),
    },
    canonicalSqlReports50x: {
      errorRate: '0%',
      p50Ms: percentile(reportTimes, 50),
      p95Ms: percentile(reportTimes, 95),
      maxMs: percentile(reportTimes, 100),
    },
  };
  console.log('[BENCHMARK RESULTS]', JSON.stringify(metrics, null, 2));
  assert.ok(metrics.marketplaceSearch50x.p95Ms < 1000, 'Search p95 latency within acceptable local bound');
}

main().catch((err) => {
  console.error('[E2E FAILED]', err);
  process.exit(1);
});
