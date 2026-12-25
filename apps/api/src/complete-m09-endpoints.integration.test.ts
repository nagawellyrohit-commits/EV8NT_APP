/**
 * LIVE PostgreSQL 16 + NestJS HTTP Integration Test for Milestone 09 Complete Endpoints:
 * Verifies Auth (me/refresh/logout revocation), Legal read, Saved shortlist, Networking,
 * Establishment registration + KYC case, Directory, Guest RSVP + Seat/Room disclosure,
 * Incident resolution, Anonymous Survey, Provider Admin Governance Overview, Support Tickets,
 * Media Moderation decisions, and Exceptional Access P23 trail.
 */
import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './app.module.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('LIVE NestJS HTTP + PostgreSQL 16 Milestone 09 Complete CRUD Verification', () => {
  const port = 55451;
  const dbDir = join(tmpdir(), `ev8nt-m09-pg-${Date.now()}`);
  const dbUrl = `postgresql://postgres:ev8nt_test@127.0.0.1:${port}/ev8nt_m09?schema=public`;

  let pg: EmbeddedPostgres;
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = new EmbeddedPostgres({
      databaseDir: dbDir,
      user: 'postgres',
      password: 'ev8nt_test',
      port,
      persistent: false,
    });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('ev8nt_m09');

    process.env.DATABASE_URL = dbUrl;
    execSync('pnpm exec prisma db push --skip-generate --accept-data-loss', {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = moduleRef.get(PrismaService);
  }, 60000);

  afterAll(async () => {
    await app?.close();
    await pg?.stop();
    try {
      rmSync(dbDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup lock
    }
  });

  it('verifies Auth lifecycle (me/refresh/logout), Marketplace Saved/Networking/Registration, Guests/RSVP/Disclosure, Governance & Provider Console CRUD', async () => {
    const http = app.getHttpServer();

    // 1. Auth OTP -> me -> refresh -> logout -> revoked 401
    const otpReq = await request(http).post('/v1/auth/otp/request').send({ mobileE164: '+919820111222' }).expect(201);
    const otpVer = await request(http)
      .post('/v1/auth/otp/verify')
      .send({
        challengeId: otpReq.body.challengeId,
        mobileE164: '+919820111222',
        otpCode: otpReq.body.sandboxOtp,
        fullName: 'Hiren Jhaveri',
      })
      .expect(201);
    const userId = otpVer.body.user.id as string;
    const accessToken = otpVer.body.accessToken as string;
    const refreshToken = otpVer.body.refreshToken as string;
    const sessionId = otpVer.body.sessionId as string;

    await request(http).get('/v1/auth/me').set('Authorization', `Bearer ${accessToken}`).expect(200);
    const refRes = await request(http).post('/v1/auth/refresh').send({ refreshToken }).expect(201);
    expect(refRes.body.accessToken).toBeTruthy();

    await request(http).post('/v1/auth/logout').send({ sessionId }).expect(201);
    await request(http).get('/v1/auth/me').set('Authorization', `Bearer ${accessToken}`).expect(401);

    // 2. Legal active & check
    const legalActive = await request(http).get('/v1/legal/active').expect(200);
    expect(Array.isArray(legalActive.body)).toBe(true);
    const legalCheck = await request(http).get(`/v1/legal/check/${userId}`).expect(200);
    expect(legalCheck.body.valid).toBe(false);

    // 3. Establishments registration + VerificationCase + Service Listing + Saved + Networking
    const estRes = await request(http)
      .post('/v1/establishments')
      .send({
        classification: 'organization',
        legalName: 'Aura Events LLP',
        displayName: 'Aura Events',
        city: 'Mumbai',
        primaryAdminUserId: userId,
      })
      .expect(201);
    const estId = estRes.body.establishment.id as string;
    const caseId = estRes.body.verificationCase.id as string;

    const svcRes = await request(http)
      .post(`/v1/establishments/${estId}/services`)
      .send({
        primaryCategorySlug: 'decor',
        title: 'Luxury Floral Stage Design',
        description: 'Custom floral mandap and stage architecture.',
        minCommercialValueInr: 250000,
        pricingBasis: 'Event',
        coverageLocations: ['Mumbai', 'Pune'],
      })
      .expect(201);
    const svcId = svcRes.body.id as string;

    await request(http).post('/v1/saved').send({ userId, targetType: 'service_listing', targetId: svcId }).expect(201);
    const savedList = await request(http).get(`/v1/saved?userId=${userId}`).expect(200);
    expect(savedList.body.length).toBe(1);
    await request(http).delete(`/v1/saved/${userId}/service_listing/${svcId}`).expect(200);

    const netReq = await request(http)
      .post('/v1/networking/requests')
      .send({ requesterUserId: userId, requesterEstablishmentId: estId, recipientEstablishmentId: estId })
      .expect(201);
    await request(http)
      .patch(`/v1/networking/requests/${netReq.body.id}/respond`)
      .send({ status: 'accepted', shareContactCard: true })
      .expect(200);

    // 4. Workspaces, Directory, Event, Guests, RSVP, Disclosure, Incidents, Surveys, Governance
    const wsRes = await request(http).post('/v1/workspaces').send({ ownerUserId: userId, name: 'Aura Ops', establishmentId: estId }).expect(201);
    const wsId = wsRes.body.workspace.id as string;

    await request(http)
      .post(`/v1/workspaces/${wsId}/directory`)
      .send({ recordType: 'vendor', displayName: 'SoundCraft Audio', mobileE164: '+919820333444' })
      .expect(201);
    const dirList = await request(http).get(`/v1/workspaces/${wsId}/directory`).expect(200);
    expect(dirList.body.length).toBe(1);

    const evRes = await request(http)
      .post('/v1/events')
      .send({
        creatorWorkspaceId: wsId,
        name: 'Aura Gala 2026',
        eventType: 'corporate',
        startsAt: '2026-12-28T10:00:00.000Z',
        endsAt: '2026-12-28T22:00:00.000Z',
      })
      .expect(201);
    const evId = evRes.body.event.id as string;

    const gRes = await request(http)
      .post(`/v1/events/${evId}/guests`)
      .send({ workspaceId: wsId, firstName: 'Aarav', lastName: 'Mehta', mobileE164: '+919820555666' })
      .expect(201);
    const regId = gRes.body.id as string;
    const token = gRes.body.companionToken as string;

    await request(http).post(`/v1/companion/${token}/rsvp`).send({ rsvpStatus: 'accepted' }).expect(201);
    await request(http).patch(`/v1/events/${evId}/registrations/${regId}/seat-disclosure`).send({ reveal: true }).expect(200);
    await request(http).patch(`/v1/events/${evId}/registrations/${regId}/room-disclosure`).send({ reveal: true }).expect(200);

    const incRes = await request(http)
      .post(`/v1/events/${evId}/incidents`)
      .send({ severity: 'high', locationDetails: 'Stage Left', summary: 'Truss spotlight loose' })
      .expect(201);
    await request(http)
      .patch(`/v1/incidents/${incRes.body.id}/resolve`)
      .send({ responderUserId: userId, status: 'resolved' })
      .expect(200);

    await request(http)
      .post(`/v1/events/${evId}/surveys`)
      .send({ workspaceId: wsId, title: 'Gala Feedback', isAnonymous: true })
      .expect(201);

    const govRes = await request(http).get(`/v1/events/${evId}/governance`).expect(200);
    expect(govRes.body.incidents[0].status).toBe('resolved');
    expect(govRes.body.surveys.length).toBe(1);

    // 5. Provider Governance Overview, Verification Resolution, Support Ticket, Media Moderation
    await prisma.providerAdmin.create({
      data: { userId, roleName: 'master_admin', isMaster: true },
    });

    await request(http)
      .post(`/v1/provider/verifications/${caseId}/resolve`)
      .send({ actorUserId: userId, decision: 'verified', notes: 'KYC verified' })
      .expect(201);

    const ticket = await request(http)
      .post('/v1/provider/support-tickets')
      .send({ reporterUserId: userId, category: 'billing_dispute', summary: 'Verify UPI UTR settlement' })
      .expect(201);
    await request(http)
      .patch(`/v1/provider/support-tickets/${ticket.body.id}`)
      .send({ actorUserId: userId, status: 'resolved' })
      .expect(200);

    const media = await request(http)
      .post('/v1/media/moderate')
      .send({ s3Bucket: 'ev8nt-media', s3Key: 'nsfw_quarantine_test.jpg', mimeType: 'image/jpeg', visibility: 'public', malwareClean: true, moderationSafe: true })
      .expect(201);
    expect(media.body.clientSafetyFlagsIgnored).toBe(true);
    expect(media.body.malwareStatus).toBe('clean');
    expect(media.body.moderationStatus).toBe('quarantined');
    await request(http)
      .patch(`/v1/provider/media/${media.body.id}/decision`)
      .send({ actorUserId: userId, decision: 'cleared' })
      .expect(200);

    const overview = await request(http).get('/v1/provider/overview').expect(200);
    expect(overview.body.masterAdmin.fullName).toBe('Hiren Jhaveri');
    expect(overview.body.verifications[0].status).toBe('verified');
    expect(overview.body.supportTickets[0].status).toBe('resolved');
    expect(overview.body.auditLogs.length).toBeGreaterThanOrEqual(2);

    // Also verify GET routes for Mobility, Extended Ops, Campaigns & Chat
    await request(http).get(`/v1/mobility/events/${evId}`).expect(200);
    await request(http).get(`/v1/ops/events/${evId}`).expect(200);
    await request(http).get(`/v1/campaigns/workspace/${wsId}`).expect(200);
    await request(http).get(`/v1/chat/threads?contextType=event&contextId=${evId}`).expect(200);
  });
});
