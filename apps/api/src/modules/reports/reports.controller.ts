import { Controller, Get, Inject, Param, Query, Res } from '@nestjs/common';
import { CANONICAL_REPORTS, REPORT_HUBS, getReportsForRoleFamily, type ReportRoleFamily } from '@ev8nt/report-specs';
import { PublicRoute, RequireAuth, RequireOperationalPermission } from '../../common/guards/operational-permission.guard.js';
import { ReportsDbService } from './reports-db.service.js';
import { ReportExportService, type ReportExportFormat } from './report-export.service.js';

interface HttpResponseLike {
  setHeader(name: string, value: string): void;
  send(body: string): void;
}

@Controller('v1/reports')
export class ReportsDbController {
  constructor(
    @Inject(ReportsDbService) private readonly reportsDb: ReportsDbService,
    @Inject(ReportExportService) private readonly reportExport: ReportExportService,
  ) {}

  @PublicRoute()
  @Get('catalogue')
  getCatalogue(@Query('roleFamily') roleFamily?: ReportRoleFamily) {
    const items = roleFamily ? getReportsForRoleFamily(roleFamily) : CANONICAL_REPORTS;
    return {
      totalCanonicalReports: CANONICAL_REPORTS.length,
      totalHubs: REPORT_HUBS.length,
      filteredCount: items.length,
      reports: items,
    };
  }

  @RequireAuth()
  @RequireOperationalPermission('reports:view')
  @Get(':reportId/execute')
  executeReport(
    @Param('reportId') reportId: string,
    @Query('eventId') eventId?: string,
    @Query('workspaceId') workspaceId?: string,
    @Query('userId') userId?: string,
    @Query('vendorUserId') vendorUserId?: string,
    @Query('establishmentId') establishmentId?: string,
    @Query('companionToken') companionToken?: string,
  ) {
    return this.reportsDb.executeCanonicalReport(reportId, {
      eventId,
      workspaceId,
      userId,
      vendorUserId,
      establishmentId,
      companionToken,
    });
  }

  /** REP-05: Multi-Format Redacted Report Export (CSV | Excel | Printable PDF-HTML | JSON) */
  @RequireAuth()
  @RequireOperationalPermission('reports:export')
  @Get(':reportId/export')
  async exportReport(
    @Param('reportId') reportId: string,
    @Query('format') format: ReportExportFormat = 'csv',
    @Res() res: HttpResponseLike,
    @Query('eventId') eventId?: string,
    @Query('workspaceId') workspaceId?: string,
    @Query('userId') userId?: string,
    @Query('vendorUserId') vendorUserId?: string,
    @Query('establishmentId') establishmentId?: string,
    @Query('companionToken') companionToken?: string,
  ) {
    const executed = await this.reportsDb.executeCanonicalReport(reportId, {
      eventId,
      workspaceId,
      userId,
      vendorUserId,
      establishmentId,
      companionToken,
    });
    const allowed: ReportExportFormat[] = ['csv', 'excel', 'pdf_html', 'json'];
    const safeFmt = allowed.includes(format) ? format : 'csv';
    const file = this.reportExport.formatReport(executed, safeFmt);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.body);
  }
}
