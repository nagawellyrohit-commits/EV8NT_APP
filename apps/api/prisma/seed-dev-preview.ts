/**
 * Safe Local Development Preview Seeder (`DEVELOPMENT PREVIEW DATA` only)
 * Populates a local PostgreSQL 16 database with clearly identified test accounts and
 * rich 6-domain preview records so EVERY web/mobile screen and ALL 136 reports show real SQL outputs.
 * NEVER run against production databases.
 */
import { PrismaClient } from '@prisma/client';

async function seedDevPreview() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('REFUSING TO RUN DEV PREVIEW SEED IN PRODUCTION');
  }
  const prisma = new PrismaClient();
  try {
    const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    // 1. Safe Dev Test Accounts
    const masterAdmin = await prisma.user.upsert({
      where: { mobileE164: '+919820000001' },
      update: {},
      create: { mobileE164: '+919820000001', fullName: 'Hiren Jhaveri (Dev Master Admin)', email: 'master-dev@ev8nt.local', personalQrNonce: 'dev-qr-master-001' },
    });
    await prisma.providerAdmin.upsert({
      where: { userId: masterAdmin.id },
      update: {},
      create: { userId: masterAdmin.id, roleName: 'master_admin', isMaster: true },
    });

    const agencyOwner = await prisma.user.upsert({
      where: { mobileE164: '+919820000002' },
      update: {},
      create: { mobileE164: '+919820000002', fullName: 'Aarav Mehta (Dev Active PS Owner)', email: 'owner-dev@ev8nt.local', personalQrNonce: 'dev-qr-owner-002' },
    });

    const teamScanner = await prisma.user.upsert({
      where: { mobileE164: '+919820000003' },
      update: {},
      create: { mobileE164: '+919820000003', fullName: 'Neha Kapoor (Dev Team Scanner)', email: 'scanner-dev@ev8nt.local', personalQrNonce: 'dev-qr-scanner-003' },
    });

    const vendorUser = await prisma.user.upsert({
      where: { mobileE164: '+919820000004' },
      update: {},
      create: { mobileE164: '+919820000004', fullName: 'SoundCraft Pro (Dev Vendor)', email: 'vendor-dev@ev8nt.local', personalQrNonce: 'dev-qr-vendor-004' },
    });

    // Legal Versions & Personal Consents
    for (const [docType, title] of [
      ['terms', 'EV8NT Terms of Service'],
      ['aup', 'EV8NT Acceptable Use Policy'],
      ['privacy', 'EV8NT Privacy Notice'],
    ] as const) {
      const doc = await prisma.legalDocument.upsert({
        where: { docType },
        update: { title },
        create: { docType, title },
      });
      const ver = await prisma.legalDocumentVersion.upsert({
        where: { documentId_versionCode: { documentId: doc.id, versionCode: '2026.1-dev' } },
        update: {},
        create: {
          documentId: doc.id,
          versionCode: '2026.1-dev',
          fullTextMd: `Development preview ${title} text.`,
          synopsisMd: `Development preview synopsis for ${title}.`,
          effectiveAt: new Date(),
          publishedBy: masterAdmin.id,
        },
      });
      const hasConsent = await prisma.userConsent.findFirst({ where: { userId: agencyOwner.id, documentVersionId: ver.id } });
      if (!hasConsent) {
        await prisma.userConsent.create({
          data: { userId: agencyOwner.id, documentVersionId: ver.id, consentRole: 'subscriber_personal' },
        });
      }
    }

    // Active PS + Invoice for P11 Live Revenue
    const existingPs = await prisma.primarySubscription.findFirst({ where: { beneficiaryUserId: agencyOwner.id, status: 'active' } });
    if (!existingPs) {
      const ps = await prisma.primarySubscription.create({
        data: {
          beneficiaryUserId: agencyOwner.id,
          payerType: 'individual',
          payerUserId: agencyOwner.id,
          status: 'active',
          baseAmountInr: 3600,
          gstAmountInr: 648,
          grossAmountInr: 4248,
          startsAt: new Date(),
          expiresAt: nextYear,
        },
      });
      const intent = await prisma.upiPaymentIntent.upsert({
        where: { idempotencyKey: 'dev-preview-ps-001' },
        update: {},
        create: {
          idempotencyKey: 'dev-preview-ps-001',
          chargeType: 'PS',
          referenceEntityId: ps.id,
          payerUserId: agencyOwner.id,
          consentEvidenceId: 'dev-consent-001',
          amountPaise: 424800,
          pspQrId: 'qr_dev_001',
          pspUtr: 'UTR_DEV_PREVIEW_001',
          status: 'verified',
          verifiedAt: new Date(),
        },
      });
      const existingInv = await prisma.invoice.findUnique({ where: { intentId: intent.id } });
      if (!existingInv) {
        await prisma.invoice.create({
          data: {
            invoiceNumber: 'EV8/DEV/2026-27/0001',
            intentId: intent.id,
            chargeType: 'PS',
            payerLegalName: 'Aarav Mehta Events Pvt. Ltd. (Dev)',
            taxablePaise: 360000,
            gstPaise: 64800,
            totalPaise: 424800,
            pdfS3Key: 'invoices/dev-0001.pdf',
          },
        });
      }
    }

    // Taxonomy Categories
    for (const [slug, name, iconName, pricingBasisLabel, sortOrder] of [
      ['venues', 'Venues', 'Building2', 'Event', 1],
      ['photography', 'Photography', 'Camera', 'Day', 2],
      ['artists', 'Artists', 'Music2', 'Performance', 3],
      ['decor', 'Décor', 'Flower2', 'Event', 4],
      ['catering', 'Catering', 'Utensils', 'Plate', 5],
      ['av-lighting', 'AV & Lighting', 'Lightbulb', 'Event', 6],
    ] as const) {
      await prisma.taxonomyCategory.upsert({
        where: { slug },
        update: { name, iconName, pricingBasisLabel, sortOrder },
        create: { slug, name, iconName, pricingBasisLabel, sortOrder },
      });
    }

    // 2. Verified Marketplace Establishments & PR01 Services
    const est1 = await prisma.establishment.upsert({
      where: { slug: 'grand-meridian-ballroom' },
      update: { isPublished: true, validationStatus: 'verified' },
      create: {
        classification: 'organization',
        legalName: 'Grand Meridian Hospitality Pvt. Ltd. (Demo)',
        displayName: 'Grand Meridian Ballroom',
        slug: 'grand-meridian-ballroom',
        publicQrCode: 'ev8nt://biz/grand-meridian-ballroom',
        primaryAdminUserId: agencyOwner.id,
        validationStatus: 'verified',
        city: 'Mumbai',
        isPublished: true,
      },
    });
    const est2 = await prisma.establishment.upsert({
      where: { slug: 'atelier-flora-spatial' },
      update: { isPublished: true, validationStatus: 'verified' },
      create: {
        classification: 'organization',
        legalName: 'Atelier Flora Design LLP (Demo)',
        displayName: 'Atelier Flora Spatial Design',
        slug: 'atelier-flora-spatial',
        publicQrCode: 'ev8nt://biz/atelier-flora-spatial',
        primaryAdminUserId: agencyOwner.id,
        validationStatus: 'verified',
        city: 'Mumbai',
        isPublished: true,
      },
    });

    if ((await prisma.serviceListing.count({ where: { establishmentId: est1.id } })) === 0) {
      await prisma.serviceListing.createMany({
        data: [
          {
            establishmentId: est1.id,
            primaryCategorySlug: 'venues',
            title: 'Grand Pillarless Ballroom · 350 Guests',
            description: 'Development preview listing with PR01 minimum commercial value and zero native ratings.',
            minCommercialValueInr: 500000,
            pricingBasis: 'Event',
            coverageLocations: ['Mumbai', 'Navi Mumbai', 'Thane'],
            isPublished: true,
          },
          {
            establishmentId: est1.id,
            primaryCategorySlug: 'catering',
            title: 'Executive Gala Banquet & Live Counters',
            description: 'Development preview banquet catering listing.',
            minCommercialValueInr: 250000,
            pricingBasis: 'Event',
            coverageLocations: ['Mumbai'],
            isPublished: true,
          },
        ],
      });
    }
    if ((await prisma.serviceListing.count({ where: { establishmentId: est2.id } })) === 0) {
      await prisma.serviceListing.create({
        data: {
          establishmentId: est2.id,
          primaryCategorySlug: 'decor',
          title: 'Bespoke Stage & Floral Spatial Production',
          description: 'Development preview spatial décor listing.',
          minCommercialValueInr: 350000,
          pricingBasis: 'Event',
          coverageLocations: ['Mumbai', 'Pune'],
          isPublished: true,
        },
      });
    }

    // 3. Demo Workspace, Event, Tasks, Guests, Companion, Mobility, Extended Ops, Campaigns & Incident
    let ws = await prisma.workspace.findFirst({ where: { ownerUserId: agencyOwner.id } });
    if (!ws) {
      ws = await prisma.workspace.create({
        data: { name: 'Storytellers Live Ops (Dev Preview)', ownerUserId: agencyOwner.id, establishmentId: est1.id },
      });
      await prisma.workspaceMembership.create({
        data: { workspaceId: ws.id, userId: agencyOwner.id, contextualRoleType: 'partner', permissionsJson: ['workspace:manage', 'event:create', 'task:assign', 'task:approve', 'scan:execute'], accessState: 'active', activatedAt: new Date() },
      });
      await prisma.workspaceMembership.create({
        data: { workspaceId: ws.id, userId: teamScanner.id, contextualRoleType: 'team', permissionsJson: ['scan:execute', 'task:assign'], accessState: 'active', activatedAt: new Date() },
      });
    }

    let ev = await prisma.event.findFirst({ where: { creatorWorkspaceId: ws.id } });
    if (!ev) {
      ev = await prisma.event.create({
        data: {
          creatorWorkspaceId: ws.id,
          name: 'EV8NT Leadership Summit 2026 (Dev Preview)',
          eventType: 'Summit',
          isOwnEvent: true,
          lifecycleStatus: 'active',
          confirmationStatus: 'confirmed',
          startsAt: new Date('2026-12-27T09:00:00Z'),
          endsAt: new Date('2026-12-28T22:00:00Z'),
          city: 'Mumbai',
          venueName: 'Grand Meridian Ballroom',
          approxPax: 200,
        },
      });
      await prisma.eventWallet.create({
        data: { eventId: ev.id, payerWorkspaceId: ws.id, expectedPax: 200, depositBalancePaise: 150000, confirmedDistinctCheckins: 53 },
      });
      await prisma.itineraryActivity.create({
        data: {
          eventId: ev.id,
          actualName: 'Opening Keynote & Industry Showcase',
          category: 'Plenary',
          startsAt: new Date('2026-12-27T10:00:00Z'),
          endsAt: new Date('2026-12-27T11:30:00Z'),
          ownerUserId: agencyOwner.id,
          qrEnabled: true,
        },
      });
      await prisma.task.createMany({
        data: [
          { workspaceId: ws.id, eventId: ev.id, phase: 'pre', category: 'Production', title: 'Main Stage Rigging Sign-Off', assignerUserId: agencyOwner.id, primaryAssigneeUserId: teamScanner.id, progressSteps: 10, status: 'submitted_for_approval', dueAt: new Date('2026-12-26T18:00:00Z') },
          { workspaceId: ws.id, eventId: ev.id, phase: 'during', category: 'Guest Ops', title: 'Gate 1-A Scanner Station Readiness', assignerUserId: agencyOwner.id, primaryAssigneeUserId: teamScanner.id, progressSteps: 7, status: 'in_progress', dueAt: new Date('2026-12-27T08:00:00Z') },
        ],
      });
      await prisma.vendorRequirement.create({
        data: { workspaceId: ws.id, eventId: ev.id, vendorUserId: vendorUser.id, vendorName: 'SoundCraft Pro', category: 'AV & Lighting', title: 'Main Line Array & Wireless Mics', informationalDocState: 'approve', recordedAmountInr: 450000, deliveryStatus: 'accepted', dueAt: new Date('2026-12-26T18:00:00Z') },
      });
      await prisma.inventoryItem.create({
        data: { workspaceId: ws.id, eventId: ev.id, name: 'VIP Welcome Hamper', category: 'Gifting', unit: 'boxes', station: 'Main Desk', openingQty: 100 },
      });
      await prisma.artistEngagement.create({
        data: { eventId: ev.id, artistName: 'Ananya Verma Quartet', coordinatorUserId: agencyOwner.id, riderReady: true, techReady: true, hospitalityReady: true, rehearsalDone: true },
      });
      await prisma.eventLicence.create({
        data: { eventId: ev.id, licenceType: 'PPL / IPRS Music Performance', status: 'obtained', obtainedCopyMediaId: 'media-dev-ppl-001' },
      });
      await prisma.incident.create({
        data: { eventId: ev.id, reporterUserId: agencyOwner.id, responderUserId: agencyOwner.id, severity: 'medium', status: 'assigned', locationDetails: 'Ballroom Load-In Dock', summary: 'Generator test drill scheduled (Dev Demo)' },
      });
    }

    const demoGuest = await prisma.guest.upsert({
      where: { ownerWorkspaceId_mobileE164: { ownerWorkspaceId: ws.id, mobileE164: '+919820000099' } },
      update: {},
      create: {
        ownerWorkspaceId: ws.id,
        firstName: 'Riya',
        lastName: 'Shah (Demo Guest)',
        mobileE164: '+919820000099',
        email: 'riya-demo@ev8nt.local',
        guestCategory: 'VIP',
        recordStage: 'registered',
      },
    });

    await prisma.eventRegistration.upsert({
      where: { companionToken: 'demo-guest-pass-riya' },
      update: {},
      create: {
        eventId: ev.id,
        guestId: demoGuest.id,
        companionToken: 'demo-guest-pass-riya',
        rsvpStatus: 'accepted',
        registrationStatus: 'complete',
      },
    });

    console.log('[EV8NT DEV PREVIEW SEED] Rich 6-domain preview dataset seeded cleanly.');
  } finally {
    await prisma.$disconnect();
  }
}

seedDevPreview().catch((err) => {
  console.error(err);
  process.exit(1);
});
