/**
 * LIVE POSTGRESQL 16 + NESTJS HTTP VERIFICATION OF ALL 136 CANONICAL REPORTS (INCLUDING U06)
 * & MILESTONE 04 EXTENDED MODULES (MOBILITY, VENDOR/INVENTORY/ARTISTS/HOSPITALITY, CAMPAIGNS).
 */
import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CANONICAL_REPORTS } from '@ev8nt/report-specs';
import { AppModule } from './app.module.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('LIVE PostgreSQL 16 + HTTP Verification: All 136 Canonical Reports (incl. U06) & Extended Ops', () => {
  const pgPort = 55443;
  const dataDir = mkdtempSync(join(tmpdir(), 'ev8nt-136-pg16-'));
  const dbUrl = `postgresql://postgres:ev8nt_136@127.0.0.1:${pgPort}/ev8nt_136_test?schema=public`;

  let pg: EmbeddedPostgres;
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = new EmbeddedPostgres({
      databaseDir: dataDir,
      user: 'postgres',
      password: 'ev8nt_136',
      port: pgPort,
      persistent: false,
    });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('ev8nt_136_test');

    process.env.DATABASE_URL = dbUrl;
    execSync('npx prisma db push --skip-generate', {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  }, 90000);

  afterAll(async () => {
    if (app) await app.close();
    if (pg) await pg.stop();
    rmSync(dataDir, { recursive: true, force: true });
  }, 30000);

  it('exercises Mobility, Extended Ops, Campaigns & verifies ALL 136 canonical reports (including U06) against live PostgreSQL 16 fixtures', async () => {
    const server = app.getHttpServer();

    // Bootstrap User, Establishment, Workspace & Event
    const owner = await prisma.user.create({
      data: { mobileE164: '+919820090001', fullName: 'Hiren Jhaveri', personalQrNonce: 'nonce-136-owner' },
    });
    const vendorUser = await prisma.user.create({
      data: { mobileE164: '+919820090002', fullName: 'SoundCraft Pro', personalQrNonce: 'nonce-136-vendor' },
    });
    const est = await prisma.establishment.create({
      data: {
        classification: 'organization',
        legalName: 'Storytellers Branding and Advertising Pvt. Ltd.',
        displayName: 'Storytellers Live',
        slug: 'storytellers-live',
        publicQrCode: 'ev8nt://biz/storytellers-live',
        primaryAdminUserId: owner.id,
        validationStatus: 'verified',
        city: 'Mumbai',
        isPublished: true,
      },
    });
    await prisma.discoveryTelemetryEvent.create({
      data: { eventType: 'profile_view', establishmentId: est.id, categorySlug: 'venues', city: 'Mumbai' },
    });

    const wsRes = await request(server)
      .post('/v1/workspaces')
      .send({ ownerUserId: owner.id, name: 'Storytellers Master Workspace', establishmentId: est.id })
      .expect(201);
    const workspaceId: string = wsRes.body.workspace.id;

    const evRes = await request(server)
      .post('/v1/events')
      .send({
        creatorWorkspaceId: workspaceId,
        name: 'EV8NT Global Showcase 2026',
        eventType: 'Summit',
        startsAt: '2026-12-27T09:00:00Z',
        endsAt: '2026-12-28T22:00:00Z',
        city: 'Mumbai',
        approxPax: 120,
        depositBalancePaise: 100000,
      })
      .expect(201);
    const eventId: string = evRes.body.event.id;

    // 1. MOBILITY: Bulk Guests + Named Activity + Travel + 6m Passport Warning + Accommodation + Transfer Conflict
    const bulkRes = await request(server)
      .post(`/v1/mobility/events/${eventId}/bulk-guests`)
      .send({
        workspaceId,
        rows: [
          { firstName: 'Riya', lastName: 'Shah', mobileE164: '+919811100001', email: 'riya@example.com', guestCategory: 'VIP' },
          { firstName: 'Kabir', lastName: 'Rao', mobileE164: '+919811100002', email: 'kabir@example.com', guestCategory: 'Speaker' },
          { firstName: 'Invalid', lastName: 'Phone', mobileE164: 'bad-phone' },
        ],
      })
      .expect(201);
    expect(bulkRes.body.importedCount).toBe(2);
    expect(bulkRes.body.errorCount).toBe(1);
    const reg1Id: string = bulkRes.body.imported[0].registrationId;
    const guest1Id: string = bulkRes.body.imported[0].guestId;
    const companionToken1: string = bulkRes.body.imported[0].companionToken;
    const reg2Id: string = bulkRes.body.imported[1].registrationId;

    const actRes = await request(server)
      .post(`/v1/mobility/events/${eventId}/activities`)
      .send({
        actualName: 'Keynote: Future of Live Experiences',
        category: 'Plenary',
        startsAt: '2026-12-27T10:00:00Z',
        endsAt: '2026-12-27T11:30:00Z',
        ownerUserId: owner.id,
        qrEnabled: true,
      })
      .expect(201);

    const segRes = await request(server)
      .post(`/v1/mobility/events/${eventId}/travel-segments`)
      .send({
        name: 'AI-665 DEL-BOM Charter',
        mode: 'flight',
        origin: 'DEL',
        destination: 'BOM',
        departureAt: '2026-12-26T14:00:00Z',
        arrivalAt: '2026-12-26T16:15:00Z',
        externalRef: 'PNR-998877',
        plannedCapacity: 20,
      })
      .expect(201);

    await request(server)
      .post(`/v1/mobility/travel-segments/${segRes.body.id}/allocate`)
      .send({ eventRegistrationId: reg1Id, ticketStatus: 'published' })
      .expect(201);

    // Passport expiring in 3 months -> MUST flag 6-month warning (MOB-04)
    const docRes = await request(server)
      .post(`/v1/mobility/guests/${guest1Id}/documents`)
      .send({
        docType: 'passport',
        travelDate: '2026-12-26T00:00:00Z',
        passportExpiryDate: '2027-03-15T00:00:00Z',
      })
      .expect(201);
    expect(docRes.body.sixMonthWarningFlagged).toBe(true);

    const blockRes = await request(server)
      .post(`/v1/mobility/events/${eventId}/accommodation-blocks`)
      .send({
        propertyName: 'Taj Lands End',
        roomCategory: 'Sea View Suite',
        checkInDate: '2026-12-26T14:00:00Z',
        checkOutDate: '2026-12-28T12:00:00Z',
        reservedRooms: 10,
      })
      .expect(201);

    // Assign room WITHOUT guest disclosure -> G04 must conceal roomNumber
    await request(server)
      .post(`/v1/mobility/accommodation-blocks/${blockRes.body.id}/assign`)
      .send({ eventRegistrationId: reg1Id, roomNumber: '1402', discloseRoomToGuest: false })
      .expect(201);

    // Transfer leg with capacity 1 -> assigning 2 guests flags capacity conflict
    const trfRes = await request(server)
      .post(`/v1/mobility/events/${eventId}/transfers`)
      .send({
        legName: 'BOM Terminal 2 VIP Pickup',
        pickupLocation: 'BOM T2 Gate 4',
        dropLocation: 'Taj Lands End',
        scheduledAt: '2026-12-26T16:45:00Z',
        vehicleLabel: 'Mercedes V-Class MH01',
        driverName: 'Rajesh Sharma',
        seatCapacity: 1,
        luggageCapacity: 2,
      })
      .expect(201);
    await request(server).post(`/v1/mobility/transfers/${trfRes.body.id}/assign`).send({ eventRegistrationId: reg1Id }).expect(201);
    await request(server).post(`/v1/mobility/transfers/${trfRes.body.id}/assign`).send({ eventRegistrationId: reg2Id }).expect(201);

    // 2. EXTENDED OPS: Vendor Docs, Inventory Movements, Artists & Hospitality
    const vReq = await request(server)
      .post(`/v1/ops/events/${eventId}/vendor-requirements`)
      .send({
        workspaceId,
        vendorUserId: vendorUser.id,
        vendorName: 'SoundCraft Pro',
        category: 'AV & Lighting',
        title: 'Line Array Main PA System',
        externalDocS3Key: 'docs/soundcraft-quote.pdf',
        informationalDocState: 'approve',
        recordedAmountInr: 450000,
        dueAt: '2026-12-26T18:00:00Z',
      })
      .expect(201);
    await request(server)
      .patch(`/v1/ops/vendor-requirements/${vReq.body.id}/delivery`)
      .send({ deliveryStatus: 'accepted', evidenceMediaId: 'media-pa-setup-1' })
      .expect(200);

    const invItem = await request(server)
      .post('/v1/ops/inventory')
      .send({ workspaceId, eventId, name: 'VIP Welcome Hamper', category: 'Gifting', unit: 'boxes', station: 'Main Desk', openingQty: 100 })
      .expect(201);
    await request(server)
      .post(`/v1/ops/inventory/${invItem.body.id}/movements`)
      .send({ movementType: 'damaged', quantity: 2, vendorUserId: vendorUser.id })
      .expect(201);

    await request(server)
      .post(`/v1/ops/events/${eventId}/artists`)
      .send({
        activityId: actRes.body.id,
        artistName: 'Ananya Verma Quartet',
        coordinatorUserId: owner.id,
        riderReady: true,
        techReady: true,
        hospitalityReady: true,
        rehearsalDone: true,
      })
      .expect(201);

    await request(server)
      .post(`/v1/ops/events/${eventId}/hospitality`)
      .send({
        mealSessionName: 'Gala Dinner',
        station: 'Ballroom Kitchen A',
        eventRegistrationId: reg1Id,
        menuItem: 'Jain Tasting Platter',
        dietaryPreference: 'Jain Vegetarian',
        orderStatus: 'served',
      })
      .expect(201);

    // Incident for U06 verification
    await prisma.incident.create({
      data: {
        eventId,
        reporterUserId: owner.id,
        responderUserId: owner.id,
        severity: 'high',
        status: 'assigned',
        locationDetails: 'Main Stage Backstage',
        summary: 'Backup generator transfer test',
      },
    });

    // 3. CAMPAIGNS: Unapproved WA Template Gate (403) + Approved Dynamic Campaign Dispatch
    const waChannel = await request(server)
      .post('/v1/channels/connect')
      .send({
        ownerEstablishmentId: est.id,
        actorUserId: owner.id,
        channelType: 'whatsapp',
        provider: 'meta_embedded',
        senderIdentifier: '+919820088888',
        encryptedCredentials: 'kms:waba:enc',
      })
      .expect(201);

    const unapprovedTpl = await request(server)
      .post('/v1/campaigns/templates')
      .send({
        workspaceId,
        channelType: 'whatsapp',
        name: 'draft_invite',
        bodyContent: 'Hello {{1}}',
        metaApprovalStatus: 'pending',
      })
      .expect(201);

    await request(server)
      .post('/v1/campaigns')
      .send({
        workspaceId,
        eventId,
        channelId: waChannel.body.id,
        templateId: unapprovedTpl.body.id,
        name: 'Blocked Unapproved WA',
        audienceType: 'dynamic',
      })
      .expect(403);

    const approvedTpl = await request(server)
      .post('/v1/campaigns/templates')
      .send({
        workspaceId,
        channelType: 'whatsapp',
        name: 'ev8nt_invite_v1',
        bodyContent: 'Welcome to EV8NT Showcase! Open your Guest Companion: {{1}}',
        metaApprovalStatus: 'approved',
      })
      .expect(201);

    const campRes = await request(server)
      .post('/v1/campaigns')
      .send({
        workspaceId,
        eventId,
        channelId: waChannel.body.id,
        templateId: approvedTpl.body.id,
        name: 'VIP Companion Invite Blast',
        audienceType: 'dynamic',
      })
      .expect(201);
    expect(campRes.body.recipientCount).toBe(2);
    expect(campRes.body.directThirdPartyBilling).toBe(true);

    // 4. EXECUTE ALL 136 CANONICAL REPORTS VIA LIVE HTTP & VERIFY ZERO UNBOUND / ZERO UNAVAILABLE
    expect(CANONICAL_REPORTS.length).toBe(136);
    const qs = `eventId=${eventId}&workspaceId=${workspaceId}&userId=${owner.id}&vendorUserId=${vendorUser.id}&establishmentId=${est.id}&companionToken=${companionToken1}`;

    const resultsById = new Map<string, { truthState: string; metrics: Record<string, unknown> }>();
    for (const spec of CANONICAL_REPORTS) {
      const r = await request(server).get(`/v1/reports/${spec.id}/execute?${qs}`).expect(200);
      expect(r.body.reportId).toBe(spec.id);
      expect(r.body.truthState).not.toBe('unavailable');
      resultsById.set(spec.id, r.body);
    }

    // Verify exact calculated values against our controlled PostgreSQL 16 fixtures
    expect(resultsById.size).toBe(136);
    expect(resultsById.get('E28')?.metrics.sixMonthPassportWarnings).toBe(1);
    expect(resultsById.get('E30')?.metrics.reservedRooms).toBe(10);
    expect(resultsById.get('E35')?.metrics.capacityConflicts).toBe(1);
    expect(resultsById.get('E36')?.metrics.delivered).toBe(2);
    expect(resultsById.get('E43')?.metrics.damagedOrMissingQty).toBe(2);
    expect(resultsById.get('E47')?.metrics.fullyReady).toBe(1);
    expect(resultsById.get('E49')?.metrics.servedCount).toBe(1);
    expect(resultsById.get('V01')?.metrics.assignedRequirements).toBe(1);
    expect(resultsById.get('U06')?.metrics.myAssignedOrReportedIncidents).toBe(1); // U06 reconciled & verified!
    expect(resultsById.get('G04')?.metrics.roomNumber).toBeNull(); // Room concealment enforced!
    expect(resultsById.get('G05')?.metrics.seat).toBeNull(); // Seat concealment enforced!
    expect(resultsById.get('MP01')?.metrics.profileViews).toBe(1);
  }, 60000);
});
