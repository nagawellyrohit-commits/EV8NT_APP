import { describe, expect, it } from 'vitest';
import { CANONICAL_REPORT_BY_ID, CANONICAL_REPORTS, REPORT_HUBS, getReportsForRoleFamily } from './index.js';

describe('@ev8nt/report-specs — File 01 UI06-V16 136-Report Canonical Parity', () => {
  it('contains all 136 canonical reports and 37 historical hubs with exact role-family counts', () => {
    expect(CANONICAL_REPORTS).toHaveLength(136);
    expect(REPORT_HUBS).toHaveLength(37);
    expect(getReportsForRoleFamily('provider_admin')).toHaveLength(30);
    expect(getReportsForRoleFamily('marketplace_admin')).toHaveLength(12);
    expect(getReportsForRoleFamily('event_operations')).toHaveLength(60);
    expect(getReportsForRoleFamily('workspace_partner_client')).toHaveLength(12);
    expect(getReportsForRoleFamily('vendor')).toHaveLength(4);
    expect(getReportsForRoleFamily('individual_user')).toHaveLength(6);
    expect(getReportsForRoleFamily('personal_guest')).toHaveLength(6);
    expect(getReportsForRoleFamily('marketplace_publisher')).toHaveLength(6);
  });

  it('retains canonical boundary rules for critical commercial & guest reports', () => {
    expect(CANONICAL_REPORT_BY_ID.get('P15')?.title).toBe('Guest Charge Reconciliation');
    expect(CANONICAL_REPORT_BY_ID.get('E19')?.title).toBe('Guest Charge Ledger');
    expect(CANONICAL_REPORT_BY_ID.get('G05')?.boundary).toContain('No seat disclosure at registration');
  });
});
