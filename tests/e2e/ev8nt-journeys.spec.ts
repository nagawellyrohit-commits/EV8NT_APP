/**
 * EV8NT Playwright End-to-End Browser Verification Suite (§03)
 * Verifies real interactive DOM flows across Public Marketplace, Business Microsite,
 * Business Workspace (2D/3D Venue, Offline QR Scanner, Live All-136 Reports + Multi-Format Export),
 * Zero-Install Guest Companion, and Provider Administration Console.
 */
import { test, expect } from '@playwright/test';

const WEB = process.env.EV8NT_WEB_URL ?? 'http://localhost:3000';
const PROV = process.env.EV8NT_PROV_URL ?? 'http://localhost:3001';

test.describe('EV8NT Live Browser E2E Journeys', () => {
  test('NAV-01 / VIS-01..05: Public Marketplace opens without login, expands categories & enforces Visitor masking', async ({ page }) => {
    await page.goto(`${WEB}/`);
    await expect(page.getByText('EV8NT')).toBeVisible();
    await expect(page.getByText('Live PostgreSQL API')).toBeVisible();

    await page.getByRole('button', { name: /View All/i }).click();
    await expect(page.getByText('Catering')).toBeVisible();

    await page.getByRole('button', { name: 'Enquiries' }).click();
    await expect(page.getByText(/Visitor Count-Only Gate/i)).toBeVisible();
    await expect(page.getByText(/Respondent identities & messages stay protected/i)).toBeVisible();
  });

  test('VIS-04 / BC02: Business Microsite renders PR01 value and zero native ratings', async ({ page }) => {
    await page.goto(`${WEB}/businesses/grand-meridian-ballroom`);
    await expect(page.getByRole('heading', { name: 'Grand Meridian Ballroom' })).toBeVisible();
    await expect(page.getByText(/No Native Ratings/i)).toBeVisible();
    await expect(page.getByText(/Above ₹5,00,000/i)).toBeVisible();
  });

  test('NAV-03 / VEN-05 / SCAN-04 / REP: Workspace 2D->3D venue, QR scanner duplicate block & all 136 reports', async ({ page }) => {
    await page.goto(`${WEB}/workspace`);
    await expect(page.getByRole('link', { name: 'Marketplace' })).toBeVisible();

    await page.getByRole('button', { name: /2D \/ Basic 3D Venue/i }).click();
    await page.getByRole('button', { name: /Open Synchronized Basic 3D Top View/i }).click();
    await expect(page.getByText(/Extruded Primitives/i)).toBeVisible();

    await page.getByRole('button', { name: /Live QR Scanner/i }).click();
    const scanBtn = page.getByRole('button', { name: 'Scan QR' });
    await scanBtn.click();
    await scanBtn.click();
    await expect(page.getByText(/Local Duplicate Blocked/i)).toBeVisible();

    await page.getByRole('button', { name: /All 136 SQL Reports/i }).click();
    await expect(page.getByRole('link', { name: 'CSV' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Excel' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Printable PDF' })).toBeVisible();
  });

  test('NAV-04 / GST-07: Zero-Install Guest Companion enforces seat & room concealment', async ({ page }) => {
    await page.goto(`${WEB}/g/demo-guest-pass-riya`);
    await expect(page.getByText(/Riya Shah/i)).toBeVisible();
    await expect(page.getByText(/Revealed Upon Check-In & Host Release/i)).toBeVisible();
  });

  test('NAV-05 / ADM: Provider Governance Console renders live P11 revenue & all 136 reports', async ({ page }) => {
    await page.goto(`${PROV}/`);
    await expect(page.getByText(/Live PostgreSQL Connected/i)).toBeVisible();
    await expect(page.getByText(/₹4248/)).toBeVisible();
    await page.getByRole('button', { name: /All Canonical Reports \(136\)/i }).click();
    await expect(page.getByText(/U06 · My Incident/i)).toBeVisible();
  });
});
