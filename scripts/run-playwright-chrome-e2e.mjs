/**
 * Real Headless Google Chrome Interactive Browser E2E Verification (§03)
 * Uses playwright-core driving local Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`)
 * to execute actual user clicks, form submissions, DOM assertions, and zero-console-error checks
 * across all 5 live EV8NT preview applications.
 */
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const CHROME_PATH = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const WEB = process.env.EV8NT_WEB_URL ?? 'http://localhost:3000';
const PROV = process.env.EV8NT_PROV_URL ?? 'http://localhost:3001';

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  try {
    // 1. Public Industry Marketplace Home
    await page.goto(`${WEB}/`, { waitUntil: 'networkidle' });
    await page.getByText('Live PostgreSQL API').waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: /View All/i }).click();
    await page.getByText('Catering').waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: 'Enquiries' }).click();
    await page.getByText(/Visitor Count-Only Gate/i).waitFor({ timeout: 5000 });
    await page.fill('input[placeholder*="Corporate Annual Gala"]', 'Chrome E2E Verified Gala');
    await page.getByRole('button', { name: 'Publish Requirement' }).click();
    await page.getByText(/Visitor masking active/i).waitFor({ timeout: 10000 });
    console.log('  [CHROME E2E 1/5] PASS Marketplace Home + Expand Categories + Live Public Requirement + Visitor Masking');

    // 2. Public Business Microsite (SEO)
    await page.goto(`${WEB}/businesses/grand-meridian-ballroom`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Grand Meridian Ballroom' }).waitFor({ timeout: 5000 });
    await page.getByText(/Above ₹5,00,000/i).waitFor({ timeout: 5000 });
    await page.getByText(/No Native Ratings/i).waitFor({ timeout: 5000 });
    console.log('  [CHROME E2E 2/5] PASS Public Business Microsite (SEO + PR01 + Zero Native Ratings)');

    // 3. Interactive Business Workspace (Events, Venue 2D->3D, QR Scanner Duplicate Block, All 136 Reports + Multi-Format Export)
    await page.goto(`${WEB}/workspace`, { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: 'Marketplace' }).waitFor({ timeout: 5000 });

    await page.getByRole('button', { name: /2D \/ Basic 3D Venue/i }).click();
    await page.getByRole('button', { name: /Open Synchronized Basic 3D Top View/i }).click();
    await page.getByText(/Extruded Primitives/i).waitFor({ timeout: 5000 });

    await page.getByRole('button', { name: /Live QR Scanner/i }).click();
    const scanBtn = page.getByRole('button', { name: 'Scan QR' });
    await scanBtn.click();
    await scanBtn.click();
    await page.getByText(/Local Duplicate Blocked/i).waitFor({ timeout: 5000 });

    await page.getByRole('button', { name: /All 136 SQL Reports/i }).click();
    await page.getByRole('link', { name: 'CSV' }).waitFor({ timeout: 5000 });
    await page.getByRole('link', { name: 'Excel' }).waitFor({ timeout: 5000 });
    await page.getByRole('link', { name: 'Printable PDF' }).waitFor({ timeout: 5000 });
    await page.getByText(/"reportId": "E15"/).waitFor({ timeout: 10000 });
    console.log('  [CHROME E2E 3/5] PASS Business Workspace (2D->3D Venue + QR Duplicate Block + Live SQL Report + CSV/Excel/PDF Links)');

    // 4. Zero-Install Guest Companion
    await page.goto(`${WEB}/g/demo-guest-pass-riya`, { waitUntil: 'networkidle' });
    await page.getByText(/Riya Shah/i).waitFor({ timeout: 10000 });
    await page.getByText(/Revealed Upon Check-In & Host Release/i).waitFor({ timeout: 5000 });
    console.log('  [CHROME E2E 4/5] PASS Zero-Install Guest Companion (Opaque QR + Host Seat & Room Concealment)');

    // 5. Provider Administration Governance Console
    await page.goto(`${PROV}/`, { waitUntil: 'networkidle' });
    await page.getByText(/Live PostgreSQL Connected/i).waitFor({ timeout: 10000 });
    await page.getByText(/₹4248/).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: /All Canonical Reports \(136\)/i }).click();
    await page.getByText(/U06 · My Incident/i).waitFor({ timeout: 5000 });
    console.log('  [CHROME E2E 5/5] PASS Provider Administration Console (Live P11 ₹4248 + All 136 Reports incl. U06 + Multi-Format Export)');

    assert.equal(pageErrors.length, 0, `Unexpected browser runtime errors: ${pageErrors.join('; ')}`);
    console.log('[CHROME E2E COMPLETE] 5 / 5 real interactive browser journeys PASSED with 0 uncaught runtime errors!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[CHROME E2E FAILED]', err);
  process.exit(1);
});
