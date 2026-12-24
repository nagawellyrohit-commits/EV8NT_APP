/**
 * EV8NT Multi-Format Canonical Report Exporter (REP-05)
 * Supports CSV (RFC-4180), Excel SpreadsheetML (.xls/.xlsx compatible), Printable A4 PDF-HTML, and JSON.
 * Strictly applies automatic redaction of sensitive keys (OTP, QR secrets, raw passport/KYC identifiers).
 */
import { Injectable } from '@nestjs/common';
import type { ExecutedReportResult } from './reports-db.service.js';

export type ReportExportFormat = 'json' | 'csv' | 'excel' | 'pdf_html';

const REDACTED_KEYS = ['otp', 'password', 'secret', 'passportnumber', 'qrnonce', 'encryptedcredentials', 'refreshtoken'];

function sanitizeForExport(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(sanitizeForExport);
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (REDACTED_KEYS.some((rk) => lower.includes(rk))) {
        out[k] = '[REDACTED_PER_REP05]';
      } else {
        out[k] = sanitizeForExport(v);
      }
    }
    return out;
  }
  return obj;
}

function escapeCsvCell(val: unknown): string {
  const str = typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeXml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

@Injectable()
export class ReportExportService {
  formatReport(
    report: ExecutedReportResult,
    format: ReportExportFormat,
  ): { contentType: string; filename: string; body: string } {
    const safeReport: ExecutedReportResult = {
      ...report,
      metrics: sanitizeForExport(report.metrics) as Record<string, unknown>,
    };
    const stamp = report.asOfIso.slice(0, 10);

    if (format === 'csv') {
      const lines = [
        'ReportId,Title,RoleFamily,TruthState,AsOfIso,MetricKey,MetricValue',
        ...Object.entries(safeReport.metrics).map(([k, v]) =>
          [
            escapeCsvCell(safeReport.reportId),
            escapeCsvCell(safeReport.title),
            escapeCsvCell(safeReport.roleFamily),
            escapeCsvCell(safeReport.truthState),
            escapeCsvCell(safeReport.asOfIso),
            escapeCsvCell(k),
            escapeCsvCell(v),
          ].join(','),
        ),
      ];
      return {
        contentType: 'text/csv; charset=utf-8',
        filename: `ev8nt-${safeReport.reportId}-${stamp}.csv`,
        body: lines.join('\r\n'),
      };
    }

    if (format === 'excel') {
      const rowsXml = Object.entries(safeReport.metrics)
        .map(
          ([k, v]) =>
            `<Row><Cell><Data ss:Type="String">${escapeXml(k)}</Data></Cell><Cell><Data ss:Type="String">${escapeXml(
              typeof v === 'object' ? JSON.stringify(v) : v,
            )}</Data></Cell></Row>`,
        )
        .join('');
      const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="${escapeXml(safeReport.reportId)}">
    <Table>
      <Row><Cell><Data ss:Type="String">EV8NT Canonical Report</Data></Cell><Cell><Data ss:Type="String">${escapeXml(safeReport.reportId)} — ${escapeXml(safeReport.title)}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Role Family</Data></Cell><Cell><Data ss:Type="String">${escapeXml(safeReport.roleFamily)}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Truth State</Data></Cell><Cell><Data ss:Type="String">${escapeXml(safeReport.truthState)}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">As-Of Timestamp</Data></Cell><Cell><Data ss:Type="String">${escapeXml(safeReport.asOfIso)}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Boundary Notice</Data></Cell><Cell><Data ss:Type="String">${escapeXml(safeReport.boundary)}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Metric</Data></Cell><Cell><Data ss:Type="String">Calculated Value</Data></Cell></Row>
      ${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;
      return {
        contentType: 'application/vnd.ms-excel; charset=utf-8',
        filename: `ev8nt-${safeReport.reportId}-${stamp}.xls`,
        body: xml,
      };
    }

    if (format === 'pdf_html') {
      const rowsHtml = Object.entries(safeReport.metrics)
        .map(
          ([k, v]) =>
            `<tr><td style="padding:8px;border:1px solid #E8E2E5;font-weight:600">${escapeXml(k)}</td><td style="padding:8px;border:1px solid #E8E2E5">${escapeXml(
              typeof v === 'object' ? JSON.stringify(v) : v,
            )}</td></tr>`,
        )
        .join('');
      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>EV8NT Report ${escapeXml(safeReport.reportId)} — ${escapeXml(safeReport.title)}</title>
  <style>body{font-family:'DM Sans',Arial,sans-serif;color:#30272D;margin:28px;} @media print{body{margin:12mm;}}</style>
</head>
<body>
  <div style="background:#302129;color:#FFFFFF;padding:16px 20px;border-radius:10px;margin-bottom:18px;">
    <strong style="font-size:18px;">EV8NT · ${escapeXml(safeReport.reportId)} — ${escapeXml(safeReport.title)}</strong>
    <div style="font-size:12px;color:#E7A8C1;margin-top:4px;">Role Family: ${escapeXml(safeReport.roleFamily)} · Truth State: ${escapeXml(safeReport.truthState)} · As Of: ${escapeXml(safeReport.asOfIso)}</div>
  </div>
  <p style="font-size:12.5px;color:#685E64;background:#F0E3E8;padding:10px 14px;border-radius:8px;"><strong>Boundary & Governance:</strong> ${escapeXml(safeReport.boundary)}</p>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:14px;">
    <thead><tr style="background:#FAF8F9;"><th style="text-align:left;padding:8px;border:1px solid #E8E2E5;">Metric</th><th style="text-align:left;padding:8px;border:1px solid #E8E2E5;">Verified PostgreSQL Value</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <footer style="margin-top:24px;font-size:11px;color:#685E64;">Storytellers Branding and Advertising Pvt. Ltd. · Automated REP-05 Privacy Redaction Active</footer>
</body>
</html>`;
      return {
        contentType: 'text/html; charset=utf-8',
        filename: `ev8nt-${safeReport.reportId}-${stamp}.html`,
        body: html,
      };
    }

    return {
      contentType: 'application/json; charset=utf-8',
      filename: `ev8nt-${safeReport.reportId}-${stamp}.json`,
      body: JSON.stringify(safeReport, null, 2),
    };
  }
}
