import { describe, expect, it } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { ReportExportService } from './report-export.service.js';
import { EventsDbController } from '../events/events-db.controller.js';

describe('ReportExportService (REP-05 Redaction & Multi-Format) + Production Dev Endpoint Guard', () => {
  const exporter = new ReportExportService();

  const sampleReport = {
    reportId: 'U06',
    title: 'My Incident & Follow-Up Actions',
    roleFamily: 'user_personal' as const,
    truthState: 'actual' as const,
    asOfIso: '2026-12-24T10:00:00.000Z',
    boundary: 'Scoped strictly to authenticated operational user.',
    metrics: {
      openIncidents: 2,
      resolvedIncidents: 5,
      sensitiveCheck: {
        otpCode: '998877',
        passportNumber: 'Z9988776',
        qrNonce: 'secret-nonce-123',
        encryptedCredentials: 'aes256-blob',
        refreshToken: 'rt-secret-abc',
        passwordHash: 'argon2id-hash',
        safeField: 'Mumbai Convention Centre',
      },
    },
  };

  it('exports CSV, Excel SpreadsheetML, Printable PDF-HTML, and JSON while strictly redacting sensitive REP-05 fields', () => {
    const formats = [
      ['csv', 'text/csv', '.csv'],
      ['excel', 'application/vnd.ms-excel', '.xls'],
      ['pdf_html', 'text/html', '.html'],
      ['json', 'application/json', '.json'],
    ] as const;

    for (const [fmt, expectedType, expectedExt] of formats) {
      const out = exporter.formatReport(sampleReport, fmt);
      expect(out.contentType).toContain(expectedType);
      expect(out.filename).toContain(`ev8nt-U06-2026-12-24${expectedExt}`);
      expect(out.body).toContain('U06');
      expect(out.body).toContain('Mumbai Convention Centre');
      expect(out.body).toContain('[REDACTED_PER_REP05]');
      // Sensitive values must NEVER leak in any export format
      expect(out.body).not.toContain('998877');
      expect(out.body).not.toContain('Z9988776');
      expect(out.body).not.toContain('secret-nonce-123');
      expect(out.body).not.toContain('aes256-blob');
      expect(out.body).not.toContain('rt-secret-abc');
      expect(out.body).not.toContain('argon2id-hash');
    }
  });

  it('strictly blocks /v1/dev/preview-context with HTTP 404 NotFoundException when NODE_ENV=production', () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const controller = new EventsDbController({} as never);
      expect(() => controller.getDevPreviewContext()).toThrow(NotFoundException);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});
