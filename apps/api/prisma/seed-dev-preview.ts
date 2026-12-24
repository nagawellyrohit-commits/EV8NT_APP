/**
 * Safe Local Development Preview Seeder (`DEVELOPMENT PREVIEW DATA` only)
 * Populates a local PostgreSQL 16 database with clearly identified test accounts and
 * end-to-end 6-domain preview records so the product owner can explore live UIs immediately.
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

    const existingPs = await prisma.primarySubscription.findFirst({ where: { beneficiaryUserId: agencyOwner.id, status: 'active' } });
    if (!existingPs) {
      await prisma.primarySubscription.create({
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

    const svcCount = await prisma.serviceListing.count({ where: { establishmentId: est1.id } });
    if (svcCount === 0) {
      await prisma.serviceListing.createMany({
        data: [
          {
            establishmentId: est1.id,
            primaryCategorySlug: 'venues',
            title: 'Grand Pillarless Ballroom · 350 Guests',
            description: 'Development preview listing with PR01 minimum value and zero native ratings.',
            minCommercialValueInr: 500000,
            pricingBasis: 'Event',
            coverageLocations: ['Mumbai', 'Navi Mumbai', 'Thane'],
            isPublished: true,
          },
          {
            establishmentId: est1.id,
            primaryCategorySlug: 'decor',
            title: 'Bespoke Stage & Floral Spatial Production',
            description: 'Development preview décor service listing.',
            minCommercialValueInr: 350000,
            pricingBasis: 'Event',
            coverageLocations: ['Mumbai', 'Pune'],
            isPublished: true,
          },
        ],
      });
    }

    // 3. Demo Workspace, Event, Guest Companion (`demo-guest-pass-riya`) & Sample Named Activity
    let ws = await prisma.workspace.findFirst({ where: { ownerUserId: agencyOwner.id } });
    if (!ws) {
      ws = await prisma.workspace.create({
        data: { name: 'Storytellers Live Ops (Dev Preview)', ownerUserId: agencyOwner.id, establishmentId: est1.id },
      });
      await prisma.workspaceMembership.create({
        data: { workspaceId: ws.id, userId: agencyOwner.id, contextualRoleType: 'partner', permissionsJson: ['workspace:manage', 'event:create', 'scan:execute'], accessState: 'active', activatedAt: new Date() },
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

    console.log('[EV8NT DEV PREVIEW SEED] Seeded successfully:');
    console.log('  - Master Admin:', masterAdmin.mobileE164);
    console.log('  - Active PS Owner:', agencyOwner.mobileE164);
    console.log('  - Team Scanner:', teamScanner.mobileE164);
    console.log('  - Demo Microsite: /businesses/grand-meridian-ballroom');
    console.log('  - Demo Guest Companion: /g/demo-guest-pass-riya');
  } finally {
    await prisma.$disconnect();
  }
}

seedDevPreview().catch((err) => {
  console.error(err);
  process.exit(1);
});
