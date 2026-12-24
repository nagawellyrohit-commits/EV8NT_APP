/**
 * EV8NT Server-Side Provider Master Admin & Commercial Config Bootstrap (File 01 §10)
 */
import { DEFAULT_COMMERCIAL_TARIFF } from '@ev8nt/contracts';

export interface MasterBootstrapSeed {
  masterAdmin: {
    fullName: string;
    mobileE164: string;
    roleName: 'master_admin';
    isMaster: true;
  };
  commercialConfigs: Array<{
    configKey: string;
    numericValue?: number;
    textValue?: string | null;
  }>;
}

export function buildMasterBootstrapSeed(): MasterBootstrapSeed {
  return {
    masterAdmin: {
      fullName: process.env.MASTER_ADMIN_NAME ?? 'Hiren Jhaveri',
      mobileE164: process.env.MASTER_ADMIN_MOBILE_E164 ?? '+919820000001',
      roleName: 'master_admin',
      isMaster: true,
    },
    commercialConfigs: [
      { configKey: 'PS_ANNUAL_BASE_INR', numericValue: DEFAULT_COMMERCIAL_TARIFF.psAnnualBaseInr },
      { configKey: 'PS_GST_RATE', numericValue: DEFAULT_COMMERCIAL_TARIFF.psGstRate },
      { configKey: 'PA_MONTHLY_BASE_INR', numericValue: DEFAULT_COMMERCIAL_TARIFF.paMonthlyBaseInr },
      { configKey: 'PA_GST_RATE', numericValue: DEFAULT_COMMERCIAL_TARIFF.paGstRate },
      { configKey: 'GUEST_FREE_THRESHOLD', numericValue: DEFAULT_COMMERCIAL_TARIFF.guestFreeThreshold },
      { configKey: 'GUEST_PER_CHECKIN_BASE_INR', numericValue: DEFAULT_COMMERCIAL_TARIFF.guestPerCheckinBaseInr },
      { configKey: 'GUEST_GST_RATE', textValue: 'PENDING_CA_CONFIRMATION' },
      { configKey: 'GUEST_SAC_CODE', textValue: 'PENDING_CA_CONFIRMATION' },
    ],
  };
}
