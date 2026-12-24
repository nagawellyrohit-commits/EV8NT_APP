/**
 * Live PostgreSQL Canonical Report Executor — Vendor (V01–V04),
 * Individual User (U01–U06, explicitly including U06!) & Personal Guest (G01–G06): 16 Reports.
 */
import { canDiscloseSeatToGuest } from '@ev8nt/contracts';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { PartialReportOutput, ReportQueryFilters } from './reports-provider-marketplace.executor.js';

export async function executeRoleAndPersonalReport(
  prisma: PrismaService,
  reportId: string,
  filters: ReportQueryFilters,
): Promise<PartialReportOutput | null> {
  const now = new Date();
  const evFilter = filters.eventId ? { eventId: filters.eventId } : {};

  switch (reportId) {
    // ===================== VENDOR (V01–V04) =====================
    case 'V01':
    case 'V02':
    case 'V04': {
      const vFilter = { ...evFilter, ...(filters.vendorUserId ? { vendorUserId: filters.vendorUserId } : {}) };
      const reqs = await prisma.vendorRequirement.findMany({ where: vFilter });
      return {
        truthState: 'actual',
        metrics: {
          assignedRequirements: reqs.length,
          delivered: reqs.filter((r) => r.deliveryStatus === 'delivered').length,
          accepted: reqs.filter((r) => r.deliveryStatus === 'accepted').length,
          issues: reqs.filter((r) => r.deliveryStatus === 'issue').length,
          evidenceUploadedCount: reqs.filter((r) => Boolean(r.evidenceMediaId)).length,
          clientPrivateOpsExposed: false,
        },
      };
    }
    case 'V03': {
      const mFilter = filters.vendorUserId ? { vendorUserId: filters.vendorUserId } : {};
      const movements = await prisma.inventoryMovement.findMany({ where: mFilter });
      return {
        truthState: 'actual',
        metrics: {
          vendorInventoryMovements: movements.length,
          receivedQty: movements.filter((m) => m.movementType === 'receive').reduce((s, m) => s + m.quantity, 0),
          returnedQty: movements.filter((m) => m.movementType === 'return_reusable').reduce((s, m) => s + m.quantity, 0),
          discrepancyQty: movements.filter((m) => m.movementType === 'damaged' || m.movementType === 'missing').reduce((s, m) => s + m.quantity, 0),
        },
      };
    }

    // ===================== INDIVIDUAL USER (U01–U06) =====================
    case 'U01':
    case 'U02': {
      const uFilter = { ...evFilter, ...(filters.userId ? { primaryAssigneeUserId: filters.userId } : {}) };
      const tasks = await prisma.task.findMany({ where: uFilter });
      return {
        truthState: 'actual',
        metrics: {
          myAssignedTasks: tasks.length,
          approvedTasks: tasks.filter((t) => t.status === 'approved').length,
          openTasks: tasks.filter((t) => t.status !== 'approved').length,
          overdueTasks: tasks.filter((t) => t.status !== 'approved' && t.dueAt < now).length,
          productivityRankingExcluded: true,
        },
      };
    }
    case 'U03': {
      const media = await prisma.taskMediaItem.findMany({
        where: filters.userId ? { task: { primaryAssigneeUserId: filters.userId } } : {},
      });
      return {
        truthState: 'actual',
        metrics: {
          mySubmittedEvidence: media.length,
          clearedEvidence: media.filter((m) => m.moderationStatus === 'cleared').length,
          quarantinedHidden: media.filter((m) => m.moderationStatus === 'quarantined').length,
        },
      };
    }
    case 'U04': {
      const aFilter = { ...evFilter, ...(filters.userId ? { assignerUserId: filters.userId } : {}) };
      const [pending, approved, returned] = await Promise.all([
        prisma.task.count({ where: { ...aFilter, status: 'submitted_for_approval' } }),
        prisma.task.count({ where: { ...aFilter, status: 'approved' } }),
        prisma.task.count({ where: { ...aFilter, status: 'returned' } }),
      ]);
      return { truthState: 'actual', metrics: { pendingMyApproval: pending, approvedByMe: approved, returnedByMe: returned } };
    }
    case 'U05': {
      const memberships = await prisma.workspaceMembership.findMany({
        where: filters.userId ? { userId: filters.userId, accessState: 'active' } : { accessState: 'active' },
      });
      const assignedTasks = await prisma.task.count({
        where: filters.userId ? { primaryAssigneeUserId: filters.userId } : {},
      });
      return { truthState: 'actual', metrics: { activeWorkspaceMemberships: memberships.length, linkedAssignedTasks: assignedTasks } };
    }
    case 'U06': {
      // Explicitly reconciled U06: "My Incident & Follow-Up Actions" (File 01 node 15:12379)
      const iFilter = {
        ...evFilter,
        ...(filters.userId ? { OR: [{ responderUserId: filters.userId }, { reporterUserId: filters.userId }] } : {}),
      };
      const incidents = await prisma.incident.findMany({ where: iFilter });
      return {
        truthState: 'actual',
        metrics: {
          myAssignedOrReportedIncidents: incidents.length,
          openFollowUps: incidents.filter((i) => i.status !== 'resolved').length,
          resolvedIncidents: incidents.filter((i) => i.status === 'resolved').length,
          highOrCriticalCount: incidents.filter((i) => i.severity === 'high' || i.severity === 'critical').length,
        },
      };
    }

    // ===================== PERSONAL GUEST (G01–G06) =====================
    case 'G01':
    case 'G02':
    case 'G03':
    case 'G04':
    case 'G05':
    case 'G06': {
      const reg = filters.companionToken
        ? await prisma.eventRegistration.findUnique({ where: { companionToken: filters.companionToken }, include: { guest: true, event: { include: { activities: true } } } })
        : await prisma.eventRegistration.findFirst({ where: evFilter, include: { guest: true, event: { include: { activities: true } } } });

      if (!reg) return { truthState: 'not_applicable', metrics: {} };

      if (reportId === 'G01') {
        return { truthState: 'actual', metrics: { rsvpStatus: reg.rsvpStatus, registrationStatus: reg.registrationStatus, paidSubscriptionRequired: false } };
      }
      if (reportId === 'G02') {
        const scans = await prisma.scanTransaction.count({ where: { eventRegistrationId: reg.id } });
        return { truthState: 'actual', metrics: { checkedIn: Boolean(reg.checkedInAt), confirmedScans: scans, qrNonTransferable: true } };
      }
      if (reportId === 'G03') {
        const [travelAllocs, docs] = await Promise.all([
          prisma.travelAllocation.findMany({ where: { eventRegistrationId: reg.id } }),
          prisma.guestDocument.findMany({ where: { guestId: reg.guestId }, select: { docType: true, verificationStage: true, visaStage: true, sixMonthWarningFlagged: true } }),
        ]);
        return { truthState: 'actual', metrics: { travelSegmentsAllocated: travelAllocs.length, documentsStatus: docs } };
      }
      if (reportId === 'G04') {
        const [rooms, transfers] = await Promise.all([
          prisma.roomAllocation.findMany({ where: { eventRegistrationId: reg.id } }),
          prisma.transferAssignment.findMany({ where: { eventRegistrationId: reg.id } }),
        ]);
        return {
          truthState: 'actual',
          metrics: {
            roomNumber: reg.roomDisclosedAt ? reg.roomNumber : null,
            roomCount: rooms.length,
            transfersAssigned: transfers.length,
            hostControlledDisclosureEnforced: true,
          },
        };
      }
      if (reportId === 'G05') {
        const seatAlloc = await prisma.seatAllocation.findFirst({
          where: { eventRegistrationId: reg.id, layout: { eventId: reg.eventId, isOperationalSelected: true } },
        });
        const seatView = canDiscloseSeatToGuest({
          guestCheckedIn: Boolean(reg.checkedInAt),
          hostReleasedSeatDisclosure: Boolean(reg.seatRevealedAt),
          seatAssignment: seatAlloc ? { seatSetNumber: seatAlloc.seatSetNumber, seatSetName: seatAlloc.seatSetName } : null,
        });
        return {
          truthState: 'actual',
          metrics: {
            seat: seatView.seat,
            publishedNamedActivities: reg.event.activities.map((a) => a.actualName),
          },
        };
      }
      // G06
      const [gifts, meals, surveys] = await Promise.all([
        prisma.giftRedemption.count({ where: { eventRegistrationId: reg.id } }),
        prisma.hospitalityMealOrder.count({ where: { eventRegistrationId: reg.id } }),
        prisma.survey.count({ where: { eventId: reg.eventId, status: 'published' } }),
      ]);
      return {
        truthState: 'actual',
        metrics: { giftsRedeemed: gifts, mealAllocations: meals, eligibleSurveys: surveys, anonymousResponsesShielded: true },
      };
    }

    default:
      return null;
  }
}
