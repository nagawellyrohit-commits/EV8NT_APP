/**
 * Live PostgreSQL Canonical Report Executor — Provider Admin (P01–P30),
 * Marketplace Admin (M01–M12) & Marketplace Publisher (MP01–MP06): 48 Reports.
 */
import { calculateEventGuestCheckinBilling } from '@ev8nt/contracts';
import type { MetricTruthState } from '@ev8nt/report-specs';
import type { PrismaService } from '../../prisma/prisma.service.js';

export interface ReportQueryFilters {
  eventId?: string;
  workspaceId?: string;
  userId?: string;
  vendorUserId?: string;
  establishmentId?: string;
  companionToken?: string;
}

export interface PartialReportOutput {
  truthState: MetricTruthState;
  metrics: Record<string, unknown>;
}

export async function executeProviderAndMarketplaceReport(
  prisma: PrismaService,
  reportId: string,
  filters: ReportQueryFilters,
): Promise<PartialReportOutput | null> {
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  switch (reportId) {
    // ===================== PROVIDER ADMIN (P01–P30) =====================
    case 'P01': {
      const [uniqueCreatedWorkspaces, activeWorkspaces] = await Promise.all([
        prisma.workspace.count(),
        prisma.workspace.count({ where: { memberships: { some: { accessState: 'active' } } } }),
      ]);
      return { truthState: 'actual', metrics: { uniqueCreatedWorkspaces, activeWorkspaces } };
    }
    case 'P02': {
      const [totalWorkspaces, withEstablishment] = await Promise.all([
        prisma.workspace.count(),
        prisma.workspace.count({ where: { establishmentId: { not: null } } }),
      ]);
      return { truthState: 'actual', metrics: { totalWorkspaces, directEstablishmentLinked: withEstablishment, unknownAttributionSource: totalWorkspaces - withEstablishment } };
    }
    case 'P03': {
      const [distinctVerifiedPersonalIdentities, activePsUsers, activePaRelations, activeOperationalUsers] = await Promise.all([
        prisma.user.count(),
        prisma.primarySubscription.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.paidAssociation.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.workspaceMembership.count({ where: { accessState: 'active' } }),
      ]);
      return { truthState: 'actual', metrics: { distinctVerifiedPersonalIdentities, activePsUsers, activePaRelations, activeOperationalUsers } };
    }
    case 'P04': {
      const [otpStarted, otpVerified, paidActivated] = await Promise.all([
        prisma.otpChallenge.count({ where: { purpose: 'register' } }),
        prisma.otpChallenge.count({ where: { purpose: 'register', verifiedAt: { not: null } } }),
        prisma.primarySubscription.count({ where: { status: 'active' } }),
      ]);
      return { truthState: 'actual', metrics: { registrationStarted: otpStarted, otpVerified, paidActivated, freeRegisteredUsers: 0 } };
    }
    case 'P05': {
      const [validatedEstablishments, publishedServices, byCity] = await Promise.all([
        prisma.establishment.count({ where: { validationStatus: 'verified' } }),
        prisma.serviceListing.count({ where: { isPublished: true } }),
        prisma.establishment.groupBy({ by: ['city'], _count: { id: true } }),
      ]);
      return { truthState: 'actual', metrics: { validatedEstablishments, publishedServices, distinctCities: byCity.length } };
    }
    case 'P06': {
      const [psActive, psExpired, psSuspended, paActive, paExpired, paDisassociated] = await Promise.all([
        prisma.primarySubscription.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.primarySubscription.count({ where: { status: 'expired' } }),
        prisma.primarySubscription.count({ where: { status: 'suspended' } }),
        prisma.paidAssociation.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.paidAssociation.count({ where: { status: 'expired' } }),
        prisma.paidAssociation.count({ where: { status: 'disassociated' } }),
      ]);
      return { truthState: 'actual', metrics: { psActive, psExpired, psSuspended, paActive, paExpired, paDisassociated } };
    }
    case 'P07': {
      const [psExpiring30d, paExpiring30d] = await Promise.all([
        prisma.primarySubscription.count({ where: { status: 'active', expiresAt: { gte: now, lte: in30Days } } }),
        prisma.paidAssociation.count({ where: { status: 'active', expiresAt: { gte: now, lte: in30Days } } }),
      ]);
      return { truthState: 'actual', metrics: { psDueNext30Days: psExpiring30d, paExpiringNext30Days: paExpiring30d } };
    }
    case 'P08': {
      const [psActive, paPurchases, paMonthsAgg] = await Promise.all([
        prisma.primarySubscription.count({ where: { status: 'active' } }),
        prisma.paidAssociation.count({ where: { status: 'active' } }),
        prisma.paidAssociation.aggregate({ _sum: { monthsPurchased: true }, where: { status: 'active' } }),
      ]);
      return { truthState: 'actual', metrics: { activePsCount: psActive, paidAssociationPurchases: paPurchases, totalPaMonthsPurchased: paMonthsAgg._sum.monthsPurchased ?? 0 } };
    }
    case 'P09': {
      const [individualPs, orgPs, paTotal] = await Promise.all([
        prisma.primarySubscription.count({ where: { payerType: 'individual', status: 'active' } }),
        prisma.primarySubscription.count({ where: { payerType: 'organization', status: 'active' } }),
        prisma.paidAssociation.count({ where: { status: 'active' } }),
      ]);
      return { truthState: 'actual', metrics: { individualPaidPs: individualPs, organizationPaidPs: orgPs, organizationPaidPa: paTotal } };
    }
    case 'P10': {
      const [activePs, expiredPs, reassignedPs, disassociatedPa] = await Promise.all([
        prisma.primarySubscription.count({ where: { status: 'active' } }),
        prisma.primarySubscription.count({ where: { status: 'expired' } }),
        prisma.primarySubscription.count({ where: { status: 'reassigned' } }),
        prisma.paidAssociation.count({ where: { status: 'disassociated' } }),
      ]);
      return { truthState: 'actual', metrics: { activePs, lapsedPs: expiredPs, reassignedPs, disassociatedPa } };
    }
    case 'P11': {
      const invoices = await prisma.invoice.findMany({ where: { chargeType: { in: ['PS', 'PA'] } } });
      const basePaise = invoices.reduce((s, i) => s + i.taxablePaise, 0);
      const gstPaise = invoices.reduce((s, i) => s + i.gstPaise, 0);
      const grossPaise = invoices.reduce((s, i) => s + i.totalPaise, 0);
      return {
        truthState: 'actual',
        metrics: { settledInvoiceCount: invoices.length, baseInr: basePaise / 100, gstInr: gstPaise / 100, grossInr: grossPaise / 100, thirdPartyChannelResaleExcluded: true },
      };
    }
    case 'P12': {
      const invoices = await prisma.invoice.findMany({ orderBy: { issuedAt: 'desc' }, take: 50 });
      return {
        truthState: 'actual',
        metrics: {
          totalInvoices: invoices.length,
          totalTaxableInr: invoices.reduce((s, i) => s + i.taxablePaise, 0) / 100,
          totalGstInr: invoices.reduce((s, i) => s + i.gstPaise, 0) / 100,
          invoiceNumbers: invoices.map((i) => i.invoiceNumber),
        },
      };
    }
    case 'P13': {
      const [verifiedIntents, pendingIntents, duplicateIntents] = await Promise.all([
        prisma.upiPaymentIntent.count({ where: { status: 'verified' } }),
        prisma.upiPaymentIntent.count({ where: { status: { in: ['created', 'pending'] } } }),
        prisma.upiPaymentIntent.count({ where: { status: 'duplicate' } }),
      ]);
      return { truthState: 'actual', metrics: { verifiedUpiSettlements: verifiedIntents, pendingReconciliation: pendingIntents, duplicateReferences: duplicateIntents, paymentRail: 'UPI_QR_ONLY' } };
    }
    case 'P14': {
      const [failed, refunded, duplicate] = await Promise.all([
        prisma.upiPaymentIntent.count({ where: { status: 'failed' } }),
        prisma.upiPaymentIntent.count({ where: { status: 'refunded' } }),
        prisma.upiPaymentIntent.count({ where: { status: 'duplicate' } }),
      ]);
      return { truthState: 'actual', metrics: { failedOrAmountMismatch: failed, refundedIntents: refunded, duplicateReferences: duplicate } };
    }
    case 'P15': {
      if (filters.eventId) {
        const wallet = await prisma.eventWallet.findUnique({ where: { eventId: filters.eventId } });
        if (!wallet) return { truthState: 'not_applicable', metrics: {} };
        const calc = calculateEventGuestCheckinBilling({
          confirmedDistinctMainCheckins: wallet.confirmedDistinctCheckins,
          depositBalanceInr: wallet.depositBalancePaise / 100,
        });
        return { truthState: wallet.reconciliationStatus === 'reconciled' ? 'actual' : 'provisional', metrics: { ...calc } };
      }
      const wallets = await prisma.eventWallet.findMany();
      const totalDistinct = wallets.reduce((s, w) => s + w.confirmedDistinctCheckins, 0);
      return { truthState: 'actual', metrics: { trackedEventWallets: wallets.length, totalConfirmedDistinctCheckins: totalDistinct } };
    }
    case 'P16': {
      const [channels, delivered, failed] = await Promise.all([
        prisma.connectedChannel.count(),
        prisma.campaignRecipientLog.count({ where: { deliveryStatus: { in: ['delivered', 'read', 'clicked', 'replied'] } } }),
        prisma.campaignRecipientLog.count({ where: { deliveryStatus: 'failed' } }),
      ]);
      return { truthState: 'actual', metrics: { connectedIndependentChannels: channels, reportedDelivered: delivered, reportedFailed: failed, directThirdPartyBilling: true } };
    }
    case 'P17': {
      const [totalEvents, activeEvents, closedEvents] = await Promise.all([
        prisma.event.count(),
        prisma.event.count({ where: { lifecycleStatus: 'active' } }),
        prisma.event.count({ where: { lifecycleStatus: 'closed' } }),
      ]);
      return { truthState: 'actual', metrics: { distinctEventIds: totalEvents, activeEvents, closedEvents } };
    }
    case 'P18': {
      const [tasksEvents, venueEvents, travelEvents, campaignWorkspaces] = await Promise.all([
        prisma.task.count(),
        prisma.venueLayout.count(),
        prisma.travelSegment.count(),
        prisma.communicationCampaign.count(),
      ]);
      return { truthState: 'actual', metrics: { taskRecords: tasksEvents, venueLayouts: venueEvents, travelSegments: travelEvents, campaignRuns: campaignWorkspaces } };
    }
    case 'P19': {
      const [approvedTasks, publishedActivities, validScans, closedEvents] = await Promise.all([
        prisma.task.count({ where: { status: 'approved' } }),
        prisma.itineraryActivity.count(),
        prisma.scanTransaction.count(),
        prisma.eventClosure.count(),
      ]);
      return { truthState: 'actual', metrics: { approvedTasks, publishedItineraryActivities: publishedActivities, validatedScans: validScans, completedEventClosures: closedEvents } };
    }
    case 'P20': {
      const [distinctEntries, repeatScans, giftRedemptions] = await Promise.all([
        prisma.scanTransaction.count({ where: { scanMode: 'entry', isFirstDistinct: true } }),
        prisma.scanTransaction.count({ where: { scanMode: 'entry', isFirstDistinct: false } }),
        prisma.giftRedemption.count(),
      ]);
      return { truthState: 'actual', metrics: { validDistinctEntries: distinctEntries, duplicateOrRepeatEntries: repeatScans, independentGiftRedemptions: giftRedemptions } };
    }
    case 'P21': {
      const [discoveryEvents, requirements, campaigns] = await Promise.all([
        prisma.discoveryTelemetryEvent.count(),
        prisma.requirement.count(),
        prisma.communicationCampaign.count(),
      ]);
      return { truthState: 'actual', metrics: { aggregateDiscoveryActions: discoveryEvents, marketplaceRequirements: requirements, campaignActions: campaigns } };
    }
    case 'P22': {
      const [roleChanges, disassociations, reassignments] = await Promise.all([
        prisma.auditLog.count({ where: { action: 'MEMBER_ONBOARDED_VIA_QR' } }),
        prisma.auditLog.count({ where: { action: 'WS05_DISASSOCIATION_ENFORCED' } }),
        prisma.auditLog.count({ where: { action: 'PS_REASSIGNED' } }),
      ]);
      return { truthState: 'actual', metrics: { memberOnboardings: roleChanges, disassociations, psReassignments: reassignments } };
    }
    case 'P23': {
      const [totalGrants, activeGrants, providerLogs] = await Promise.all([
        prisma.exceptionalAccessGrant.count(),
        prisma.exceptionalAccessGrant.count({ where: { expiresAt: { gt: now } } }),
        prisma.auditLog.count({ where: { domain: { in: ['provider_admin', 'provider_privacy'] } } }),
      ]);
      return { truthState: 'actual', metrics: { totalExceptionalAccessGrants: totalGrants, activeUnexpiredGrants: activeGrants, providerAuditEntries: providerLogs } };
    }
    case 'P24': {
      const [failedOtpAttempts, revokedSessions] = await Promise.all([
        prisma.otpChallenge.count({ where: { attempts: { gt: 0 } } }),
        prisma.session.count({ where: { revokedAt: { not: null } } }),
      ]);
      return { truthState: 'actual', metrics: { challengesWithFailedAttempts: failedOtpAttempts, revokedSessions, otpValuesMasked: true } };
    }
    case 'P25': {
      const [legalVersions, recordedConsents] = await Promise.all([
        prisma.legalDocumentVersion.count(),
        prisma.userConsent.count(),
      ]);
      return { truthState: 'actual', metrics: { publishedLegalVersions: legalVersions, appendOnlyConsentRecords: recordedConsents } };
    }
    case 'P26': {
      const [openTickets, assignedTickets, resolvedTickets] = await Promise.all([
        prisma.supportTicket.count({ where: { status: 'open' } }),
        prisma.supportTicket.count({ where: { status: 'assigned' } }),
        prisma.supportTicket.count({ where: { status: { in: ['resolved', 'closed'] } } }),
      ]);
      return { truthState: 'actual', metrics: { openTickets, assignedTickets, resolvedTickets } };
    }
    case 'P27': {
      const openIncidents = await prisma.incident.count({ where: { status: { not: 'resolved' } } });
      return { truthState: 'provisional', metrics: { databaseReachable: true, openOperationalIncidents: openIncidents, externalApmConfigured: false } };
    }
    case 'P28': {
      const [syncedTransactions, duplicateIgnoredCandidates] = await Promise.all([
        prisma.scanTransaction.count(),
        prisma.scanTransaction.count({ where: { isFirstDistinct: false } }),
      ]);
      return { truthState: 'actual', metrics: { syncedScanTransactions: syncedTransactions, repeatOrNonFirstScans: duplicateIgnoredCandidates } };
    }
    case 'P29': {
      const failedPayments = await prisma.upiPaymentIntent.count({ where: { status: 'failed' } });
      return { truthState: 'provisional', metrics: { recordedPaymentErrorCount: failedPayments, externalLatencyProbeConfigured: false } };
    }
    case 'P30': {
      const [openIncidents, resolvedIncidents] = await Promise.all([
        prisma.incident.count({ where: { status: { not: 'resolved' } } }),
        prisma.incident.count({ where: { status: 'resolved' } }),
      ]);
      return { truthState: 'actual', metrics: { openIncidents, resolvedIncidents } };
    }

    // ===================== MARKETPLACE ADMIN (M01–M12) =====================
    case 'M01': {
      const [totalEst, verifiedEst, publishedEst] = await Promise.all([
        prisma.establishment.count(),
        prisma.establishment.count({ where: { validationStatus: 'verified' } }),
        prisma.establishment.count({ where: { isPublished: true } }),
      ]);
      return { truthState: 'actual', metrics: { registeredEstablishments: totalEst, verifiedEstablishments: verifiedEst, publishedEstablishments: publishedEst } };
    }
    case 'M02': {
      const [pending, verified, correctionRequested, rejected] = await Promise.all([
        prisma.verificationCase.count({ where: { status: 'pending' } }),
        prisma.verificationCase.count({ where: { status: 'verified' } }),
        prisma.verificationCase.count({ where: { status: 'correction_requested' } }),
        prisma.verificationCase.count({ where: { status: 'rejected' } }),
      ]);
      return { truthState: 'actual', metrics: { pending, verified, correctionRequested, rejected } };
    }
    case 'M03': {
      const [distinctPublishedBusinesses, activeServiceListings, unpublishedListings] = await Promise.all([
        prisma.establishment.count({ where: { isPublished: true, validationStatus: 'verified' } }),
        prisma.serviceListing.count({ where: { isPublished: true } }),
        prisma.serviceListing.count({ where: { isPublished: false } }),
      ]);
      return { truthState: 'actual', metrics: { distinctPublishedBusinesses, activeServiceListings, pendingOrUnpublishedListings: unpublishedListings, nativeReviewScoresSupported: false } };
    }
    case 'M04': {
      const [categories, services, openReqs] = await Promise.all([
        prisma.taxonomyCategory.count({ where: { isActive: true } }),
        prisma.serviceListing.count({ where: { isPublished: true } }),
        prisma.requirement.count({ where: { status: 'open' } }),
      ]);
      return { truthState: 'actual', metrics: { activeCategories: categories, publishedServiceSupply: services, activePublicRequirements: openReqs } };
    }
    case 'M05': {
      const [validatedProfiles, activePs, openRequirements, totalResponses] = await Promise.all([
        prisma.establishment.count({ where: { validationStatus: 'verified' } }),
        prisma.primarySubscription.count({ where: { status: 'active', expiresAt: { gt: now } } }),
        prisma.requirement.count({ where: { status: 'open' } }),
        prisma.opportunityResponse.count(),
      ]);
      return { truthState: 'actual', metrics: { validatedProfiles, activePsEntitlements: activePs, openRequirements, totalResponses } };
    }
    case 'M06': {
      const [dueNext30Days, activeEstPs, expiredEstPs] = await Promise.all([
        prisma.primarySubscription.count({ where: { establishmentId: { not: null }, status: 'active', expiresAt: { gte: now, lte: in30Days } } }),
        prisma.primarySubscription.count({ where: { establishmentId: { not: null }, status: 'active', expiresAt: { gt: now } } }),
        prisma.primarySubscription.count({ where: { establishmentId: { not: null }, status: 'expired' } }),
      ]);
      return { truthState: 'actual', metrics: { establishmentPsActive: activeEstPs, establishmentPsDue30Days: dueNext30Days, establishmentPsExpired: expiredEstPs } };
    }
    case 'M07': {
      const [queries, profileViews, serviceViews] = await Promise.all([
        prisma.discoveryTelemetryEvent.count({ where: { eventType: 'search_query' } }),
        prisma.discoveryTelemetryEvent.count({ where: { eventType: 'profile_view' } }),
        prisma.discoveryTelemetryEvent.count({ where: { eventType: 'service_view' } }),
      ]);
      return { truthState: 'actual', metrics: { organicQueries: queries, profileImpressions: profileViews, serviceClicks: serviceViews, paidRankingSupported: false } };
    }
    case 'M08': {
      const [zeroResultQueries, openReqs] = await Promise.all([
        prisma.discoveryTelemetryEvent.count({ where: { eventType: 'search_zero_result' } }),
        prisma.requirement.count({ where: { status: 'open', responses: { none: {} } } }),
      ]);
      return { truthState: 'actual', metrics: { zeroResultQueries, unmetOpenRequirements: openReqs } };
    }
    case 'M09': {
      const [saves, networkingAccepted, requirements, responses] = await Promise.all([
        prisma.savedItem.count(),
        prisma.networkingRequest.count({ where: { status: 'accepted' } }),
        prisma.requirement.count(),
        prisma.opportunityResponse.count(),
      ]);
      return { truthState: 'actual', metrics: { totalSaves: saves, acceptedNetworkingRequests: networkingAccepted, submittedRequirements: requirements, subscriberResponses: responses } };
    }
    case 'M10': {
      const [openReqs, pausedReqs, completedReqs, responses] = await Promise.all([
        prisma.requirement.count({ where: { status: 'open' } }),
        prisma.requirement.count({ where: { status: 'paused' } }),
        prisma.requirement.count({ where: { status: 'completed' } }),
        prisma.opportunityResponse.count(),
      ]);
      return { truthState: 'actual', metrics: { openRequirements: openReqs, pausedRequirements: pausedReqs, completedRequirements: completedReqs, expressionsOfInterest: responses } };
    }
    case 'M11': {
      const [quarantined, rejected, appeals] = await Promise.all([
        prisma.mediaAsset.count({ where: { moderationStatus: 'quarantined' } }),
        prisma.mediaAsset.count({ where: { moderationStatus: 'rejected' } }),
        prisma.supportTicket.count({ where: { category: 'moderation_appeal' } }),
      ]);
      return { truthState: 'actual', metrics: { quarantinedAssets: quarantined, rejectedAssets: rejected, moderationAppeals: appeals, autoBanOnAiFlagOnly: false } };
    }
    case 'M12': {
      const [activeCategories, inactiveCategories, totalListings] = await Promise.all([
        prisma.taxonomyCategory.count({ where: { isActive: true } }),
        prisma.taxonomyCategory.count({ where: { isActive: false } }),
        prisma.serviceListing.count(),
      ]);
      return { truthState: 'actual', metrics: { activeTaxonomyCategories: activeCategories, inactiveCategories, mappedListings: totalListings } };
    }

    // ===================== MARKETPLACE PUBLISHER (MP01–MP06) =====================
    case 'MP01': {
      const estFilter = filters.establishmentId ? { establishmentId: filters.establishmentId } : {};
      const [profileViews, serviceViews] = await Promise.all([
        prisma.discoveryTelemetryEvent.count({ where: { ...estFilter, eventType: 'profile_view' } }),
        prisma.discoveryTelemetryEvent.count({ where: { ...estFilter, eventType: 'service_view' } }),
      ]);
      return { truthState: 'actual', metrics: { profileViews, serviceViews, nativeRatingsSupported: false } };
    }
    case 'MP02': {
      const [saves, netRequests, responses] = await Promise.all([
        prisma.savedItem.count(filters.establishmentId ? { where: { targetId: filters.establishmentId } } : undefined),
        prisma.networkingRequest.count(filters.establishmentId ? { where: { recipientEstablishmentId: filters.establishmentId } } : undefined),
        prisma.opportunityResponse.count(filters.establishmentId ? { where: { responderEstablishmentId: filters.establishmentId } } : undefined),
      ]);
      return { truthState: 'actual', metrics: { aggregateSaves: saves, networkingRequests: netRequests, enquiryResponses: responses } };
    }
    case 'MP03': {
      const [openOpportunities, myResponses] = await Promise.all([
        prisma.requirement.count({ where: { status: 'open' } }),
        prisma.opportunityResponse.count(filters.establishmentId ? { where: { responderEstablishmentId: filters.establishmentId } } : undefined),
      ]);
      return { truthState: 'actual', metrics: { openEligibleOpportunities: openOpportunities, expressedInterestCount: myResponses } };
    }
    case 'MP04': {
      const estFilter = filters.establishmentId ? { establishmentId: filters.establishmentId } : {};
      const [serviceViews, portfolioViews] = await Promise.all([
        prisma.discoveryTelemetryEvent.count({ where: { ...estFilter, eventType: 'service_view' } }),
        prisma.discoveryTelemetryEvent.count({ where: { ...estFilter, eventType: 'portfolio_view' } }),
      ]);
      return { truthState: 'actual', metrics: { servicePageViews: serviceViews, portfolioViews } };
    }
    case 'MP05': {
      const listings = await prisma.serviceListing.findMany({
        where: filters.establishmentId ? { establishmentId: filters.establishmentId, isPublished: true } : { isPublished: true },
        select: { primaryCategorySlug: true, minCommercialValueInr: true, pricingBasis: true },
      });
      return { truthState: 'actual', metrics: { publishedServicesCount: listings.length, categoriesCovered: [...new Set(listings.map((l) => l.primaryCategorySlug))] } };
    }
    case 'MP06': {
      const [publishedListings, activePs] = await Promise.all([
        prisma.serviceListing.count({ where: filters.establishmentId ? { establishmentId: filters.establishmentId, isPublished: true } : { isPublished: true } }),
        prisma.primarySubscription.findFirst({
          where: { ...(filters.establishmentId ? { establishmentId: filters.establishmentId } : {}), status: 'active' },
          orderBy: { expiresAt: 'desc' },
        }),
      ]);
      return { truthState: 'actual', metrics: { publishedListings, psActive: Boolean(activePs && activePs.expiresAt > now), paidThroughIso: activePs?.expiresAt.toISOString() ?? null } };
    }

    default:
      return null;
  }
}
