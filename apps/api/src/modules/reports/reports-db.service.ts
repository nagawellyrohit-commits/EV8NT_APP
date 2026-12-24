/**
 * Live PostgreSQL Canonical Reporting Engine (UI06-V16 — ALL 136 Canonical Reports Bound!)
 * Executes real SQL/Prisma aggregations across P01–P30, M01–M12, MP01–MP06,
 * W01–W12, E01–E60, V01–V04, U01–U06 (including U06), and G01–G06.
 * ZERO unbound placeholder catch-alls; ZERO mock analytics.
 */
import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { CANONICAL_REPORT_BY_ID, type MetricTruthState } from '@ev8nt/report-specs';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  executeProviderAndMarketplaceReport,
  type ReportQueryFilters,
} from './reports-provider-marketplace.executor.js';
import { executeWorkspaceAndEventReport } from './reports-workspace-event.executor.js';
import { executeRoleAndPersonalReport } from './reports-role-personal.executor.js';

export interface ExecutedReportResult {
  reportId: string;
  title: string;
  roleFamily: string;
  asOfIso: string;
  truthState: MetricTruthState;
  boundary: string;
  metrics: Record<string, unknown>;
}

@Injectable()
export class ReportsDbService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async executeCanonicalReport(
    reportId: string,
    filters: ReportQueryFilters = {},
  ): Promise<ExecutedReportResult> {
    const spec = CANONICAL_REPORT_BY_ID.get(reportId);
    if (!spec) throw new NotFoundException(`UNKNOWN_CANONICAL_REPORT:${reportId}`);

    const asOfIso = new Date().toISOString();

    const result =
      (await executeProviderAndMarketplaceReport(this.prisma, reportId, filters)) ??
      (await executeWorkspaceAndEventReport(this.prisma, reportId, filters)) ??
      (await executeRoleAndPersonalReport(this.prisma, reportId, filters));

    if (!result) {
      throw new NotFoundException(`UNBOUND_CANONICAL_REPORT:${reportId}`);
    }

    return {
      reportId,
      title: spec.title,
      roleFamily: spec.roleFamily,
      asOfIso,
      truthState: result.truthState,
      boundary: spec.boundary,
      metrics: result.metrics,
    };
  }
}
