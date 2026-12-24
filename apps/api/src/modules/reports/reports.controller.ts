import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { CANONICAL_REPORTS, REPORT_HUBS, getReportsForRoleFamily, type ReportRoleFamily } from '@ev8nt/report-specs';
import { ReportsDbService } from './reports-db.service.js';

@Controller('v1/reports')
export class ReportsDbController {
  constructor(@Inject(ReportsDbService) private readonly reportsDb: ReportsDbService) {}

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
}
