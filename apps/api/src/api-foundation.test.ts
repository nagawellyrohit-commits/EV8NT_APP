import { describe, expect, it } from 'vitest';
import { HttpException } from '@nestjs/common';
import {
  BillingController,
  HealthController,
  MarketplaceController,
  ReportsController,
} from './modules/core.controllers.js';
import { buildMasterBootstrapSeed } from './common/bootstrap-seed.js';
import { QuarantineSafeModerationAdapter } from './integrations/adapters.js';

describe('@ev8nt/api — Stage 04 Platform Foundation Verification', () => {
  it('exposes public Marketplace Home with DEC-01 navigation and zero native ratings', () => {
    const ctrl = new MarketplaceController();
    const home = ctrl.getPublicHome('Mumbai');
    expect(home.surface).toBe('Home');
    expect(home.requiresLogin).toBe(false);
    expect(home.nativeRatingsSupported).toBe(false);
    expect(home.pr01SampleFormat).toBe('Above ₹5,00,000 / Event');
  });

  it('masks enquiry respondent identities for unpaid visitors and unlocks only for active PS', () => {
    const ctrl = new MarketplaceController();
    const visitor = ctrl.getEnquirySummary('false');
    expect(visitor.respondentIdentityDisclosed).toBe(false);
    expect(visitor.items[0]?.respondents).toBeNull();
    expect(visitor.items[0]?.responseCount).toBe(6);

    const subscriber = ctrl.getEnquirySummary('true');
    expect(subscriber.respondentIdentityDisclosed).toBe(true);
    expect(subscriber.items[0]?.respondents).not.toBeNull();
  });

  it('enforces LBS-R04 HTTP 451 consent-before-UPI-QR gate and generates ₹4,248 PS UPI QR when consented', async () => {
    const ctrl = new BillingController();
    await expect(ctrl.createUpiIntent({ chargeType: 'PS', personalConsentVersionIds: [] })).rejects.toThrow(
      HttpException,
    );
    try {
      await ctrl.createUpiIntent({ chargeType: 'PS' });
    } catch (e) {
      expect((e as HttpException).getStatus()).toBe(451);
    }

    const res = await ctrl.createUpiIntent({
      chargeType: 'PS',
      personalConsentVersionIds: ['terms-v1', 'aup-v1', 'privacy-v1'],
      idempotencyKey: 'idem-ps-001',
    });
    expect(res.breakdown.grossInr).toBe(4248);
    expect(res.paymentMethod).toBe('UPI_QR_ONLY');
    expect(res.qr.upiUri).toContain('am=4248.00');
  });

  it('serves all 136 canonical reports and bootstraps Master Admin Hiren Jhaveri server-side', () => {
    const reports = new ReportsController().getCatalogue();
    expect(reports.totalCanonicalReports).toBe(136);
    expect(reports.totalHubs).toBe(37);

    const seed = buildMasterBootstrapSeed();
    expect(seed.masterAdmin.fullName).toBe('Hiren Jhaveri');
    expect(seed.masterAdmin.isMaster).toBe(true);

    const health = new HealthController().getHealth();
    expect(health.navigation.workspaceTabs.at(-1)).toBe('Marketplace');
  });

  it('quarantines unsupported MIME assets safely (ADM-05)', async () => {
    const mod = new QuarantineSafeModerationAdapter();
    const bad = await mod.screenAsset({ s3Key: 'q/payload.exe', mimeType: 'application/x-msdownload' });
    expect(bad.decision).toBe('quarantined');
    const good = await mod.screenAsset({ s3Key: 'q/stage.jpg', mimeType: 'image/jpeg' });
    expect(good.decision).toBe('cleared');
  });
});
