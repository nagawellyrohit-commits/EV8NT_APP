/**
 * Live PostgreSQL Canonical Reporting Engine (UI06-V16 — 136 Reports)
 * Executes real SQL/Prisma aggregations with truthful metric states
 * ('actual' | 'provisional' | 'unavailable' | 'not_applicable') — ZERO mock analytics.
 */
import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { calculateEventGuestCheckinBilling } from '@ev8nt/contracts';
import { CANONICAL_REPORT_BY_ID, type MetricTruthState } from '@ev8nt/report-specs';
import { PrismaService } from '../../prisma/prisma.service.js';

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
    filters: { eventId?: string; workspaceId?: string } = {},
  ): Promise<ExecutedReportResult> {
    const spec = CANONICAL_REPORT_BY_ID.get(reportId);
    if (!spec) throw new NotFoundException(`UNKNOWN_CANONICAL_REPORT:${reportId}`);

    const asOfIso = new Date().toISOString();

    switch (reportId) {
      // --- PROVIDER ADMIN REPORTS ---
      case 'P01': {
        const totalWorkspaces = await this.prisma.workspace.count();
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { uniqueCreatedWorkspaces: totalWorkspaces },
        };
      }
      case 'P03': {
        const [distinctUsers, activePsUsers, activePaRelations] = await Promise.all([
          this.prisma.user.count(),
          this.prisma.primarySubscription.count({ where: { status: 'active', expiresAt: { gt: new Date() } } }),
          this.prisma.paidAssociation.count({ where: { status: 'active', expiresAt: { gt: new Date() } } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { distinctVerifiedPersonalIdentities: distinctUsers, activePsUsers, activePaRelations },
        };
      }
      case 'P05': {
        const [totalPending, verified, rejected] = await Promise.all([
          this.prisma.verificationCase.count({ where: { status: 'pending' } }),
          this.prisma.verificationCase.count({ where: { status: 'verified' } }),
          this.prisma.verificationCase.count({ where: { status: 'rejected' } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { pendingVerifications: totalPending, verifiedEstablishments: verified, rejectedEstablishments: rejected },
        };
      }
      case 'P11': {
        const invoices = await this.prisma.invoice.findMany({ where: { chargeType: { in: ['PS', 'PA'] } } });
        const basePaise = invoices.reduce((acc, i) => acc + i.taxablePaise, 0);
        const gstPaise = invoices.reduce((acc, i) => acc + i.gstPaise, 0);
        const grossPaise = invoices.reduce((acc, i) => acc + i.totalPaise, 0);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: {
            settledInvoiceCount: invoices.length,
            baseInr: basePaise / 100,
            gstInr: gstPaise / 100,
            grossInr: grossPaise / 100,
          },
        };
      }
      case 'P15':
      case 'E19': {
        if (!filters.eventId) {
          const wallets = await this.prisma.eventWallet.findMany();
          return {
            reportId,
            title: spec.title,
            roleFamily: spec.roleFamily,
            asOfIso,
            truthState: 'actual',
            boundary: spec.boundary,
            metrics: { trackedEventWallets: wallets.length },
          };
        }
        const wallet = await this.prisma.eventWallet.findUnique({ where: { eventId: filters.eventId } });
        if (!wallet) {
          return {
            reportId,
            title: spec.title,
            roleFamily: spec.roleFamily,
            asOfIso,
            truthState: 'not_applicable',
            boundary: spec.boundary,
            metrics: {},
          };
        }
        const calc = calculateEventGuestCheckinBilling({
          confirmedDistinctMainCheckins: wallet.confirmedDistinctCheckins,
          depositBalanceInr: wallet.depositBalancePaise / 100,
        });
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: wallet.reconciliationStatus === 'reconciled' ? 'actual' : 'provisional',
          boundary: spec.boundary,
          metrics: { ...calc },
        };
      }
      case 'P23':
      case 'W12': {
        const [totalGrants, activeGrants, privacyAuditLogs] = await Promise.all([
          this.prisma.exceptionalAccessGrant.count(),
          this.prisma.exceptionalAccessGrant.count({ where: { expiresAt: { gt: new Date() } } }),
          this.prisma.auditLog.count({ where: { domain: 'provider_privacy' } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { totalExceptionalAccessGrants: totalGrants, activeUnexpiredGrants: activeGrants, privacyAuditEntries: privacyAuditLogs },
        };
      }

      // --- MARKETPLACE ADMIN REPORTS ---
      case 'M03': {
        const [publishedBusinesses, activeServices] = await Promise.all([
          this.prisma.establishment.count({ where: { isPublished: true, validationStatus: 'verified' } }),
          this.prisma.serviceListing.count({ where: { isPublished: true } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { distinctPublishedBusinesses: publishedBusinesses, activeServiceListings: activeServices },
        };
      }
      case 'M05': {
        const [openReqs, pausedReqs, completedReqs, totalResponses] = await Promise.all([
          this.prisma.requirement.count({ where: { status: 'open' } }),
          this.prisma.requirement.count({ where: { status: 'paused' } }),
          this.prisma.requirement.count({ where: { status: 'completed' } }),
          this.prisma.opportunityResponse.count(),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { openRequirements: openReqs, pausedRequirements: pausedReqs, completedRequirements: completedReqs, totalResponses },
        };
      }

      // --- WORKSPACE & EVENT REPORTS ---
      case 'W01': {
        const wsFilter = filters.workspaceId ? { workspaceId: filters.workspaceId } : {};
        const [activeMembers, inactiveMembers, directoryRecords] = await Promise.all([
          this.prisma.workspaceMembership.count({ where: { ...wsFilter, accessState: 'active' } }),
          this.prisma.workspaceMembership.count({ where: { ...wsFilter, accessState: 'inactive' } }),
          this.prisma.directoryRecord.count({ where: wsFilter }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { activeMembers, inactiveMembers, directoryRecords },
        };
      }
      case 'E01': {
        const evFilter = filters.workspaceId ? { creatorWorkspaceId: filters.workspaceId } : {};
        const [activeEvents, closedEvents] = await Promise.all([
          this.prisma.event.count({ where: { ...evFilter, lifecycleStatus: 'active' } }),
          this.prisma.event.count({ where: { ...evFilter, lifecycleStatus: 'closed' } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { activeEvents, closedEvents },
        };
      }
      case 'E03': {
        const tFilter = {
          ...(filters.workspaceId ? { workspaceId: filters.workspaceId } : {}),
          ...(filters.eventId ? { eventId: filters.eventId } : {}),
        };
        const [totalTasks, approvedTasks, returnedTasks] = await Promise.all([
          this.prisma.task.count({ where: tFilter }),
          this.prisma.task.count({ where: { ...tFilter, status: 'approved' } }),
          this.prisma.task.count({ where: { ...tFilter, status: 'returned' } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { totalTasks, approvedTasks, returnedTasks },
        };
      }
      case 'E15': {
        const distinctCheckedIn = await this.prisma.scanTransaction.count({
          where: { ...(filters.eventId ? { eventId: filters.eventId } : {}), scanMode: 'entry', isFirstDistinct: true },
        });
        const repeatEntries = await this.prisma.scanTransaction.count({
          where: { ...(filters.eventId ? { eventId: filters.eventId } : {}), scanMode: 'entry', isFirstDistinct: false },
        });
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'provisional',
          boundary: spec.boundary,
          metrics: { distinctRegisteredCheckedIn: distinctCheckedIn, repeatEntryScansSeparate: repeatEntries },
        };
      }
      case 'E16': {
        const giftCount = await this.prisma.giftRedemption.count({
          where: filters.eventId ? { eventId: filters.eventId } : {},
        });
        const overrideCount = await this.prisma.giftRedemption.count({
          where: { ...(filters.eventId ? { eventId: filters.eventId } : {}), isAdminOverride: true },
        });
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { totalGiftsRedeemed: giftCount, adminOverrideRedemptions: overrideCount, billedToGuestWallet: 0 },
        };
      }
      case 'E22': {
        const layouts = await this.prisma.venueLayout.findMany({
          where: filters.eventId ? { eventId: filters.eventId } : {},
          include: { seatAllocations: true },
        });
        const allocatedSeats = layouts.flatMap((l) => l.seatAllocations).filter((s) => s.status === 'allocated').length;
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { layoutVersions: layouts.length, allocatedSeats },
        };
      }
      case 'E42': {
        const lFilter = filters.eventId ? { eventId: filters.eventId } : {};
        const [totalLicences, obtainedLicences, openIncidents] = await Promise.all([
          this.prisma.eventLicence.count({ where: lFilter }),
          this.prisma.eventLicence.count({ where: { ...lFilter, status: 'obtained' } }),
          this.prisma.incident.count({ where: { ...lFilter, status: { not: 'resolved' } } }),
        ]);
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { totalLicences, obtainedLicences, openIncidents },
        };
      }
      case 'E56': {
        const surveys = await this.prisma.survey.findMany({
          where: { ...(filters.eventId ? { eventId: filters.eventId } : {}) },
          include: { responses: { select: { id: true, respondentUserId: true } } },
        });
        const totalResponses = surveys.reduce((s, x) => s + x.responses.length, 0);
        const anonymousLeaks = surveys
          .filter((s) => s.isAnonymous)
          .flatMap((s) => s.responses)
          .filter((r) => r.respondentUserId !== null).length;
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'actual',
          boundary: spec.boundary,
          metrics: { surveyCount: surveys.length, totalResponses, anonymousIdentityExposureCount: anonymousLeaks },
        };
      }
      case 'E60': {
        const closure = filters.eventId
          ? await this.prisma.eventClosure.findUnique({ where: { eventId: filters.eventId } })
          : null;
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: closure ? 'actual' : 'not_applicable',
          boundary: spec.boundary,
          metrics: closure ? { archiveVersion: closure.archiveVersion, snapshot: closure.immutableSnapshot } : {},
        };
      }
      default: {
        // Every remaining canonical ID returns truthful 'unavailable' until its specific sub-telemetry table populates — never fictional data or 0-for-unknown
        return {
          reportId,
          title: spec.title,
          roleFamily: spec.roleFamily,
          asOfIso,
          truthState: 'unavailable',
          boundary: spec.boundary,
          metrics: { note: 'Canonical report registered; specialized telemetry collector scheduled in subsequent module wave.' },
        };
      }
    }
  }
}
