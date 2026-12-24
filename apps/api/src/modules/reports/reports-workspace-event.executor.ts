/**
 * Live PostgreSQL Canonical Report Executor — Workspace/Partner/Client (W01–W12)
 * & Event Operations (E01–E60): 72 Reports.
 */
import { calculateEventGuestCheckinBilling } from '@ev8nt/contracts';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { PartialReportOutput, ReportQueryFilters } from './reports-provider-marketplace.executor.js';

export async function executeWorkspaceAndEventReport(
  prisma: PrismaService,
  reportId: string,
  filters: ReportQueryFilters,
): Promise<PartialReportOutput | null> {
  const now = new Date();
  const wsFilter = filters.workspaceId ? { workspaceId: filters.workspaceId } : {};
  const evFilter = filters.eventId ? { eventId: filters.eventId } : {};
  const evOwnerFilter = filters.workspaceId ? { creatorWorkspaceId: filters.workspaceId } : {};

  switch (reportId) {
    // ===================== WORKSPACE / PARTNER / CLIENT (W01–W12) =====================
    case 'W01': {
      const [totalEvents, activeEvents, ownEvents, closedEvents] = await Promise.all([
        prisma.event.count({ where: evOwnerFilter }),
        prisma.event.count({ where: { ...evOwnerFilter, lifecycleStatus: 'active' } }),
        prisma.event.count({ where: { ...evOwnerFilter, isOwnEvent: true } }),
        prisma.event.count({ where: { ...evOwnerFilter, lifecycleStatus: 'closed' } }),
      ]);
      return { truthState: 'actual', metrics: { distinctSharedEvents: totalEvents, activeEvents, ownEvents, closedEvents } };
    }
    case 'W02': {
      const [clients, associations] = await Promise.all([
        prisma.directoryRecord.count({ where: { ...wsFilter, recordType: 'client' } }),
        prisma.businessAssociation.count({ where: filters.workspaceId ? { hostWorkspaceId: filters.workspaceId, relationshipType: 'client', status: 'active' } : { relationshipType: 'client', status: 'active' } }),
      ]);
      return { truthState: 'actual', metrics: { directClientRecords: clients, activeClientAssociations: associations } };
    }
    case 'W03': {
      const events = await prisma.event.findMany({
        where: evOwnerFilter,
        include: { tasks: true, registrations: true },
        take: 25,
      });
      return {
        truthState: 'actual',
        metrics: {
          comparedEventsCount: events.length,
          events: events.map((e) => ({
            eventId: e.id,
            name: e.name,
            approvedTasks: e.tasks.filter((t) => t.status === 'approved').length,
            totalTasks: e.tasks.length,
            registeredGuests: e.registrations.length,
          })),
        },
      };
    }
    case 'W04': {
      const [assigned, unassigned, overdue, approved] = await Promise.all([
        prisma.task.count({ where: { ...wsFilter, primaryAssigneeUserId: { not: null } } }),
        prisma.task.count({ where: { ...wsFilter, primaryAssigneeUserId: null } }),
        prisma.task.count({ where: { ...wsFilter, status: { not: 'approved' }, dueAt: { lt: now } } }),
        prisma.task.count({ where: { ...wsFilter, status: 'approved' } }),
      ]);
      return { truthState: 'actual', metrics: { assignedTasks: assigned, unassignedTasks: unassigned, overdueOpenTasks: overdue, approvedTasks: approved } };
    }
    case 'W05': {
      const [totalTasks, approvedTasks, pendingApproval, overdue] = await Promise.all([
        prisma.task.count({ where: wsFilter }),
        prisma.task.count({ where: { ...wsFilter, status: 'approved' } }),
        prisma.task.count({ where: { ...wsFilter, status: 'submitted_for_approval' } }),
        prisma.task.count({ where: { ...wsFilter, status: { not: 'approved' }, dueAt: { lt: now } } }),
      ]);
      return { truthState: 'actual', metrics: { assignedTotal: totalTasks, approvedTotal: approvedTasks, pendingApproval, overdueTasks: overdue, employeeSurveillanceRating: null } };
    }
    case 'W06': {
      const reqs = await prisma.vendorRequirement.findMany({ where: wsFilter });
      return {
        truthState: 'actual',
        metrics: {
          vendorRequirements: reqs.length,
          deliveredOrAccepted: reqs.filter((r) => r.deliveryStatus === 'delivered' || r.deliveryStatus === 'accepted').length,
          informationalRecordedAmountInr: reqs.reduce((s, r) => s + (r.recordedAmountInr ?? 0), 0),
          isPlatformAccountingLedger: false,
        },
      };
    }
    case 'W07': {
      const reqs = await prisma.vendorRequirement.findMany({ where: wsFilter });
      return {
        truthState: 'actual',
        metrics: {
          assignedRequirements: reqs.length,
          acceptedDeliveries: reqs.filter((r) => r.deliveryStatus === 'accepted').length,
          openIssues: reqs.filter((r) => r.deliveryStatus === 'issue').length,
        },
      };
    }
    case 'W08': {
      const [activeMembers, inactiveMembers, infoOnlyDirectory] = await Promise.all([
        prisma.workspaceMembership.count({ where: { ...wsFilter, accessState: 'active' } }),
        prisma.workspaceMembership.count({ where: { ...wsFilter, accessState: 'inactive' } }),
        prisma.directoryRecord.count({ where: { ...wsFilter, accessState: 'info_only' } }),
      ]);
      return { truthState: 'actual', metrics: { activeMembers, inactiveMembers, infoOnlyDirectoryRecords: infoOnlyDirectory } };
    }
    case 'W09': {
      const [activePs, activePa, reassignedPs] = await Promise.all([
        prisma.primarySubscription.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.paidAssociation.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.primarySubscription.count({ where: { status: 'reassigned' } }),
      ]);
      return { truthState: 'actual', metrics: { activePs, activePa, reassignedPs } };
    }
    case 'W10': {
      const [invoices, wallets, channels] = await Promise.all([
        prisma.invoice.findMany(),
        prisma.eventWallet.findMany({ where: filters.workspaceId ? { payerWorkspaceId: filters.workspaceId } : {} }),
        prisma.connectedChannel.count(),
      ]);
      return {
        truthState: 'actual',
        metrics: {
          platformInvoicesCount: invoices.length,
          platformInvoicesTotalInr: invoices.reduce((s, i) => s + i.totalPaise, 0) / 100,
          eventWalletsCount: wallets.length,
          connectedExternalChannels: channels,
          directThirdPartyChannelBilling: true,
        },
      };
    }
    case 'W11': {
      const [pendingTasks, openIncidents, pendingLicences] = await Promise.all([
        prisma.task.count({ where: { ...wsFilter, status: 'submitted_for_approval' } }),
        prisma.incident.count({ where: { status: { not: 'resolved' } } }),
        prisma.eventLicence.count({ where: { status: { in: ['pending', 'query', 'rejected'] } } }),
      ]);
      return { truthState: 'actual', metrics: { pendingTaskApprovals: pendingTasks, openIncidents, pendingLicences } };
    }
    case 'W12': {
      const [workspaceLogs, privacyGrants] = await Promise.all([
        prisma.auditLog.count({ where: { domain: { in: ['workspace', 'event_closure', 'provider_privacy'] } } }),
        prisma.exceptionalAccessGrant.count(),
      ]);
      return { truthState: 'actual', metrics: { auditEntries: workspaceLogs, exceptionalAccessGrants: privacyGrants } };
    }

    // ===================== EVENT OPERATIONS (E01–E60) =====================
    case 'E01': {
      const [openTasks, openIncidents, pendingLicences, registeredGuests] = await Promise.all([
        prisma.task.count({ where: { ...evFilter, status: { not: 'approved' } } }),
        prisma.incident.count({ where: { ...evFilter, status: { not: 'resolved' } } }),
        prisma.eventLicence.count({ where: { ...evFilter, status: { not: 'obtained' } } }),
        prisma.eventRegistration.count({ where: evFilter }),
      ]);
      return { truthState: 'actual', metrics: { outstandingTasks: openTasks, openIncidents, nonObtainedLicences: pendingLicences, registeredGuests, inventedCompositeScore: null } };
    }
    case 'E02': {
      const [draft, active, closed] = await Promise.all([
        prisma.event.count({ where: { ...evOwnerFilter, lifecycleStatus: 'draft' } }),
        prisma.event.count({ where: { ...evOwnerFilter, lifecycleStatus: 'active' } }),
        prisma.event.count({ where: { ...evOwnerFilter, lifecycleStatus: 'closed' } }),
      ]);
      return { truthState: 'actual', metrics: { draftEvents: draft, activeEvents: active, closedEvents: closed } };
    }
    case 'E03': {
      const [activities, tasks, approvedTasks, returnedTasks] = await Promise.all([
        prisma.itineraryActivity.count({ where: evFilter }),
        prisma.task.count({ where: evFilter }),
        prisma.task.count({ where: { ...evFilter, status: 'approved' } }),
        prisma.task.count({ where: { ...evFilter, status: 'returned' } }),
      ]);
      return { truthState: 'actual', metrics: { namedActivities: activities, totalTasks: tasks, approvedTasks, returnedTasks } };
    }
    case 'E04': {
      const [returnedTasks, openIncidents, vendorIssues, rejectedLicences] = await Promise.all([
        prisma.task.count({ where: { ...evFilter, status: 'returned' } }),
        prisma.incident.count({ where: { ...evFilter, status: { not: 'resolved' } } }),
        prisma.vendorRequirement.count({ where: { ...evFilter, deliveryStatus: 'issue' } }),
        prisma.eventLicence.count({ where: { ...evFilter, status: { in: ['rejected', 'expired'] } } }),
      ]);
      return { truthState: 'actual', metrics: { returnedTasks, openIncidents, vendorDeliveryIssues: vendorIssues, licenceExceptions: rejectedLicences } };
    }
    case 'E05': {
      const tasks = await prisma.task.findMany({ where: { ...wsFilter, ...evFilter } });
      return {
        truthState: 'actual',
        metrics: {
          totalTasks: tasks.length,
          unassigned: tasks.filter((t) => t.status === 'unassigned').length,
          inProgress: tasks.filter((t) => t.status === 'in_progress').length,
          submitted: tasks.filter((t) => t.status === 'submitted_for_approval').length,
          approved: tasks.filter((t) => t.status === 'approved').length,
          avgProgressSteps: tasks.length ? Number((tasks.reduce((s, t) => s + t.progressSteps, 0) / tasks.length).toFixed(2)) : 0,
        },
      };
    }
    case 'E06': {
      const tasks = await prisma.task.findMany({ where: { ...wsFilter, ...evFilter } });
      return {
        truthState: 'actual',
        metrics: {
          preEventTasks: tasks.filter((t) => t.phase === 'pre').length,
          duringEventTasks: tasks.filter((t) => t.phase === 'during').length,
          postEventTasks: tasks.filter((t) => t.phase === 'post').length,
        },
      };
    }
    case 'E07': {
      const tasks = await prisma.task.findMany({ where: { ...wsFilter, ...evFilter } });
      const openOverdue = tasks.filter((t) => t.status !== 'approved' && t.dueAt < now).length;
      const completedLate = tasks.filter((t) => t.approvedAt && t.approvedAt > t.dueAt).length;
      const completedOnTime = tasks.filter((t) => t.approvedAt && t.approvedAt <= t.dueAt).length;
      return { truthState: 'actual', metrics: { openOverdue, completedLate, completedOnTime } };
    }
    case 'E08': {
      const [mediaCount, clearedMedia, pendingApprovals, returnedCount] = await Promise.all([
        prisma.taskMediaItem.count({ where: filters.eventId ? { task: { eventId: filters.eventId } } : {} }),
        prisma.taskMediaItem.count({ where: { ...(filters.eventId ? { task: { eventId: filters.eventId } } : {}), moderationStatus: 'cleared' } }),
        prisma.task.count({ where: { ...evFilter, status: 'submitted_for_approval' } }),
        prisma.task.count({ where: { ...evFilter, status: 'returned' } }),
      ]);
      return { truthState: 'actual', metrics: { timestampedEvidenceCount: mediaCount, clearedEvidenceCount: clearedMedia, pendingApprovals, returnedForRevision: returnedCount } };
    }
    case 'E09': {
      const [uniqueRegs, preliminaryGuests, registeredGuests] = await Promise.all([
        prisma.eventRegistration.count({ where: evFilter }),
        prisma.guest.count({ where: { recordStage: 'preliminary' } }),
        prisma.guest.count({ where: { recordStage: 'registered' } }),
      ]);
      return { truthState: 'actual', metrics: { uniqueEventRegistrations: uniqueRegs, preliminaryDirectoryGuests: preliminaryGuests, registeredDirectoryGuests: registeredGuests } };
    }
    case 'E10': {
      const logs = await prisma.campaignRecipientLog.findMany({
        where: filters.eventId ? { campaign: { eventId: filters.eventId } } : {},
      });
      return {
        truthState: 'actual',
        metrics: {
          intendedRecipients: logs.length,
          deliveredCount: logs.filter((l) => ['delivered', 'read', 'clicked', 'replied'].includes(l.deliveryStatus)).length,
          failedCount: logs.filter((l) => l.deliveryStatus === 'failed').length,
        },
      };
    }
    case 'E11': {
      const regs = await prisma.eventRegistration.findMany({ where: evFilter });
      return {
        truthState: 'actual',
        metrics: {
          invitedTotal: regs.length,
          accepted: regs.filter((r) => r.rsvpStatus === 'accepted').length,
          declined: regs.filter((r) => r.rsvpStatus === 'declined').length,
          pending: regs.filter((r) => r.rsvpStatus === 'invited' || r.rsvpStatus === 'pending').length,
        },
      };
    }
    case 'E12': {
      const [completeRegs, pendingRegs, docsCount] = await Promise.all([
        prisma.eventRegistration.count({ where: { ...evFilter, registrationStatus: 'complete' } }),
        prisma.eventRegistration.count({ where: { ...evFilter, registrationStatus: { not: 'complete' } } }),
        prisma.guestDocument.count(),
      ]);
      return { truthState: 'actual', metrics: { completeRegistrations: completeRegs, incompleteRegistrations: pendingRegs, guestDocumentsTracked: docsCount, rawKycExported: false } };
    }
    case 'E13': {
      const groups = await prisma.guest.groupBy({ by: ['guestCategory'], _count: { id: true } });
      return {
        truthState: 'actual',
        metrics: { segments: groups.map((g) => ({ category: g.guestCategory ?? 'Uncategorized', count: g._count.id })) },
      };
    }
    case 'E14': {
      const [issued, checkedIn] = await Promise.all([
        prisma.eventRegistration.count({ where: evFilter }),
        prisma.eventRegistration.count({ where: { ...evFilter, checkedInAt: { not: null } } }),
      ]);
      return { truthState: 'actual', metrics: { activeEventQrCredentials: issued, redeemedAtEntry: checkedIn, qrSecretsExported: false } };
    }
    case 'E15': {
      const [distinctCheckedIn, repeatEntries, totalRegistered] = await Promise.all([
        prisma.scanTransaction.count({ where: { ...evFilter, scanMode: 'entry', isFirstDistinct: true } }),
        prisma.scanTransaction.count({ where: { ...evFilter, scanMode: 'entry', isFirstDistinct: false } }),
        prisma.eventRegistration.count({ where: evFilter }),
      ]);
      return { truthState: 'provisional', metrics: { distinctRegisteredCheckedIn: distinctCheckedIn, repeatEntryScansSeparate: repeatEntries, registeredTotal: totalRegistered } };
    }
    case 'E16': {
      const [byGate, giftCount, overrideCount] = await Promise.all([
        prisma.scanTransaction.groupBy({ by: ['gateLabel'], where: evFilter, _count: { id: true } }),
        prisma.giftRedemption.count({ where: evFilter }),
        prisma.giftRedemption.count({ where: { ...evFilter, isAdminOverride: true } }),
      ]);
      return {
        truthState: 'actual',
        metrics: {
          gateDistribution: byGate.map((g) => ({ gate: g.gateLabel, scanCount: g._count.id })),
          totalGiftsRedeemed: giftCount,
          adminOverrideRedemptions: overrideCount,
          billedToGuestWallet: 0,
        },
      };
    }
    case 'E17': {
      const [totalSynced, firstDistinct, duplicatesOrRepeats] = await Promise.all([
        prisma.scanTransaction.count({ where: evFilter }),
        prisma.scanTransaction.count({ where: { ...evFilter, isFirstDistinct: true } }),
        prisma.scanTransaction.count({ where: { ...evFilter, isFirstDistinct: false } }),
      ]);
      return { truthState: 'actual', metrics: { acceptedSyncedScans: totalSynced, distinctFirstEntries: firstDistinct, repeatOrDuplicateScans: duplicatesOrRepeats } };
    }
    case 'E18': {
      const [gifts, overrides] = await Promise.all([
        prisma.giftRedemption.count({ where: evFilter }),
        prisma.giftRedemption.count({ where: { ...evFilter, isAdminOverride: true } }),
      ]);
      return { truthState: 'actual', metrics: { uniqueGiftRedemptions: gifts, adminOverrides: overrides, guestCheckinChargeCreated: 0 } };
    }
    case 'E19': {
      if (!filters.eventId) {
        const wallets = await prisma.eventWallet.findMany();
        return { truthState: 'actual', metrics: { trackedEventWallets: wallets.length } };
      }
      const wallet = await prisma.eventWallet.findUnique({ where: { eventId: filters.eventId } });
      if (!wallet) return { truthState: 'not_applicable', metrics: {} };
      const calc = calculateEventGuestCheckinBilling({
        confirmedDistinctMainCheckins: wallet.confirmedDistinctCheckins,
        depositBalanceInr: wallet.depositBalancePaise / 100,
      });
      return { truthState: wallet.reconciliationStatus === 'reconciled' ? 'actual' : 'provisional', metrics: { ...calc } };
    }
    case 'E20':
    case 'E21':
    case 'E22':
    case 'E23': {
      const layouts = await prisma.venueLayout.findMany({ where: evFilter, include: { seatAllocations: true } });
      const allSeats = layouts.flatMap((l) => l.seatAllocations);
      const allocatedSeats = allSeats.filter((s) => s.status === 'allocated').length;
      const reservedSeats = allSeats.filter((s) => s.status === 'reserved').length;
      const blockedSeats = allSeats.filter((s) => s.status === 'blocked').length;
      return {
        truthState: 'actual',
        metrics: {
          layoutVersions: layouts.length,
          configuredSeats: allSeats.length,
          allocatedSeats,
          reservedSeats,
          blockedSeats,
          availableSeats: allSeats.length - allocatedSeats - reservedSeats - blockedSeats,
        },
      };
    }
    case 'E24':
    case 'E25':
    case 'E26': {
      const [activities, activityScans] = await Promise.all([
        prisma.itineraryActivity.findMany({ where: evFilter }),
        prisma.scanTransaction.count({ where: { ...evFilter, scanMode: 'activity' } }),
      ]);
      return {
        truthState: 'actual',
        metrics: {
          namedActivitiesCount: activities.length,
          qrEnabledActivities: activities.filter((a) => a.qrEnabled).length,
          activityAttendanceScans: activityScans,
          usesActualNamedActivities: true,
        },
      };
    }
    case 'E27':
    case 'E28':
    case 'E29': {
      const [segments, allocations, passportWarnings, visaDocs] = await Promise.all([
        prisma.travelSegment.findMany({ where: evFilter }),
        prisma.travelAllocation.findMany({ where: filters.eventId ? { segment: { eventId: filters.eventId } } : {} }),
        prisma.guestDocument.count({ where: { docType: 'passport', sixMonthWarningFlagged: true } }),
        prisma.guestDocument.count({ where: { docType: 'visa' } }),
      ]);
      return {
        truthState: 'actual',
        metrics: {
          travelSegmentsCount: segments.length,
          plannedCapacity: segments.reduce((s, x) => s + x.plannedCapacity, 0),
          mappedPassengers: allocations.length,
          unmatchedTickets: allocations.filter((a) => a.ticketStatus === 'unmatched').length,
          sixMonthPassportWarnings: passportWarnings,
          visaRecordsTracked: visaDocs,
        },
      };
    }
    case 'E30':
    case 'E31':
    case 'E32': {
      const blocks = await prisma.accommodationBlock.findMany({ where: evFilter, include: { allocations: true } });
      const reservedRooms = blocks.reduce((s, b) => s + b.reservedRooms, 0);
      const allAlloc = blocks.flatMap((b) => b.allocations);
      return {
        truthState: 'actual',
        metrics: {
          accommodationBlocks: blocks.length,
          reservedRooms,
          allocatedRooms: allAlloc.length,
          disclosedToGuestCount: allAlloc.filter((a) => a.disclosedToGuest).length,
          roomConflicts: allAlloc.filter((a) => a.stayStatus === 'conflict').length,
        },
      };
    }
    case 'E33':
    case 'E34':
    case 'E35': {
      const legs = await prisma.transferLeg.findMany({ where: evFilter, include: { assignments: true } });
      const totalSeats = legs.reduce((s, l) => s + l.seatCapacity, 0);
      const assignedPax = legs.reduce((s, l) => s + l.assignments.length, 0);
      return {
        truthState: 'actual',
        metrics: {
          transferLegs: legs.length,
          seatCapacityTotal: totalSeats,
          assignedPassengers: assignedPax,
          delayedLegs: legs.filter((l) => l.delayMinutes > 0 || l.status === 'delayed').length,
          capacityConflicts: legs.filter((l) => l.status === 'conflict').length,
        },
      };
    }
    case 'E36':
    case 'E37':
    case 'E38': {
      const logs = await prisma.campaignRecipientLog.findMany({
        where: filters.eventId ? { campaign: { eventId: filters.eventId } } : {},
      });
      return {
        truthState: 'actual',
        metrics: {
          totalRecipients: logs.length,
          delivered: logs.filter((l) => ['delivered', 'read', 'clicked', 'replied'].includes(l.deliveryStatus)).length,
          readOrEngaged: logs.filter((l) => ['read', 'clicked', 'replied'].includes(l.deliveryStatus)).length,
          failed: logs.filter((l) => l.deliveryStatus === 'failed').length,
          directThirdPartyBilling: true,
        },
      };
    }
    case 'E39':
    case 'E40':
    case 'E41':
    case 'E42': {
      const [vendorReqs, totalLicences, obtainedLicences, openIncidents] = await Promise.all([
        prisma.vendorRequirement.findMany({ where: evFilter }),
        prisma.eventLicence.count({ where: evFilter }),
        prisma.eventLicence.count({ where: { ...evFilter, status: 'obtained' } }),
        prisma.incident.count({ where: { ...evFilter, status: { not: 'resolved' } } }),
      ]);
      return {
        truthState: 'actual',
        metrics: {
          vendorRequirementsCount: vendorReqs.length,
          optionalExternalDocsUploaded: vendorReqs.filter((r) => Boolean(r.externalDocS3Key)).length,
          deliveredOrAccepted: vendorReqs.filter((r) => r.deliveryStatus === 'delivered' || r.deliveryStatus === 'accepted').length,
          deliveryIssues: vendorReqs.filter((r) => r.deliveryStatus === 'issue').length,
          totalLicences,
          obtainedLicences,
          openIncidents,
        },
      };
    }
    case 'E43':
    case 'E44':
    case 'E45':
    case 'E46': {
      const items = await prisma.inventoryItem.findMany({ where: { ...wsFilter, ...evFilter }, include: { movements: true } });
      const movements = items.flatMap((i) => i.movements);
      return {
        truthState: 'actual',
        metrics: {
          stockItemsTracked: items.length,
          openingQtyTotal: items.reduce((s, i) => s + i.openingQty, 0),
          movementsRecorded: movements.length,
          damagedOrMissingQty: movements.filter((m) => m.movementType === 'damaged' || m.movementType === 'missing').reduce((s, m) => s + m.quantity, 0),
          returnedReusableQty: movements.filter((m) => m.movementType === 'return_reusable').reduce((s, m) => s + m.quantity, 0),
          stockValuationIncluded: false,
        },
      };
    }
    case 'E47':
    case 'E48': {
      const artists = await prisma.artistEngagement.findMany({ where: evFilter });
      return {
        truthState: 'actual',
        metrics: {
          artistEngagements: artists.length,
          fullyReady: artists.filter((a) => a.riderReady && a.techReady && a.hospitalityReady).length,
          rehearsalsCompleted: artists.filter((a) => a.rehearsalDone).length,
        },
      };
    }
    case 'E49':
    case 'E50':
    case 'E51': {
      const orders = await prisma.hospitalityMealOrder.findMany({ where: evFilter });
      return {
        truthState: 'actual',
        metrics: {
          totalMealAllocations: orders.length,
          servedCount: orders.filter((o) => o.orderStatus === 'served').length,
          dietaryPreferencesDeclared: orders.filter((o) => Boolean(o.dietaryPreference)).length,
          serviceExceptions: orders.filter((o) => Boolean(o.serviceException)).length,
        },
      };
    }
    case 'E52':
    case 'E53': {
      const licences = await prisma.eventLicence.findMany({ where: evFilter });
      return {
        truthState: 'actual',
        metrics: {
          totalLicences: licences.length,
          obtainedWithMandatoryCopy: licences.filter((l) => l.status === 'obtained' && Boolean(l.obtainedCopyMediaId)).length,
          pendingOrQuery: licences.filter((l) => l.status === 'pending' || l.status === 'query' || l.status === 'applied').length,
          expiredOrRejected: licences.filter((l) => l.status === 'expired' || l.status === 'rejected').length,
        },
      };
    }
    case 'E54':
    case 'E55': {
      const incidents = await prisma.incident.findMany({ where: evFilter });
      return {
        truthState: 'actual',
        metrics: {
          reportedIncidents: incidents.length,
          openIncidents: incidents.filter((i) => i.status !== 'resolved').length,
          resolvedIncidents: incidents.filter((i) => i.status === 'resolved').length,
          criticalSeverityCount: incidents.filter((i) => i.severity === 'critical').length,
        },
      };
    }
    case 'E56':
    case 'E57': {
      const surveys = await prisma.survey.findMany({
        where: evFilter,
        include: { responses: { select: { id: true, respondentUserId: true } } },
      });
      const totalResponses = surveys.reduce((s, x) => s + x.responses.length, 0);
      const anonymousLeaks = surveys
        .filter((s) => s.isAnonymous)
        .flatMap((s) => s.responses)
        .filter((r) => r.respondentUserId !== null).length;
      return {
        truthState: 'actual',
        metrics: { surveyCount: surveys.length, totalResponses, anonymousIdentityExposureCount: anonymousLeaks },
      };
    }
    case 'E58': {
      const [unapprovedTasks, openIncidents, unobtainedLicences, closure] = await Promise.all([
        prisma.task.count({ where: { ...evFilter, status: { not: 'approved' } } }),
        prisma.incident.count({ where: { ...evFilter, status: { not: 'resolved' } } }),
        prisma.eventLicence.count({ where: { ...evFilter, status: { not: 'obtained' } } }),
        filters.eventId ? prisma.eventClosure.findUnique({ where: { eventId: filters.eventId } }) : Promise.resolve(null),
      ]);
      return {
        truthState: 'actual',
        metrics: { unapprovedTasks, openIncidents, unobtainedLicences, archiveClosed: Boolean(closure) },
      };
    }
    case 'E59': {
      const [wallet, vendorIssues] = await Promise.all([
        filters.eventId ? prisma.eventWallet.findUnique({ where: { eventId: filters.eventId } }) : Promise.resolve(null),
        prisma.vendorRequirement.count({ where: { ...evFilter, deliveryStatus: 'issue' } }),
      ]);
      const billing = wallet
        ? calculateEventGuestCheckinBilling({
            confirmedDistinctMainCheckins: wallet.confirmedDistinctCheckins,
            depositBalanceInr: wallet.depositBalancePaise / 100,
          })
        : null;
      return { truthState: 'actual', metrics: { guestChargeSummary: billing, vendorExceptions: vendorIssues } };
    }
    case 'E60': {
      const closure = filters.eventId
        ? await prisma.eventClosure.findUnique({ where: { eventId: filters.eventId } })
        : await prisma.eventClosure.findFirst({ orderBy: { closedAt: 'desc' } });
      return {
        truthState: closure ? 'actual' : 'not_applicable',
        metrics: closure ? { archiveVersion: closure.archiveVersion, snapshot: closure.immutableSnapshot } : {},
      };
    }

    default:
      return null;
  }
}
