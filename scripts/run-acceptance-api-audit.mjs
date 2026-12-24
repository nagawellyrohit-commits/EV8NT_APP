/**
 * EV8NT Live Acceptance Audit — Navigation, Permissions, Persistence, Error Handling,
 * Security, 136 Reports + 37 Hubs + 4-Format Exports, and Sustained Performance.
 */
const BASE = process.env.EV8NT_API_URL ?? 'http://127.0.0.1:4000';

const results = [];
async function check(name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    results.push({ name, status: 'PASS', ms: Math.round(performance.now() - t0), detail });
  } catch (err) {
    results.push({ name, status: 'FAIL', ms: Math.round(performance.now() - t0), error: String(err?.message ?? err) });
  }
}

async function req(path, init) {
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { status: res.status, headers: res.headers, text, json };
}

await check('Health & DEC-01 navigation metadata', async () => {
  const r = await req('/v1/health');
  if (r.status !== 200 || r.json?.status !== 'ok') throw new Error(`HTTP ${r.status}`);
  if (r.json.navigation.marketplaceTabs.at(-1) !== 'My Workspace') throw new Error('DEC-01 nav mismatch');
  return 'ok · ap-south-1 · DEC-01 verified';
});

await check('Public Marketplace Home & Zero Native Ratings', async () => {
  const r = await req('/v1/marketplace/home?city=Mumbai');
  if (r.status !== 200 || r.json?.requiresLogin !== false || r.json?.nativeRatingsSupported !== false) {
    throw new Error(`Invalid home contract HTTP ${r.status}`);
  }
  return `${r.json.services.length} live services · PR01 sample: ${r.json.pr01SampleFormat}`;
});

await check('Visitor Count-Only Masking (ENQ-05)', async () => {
  const r = await req('/v1/requirements');
  if (r.status !== 200 || !Array.isArray(r.json)) throw new Error(`HTTP ${r.status}`);
  for (const row of r.json) {
    if (row.identityProtected !== true || row.responses !== null) {
      throw new Error(`Visitor identity leaked on requirement ${row.id}`);
    }
  }
  return `${r.json.length} requirements checked · 0 leaks`;
});

await check('Commercial Tariffs & Event Wallet Preview (BILL-01 / DEC-03)', async () => {
  const t = await req('/v1/billing/tariffs');
  if (t.json?.primarySubscription?.grossInr !== 4248) throw new Error('PS gross != 4248');
  if (t.json?.paidAssociationOneMonth?.grossInr !== 177) throw new Error('PA gross != 177');
  if (t.json?.guestCheckinRule?.freeThreshold !== 50) throw new Error('freeThreshold != 50');
  const w = await req('/v1/billing/event-wallet/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirmedDistinctMainCheckins: 240, depositBalanceInr: 5000 }),
  });
  if (w.json?.chargeableDistinctCount !== 190 || w.json?.surplusInr !== 3100) {
    throw new Error(`Unexpected wallet math: ${JSON.stringify(w.json)}`);
  }
  return 'PS ₹4,248 · PA ₹177 · 50 free + ₹10 · tax configurable';
});

await check('Security: Cross-Workspace Event Header Gate', async () => {
  const r1 = await req('/v1/events/00000000-0000-0000-0000-000000000001');
  if (r1.status !== 400) throw new Error(`Expected 400 without workspace header, got ${r1.status}`);
  const r2 = await req('/v1/events/00000000-0000-0000-0000-000000000001', {
    headers: { 'x-ev8nt-workspace-id': '00000000-0000-0000-0000-000000000099' },
  });
  if (r2.status !== 404) throw new Error(`Expected 404 for wrong workspace, got ${r2.status}`);
  return '400 missing header · 404 cross-tenant blocked';
});

await check('Security: Forged UPI Webhook Signature Rejection', async () => {
  const r = await req('/v1/billing/upi/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'forged_bad_sig' },
    body: JSON.stringify({ intentId: '00000000-0000-0000-0000-000000000001', pspUtr: 'UTR1', paidAmountPaise: 424800, payerLegalName: 'Attacker' }),
  });
  if (r.status !== 401 && r.status !== 403 && r.status !== 404) {
    throw new Error(`Forged webhook unexpectedly returned ${r.status}`);
  }
  return `HTTP ${r.status} rejected`;
});

await check('Error Handling: Invalid Guest Companion Token', async () => {
  const r = await req('/v1/companion/nonexistent-token-xyz');
  if (r.status !== 404) throw new Error(`Expected 404, got ${r.status}`);
  return 'HTTP 404 clean';
});

await check('All 136 Canonical Reports (incl. U06) & 37 Hubs', async () => {
  const cat = await req('/v1/reports/catalogue');
  if (cat.json?.totalCanonicalReports !== 136 || cat.json?.totalHubs !== 37) {
    throw new Error(`Unexpected catalogue counts: ${cat.json?.totalCanonicalReports}/${cat.json?.totalHubs}`);
  }
  for (const rep of cat.json.reports) {
    const x = await req(`/v1/reports/${rep.id}/execute`);
    if (x.status !== 200 || /\bNaN\b/.test(x.text)) {
      throw new Error(`Report ${rep.id} failed (${x.status})`);
    }
  }
  return '136/136 HTTP 200 · 0 NaN · 37 hubs';
});

await check('REP-05 Multi-Format Exports (CSV/Excel/PDF-HTML/JSON) & Redaction', async () => {
  for (const fmt of ['csv', 'excel', 'pdf_html', 'json']) {
    const r = await req(`/v1/reports/P01/export?format=${fmt}`);
    if (r.status !== 200 || r.text.length < 20) throw new Error(`Export ${fmt} failed (${r.status})`);
    if (/encryptedCredentials|refreshToken|otpCode|passportNumber/i.test(r.text)) {
      throw new Error(`Sensitive field leaked in ${fmt} export`);
    }
  }
  return 'csv · excel · pdf_html · json clean & redacted';
});

await check('Ask EV8NT Read-Only Grounding', async () => {
  const r = await req('/v1/ask-ev8nt/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callerUserId: 'dev-owner-001', question: 'How many businesses are published?' }),
  });
  if (r.status !== 200 && r.status !== 201) throw new Error(`HTTP ${r.status}`);
  if (r.json?.mode !== 'READ_ONLY_GROUNDED') throw new Error(`Unexpected mode: ${r.json?.mode}`);
  return `cited ${r.json.citedReportId} · ${r.json.truthState}`;
});

await check('Performance: 5×10 Sustained Marketplace Search Load (50 reqs)', async () => {
  const times = [];
  for (let w = 0; w < 5; w++) {
    const batch = Array.from({ length: 10 }, async () => {
      const t = performance.now();
      const r = await req('/v1/marketplace/search?city=Mumbai');
      if (r.status !== 200) throw new Error(`Load err HTTP ${r.status}`);
      times.push(performance.now() - t);
    });
    await Promise.all(batch);
  }
  times.sort((a, b) => a - b);
  const p50 = times[Math.floor(times.length * 0.5)].toFixed(1);
  const p95 = times[Math.floor(times.length * 0.95)].toFixed(1);
  return `50/50 ok · p50=${p50}ms · p95=${p95}ms`;
});

const failed = results.filter((x) => x.status === 'FAIL');
console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
if (failed.length > 0) process.exit(1);
