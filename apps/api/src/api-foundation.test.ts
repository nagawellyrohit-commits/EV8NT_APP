import { describe, expect, it } from 'vitest';
import { HealthController } from './modules/core.controllers.js';
import { LegalBillingController } from './modules/legal/legal-billing.controller.js';
import { ReportsDbController } from './modules/reports/reports.controller.js';
import { buildMasterBootstrapSeed } from './common/bootstrap-seed.js';
import { QuarantineSafeModerationAdapter } from './integrations/adapters.js';

describe('@ev8nt/api — Stage 04 Platform Foundation Verification (Zero Mock Controllers)', () => {
  it('exposes live HealthController with DEC-01 navigation labels', () => {
    const health = new HealthController().getHealth();
    expect(health.status).toBe('ok');
    expect(health.navigation.marketplaceTabs).toEqual([
      'Home',
      'Explore',
      'Saved',
      'Enquiries',
      'Chat',
      'My Workspace',
    ]);
    expect(health.navigation.workspaceTabs.at(-1)).toBe('Marketplace');
  });

  it('serves live commercial tariff calculation from LegalBillingController (PS ₹4,248 / PA ₹177)', () => {
    const ctrl = new LegalBillingController({} as never);
    const tariffs = ctrl.getCurrentTariffs();
    expect(tariffs.primarySubscription.grossInr).toBe(4248);
    expect(tariffs.paidAssociationOneMonth.grossInr).toBe(177);
    expect(tariffs.guestCheckinRule.freeThreshold).toBe(50);
    expect(tariffs.guestCheckinRule.perAdditionalDistinctGuestInr).toBe(10);
  });

  it('serves all 136 canonical reports (incl. U06) and 37 hubs from ReportsDbController', () => {
    const ctrl = new ReportsDbController({} as never, {} as never);
    const catalogue = ctrl.getCatalogue();
    expect(catalogue.totalCanonicalReports).toBe(136);
    expect(catalogue.totalHubs).toBe(37);
    expect(catalogue.reports.some((r) => r.id === 'U06')).toBe(true);
  });

  it('bootstraps Master Admin Hiren Jhaveri server-side', () => {
    const seed = buildMasterBootstrapSeed();
    expect(seed.masterAdmin.fullName).toBe('Hiren Jhaveri');
    expect(seed.masterAdmin.isMaster).toBe(true);
  });

  it('quarantines unsupported MIME assets safely (ADM-05)', async () => {
    const mod = new QuarantineSafeModerationAdapter();
    const bad = await mod.screenAsset({ s3Key: 'q/payload.exe', mimeType: 'application/x-msdownload' });
    expect(bad.decision).toBe('quarantined');
    const good = await mod.screenAsset({ s3Key: 'q/stage.jpg', mimeType: 'image/jpeg' });
    expect(good.decision).toBe('cleared');
  });
});
