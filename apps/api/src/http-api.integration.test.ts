/**
 * LIVE NESTJS HTTP + SUPERTEST + POSTGRESQL 16 END-TO-END API INTEGRATION SUITE
 * Boots full NestJS AppModule over HTTP + real PostgreSQL 16.16 instance,
 * exercising all 6 product domains end-to-end via live REST requests.
 */
import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import EmbeddedPostgres from 'embedded-postgres';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AppModule } from './app.module.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('LIVE NestJS HTTP REST API + PostgreSQL 16 Full 6-Domain Verification', () => {
  const pgPort = 55441;
  const dataDir = mkdtempSync(join(tmpdir(), 'ev8nt-http-pg16-'));
  const dbUrl = `postgresql://postgres:ev8nt_http@127.0.0.1:${pgPort}/ev8nt_http_test?schema=public`;

  let pg: EmbeddedPostgres;
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = new EmbeddedPostgres({
      databaseDir: dataDir,
      user: 'postgres',
      password: 'ev8nt_http',
      port: pgPort,
      persistent: false,
    });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('ev8nt_http_test');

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

  it('executes full HTTP journey: Auth OTP -> HTTP 451 Consent Gate -> UPI Settlement -> Personal QR Onboarding + Cycle Rejection -> Tasks + Venue 3D -> Comms Quarantine + Ask EV8NT -> Provider Privacy Gate -> Closure -> Live SQL Reports', async () => {
    const server = app.getHttpServer();

    // 1. Public Health & Marketplace Home (no auth required)
    const health = await request(server).get('/v1/health').expect(200);
    expect(health.body.navigation.marketplaceTabs.at(-1)).toBe('My Workspace');
    expect(health.body.navigation.workspaceTabs.at(-1)).toBe('Marketplace');

    const home = await request(server).get('/v1/marketplace/home?city=Mumbai').expect(200);
    expect(home.body.requiresLogin).toBe(false);
    expect(home.body.nativeRatingsSupported).toBe(false);

    // 2. Auth OTP + Mobile-Keyed Identity + Signed Personal Operational QR
    const otpOwner = await request(server)
      .post('/v1/auth/otp/request')
      .send({ mobileE164: '+919820010001', purpose: 'register' })
      .expect(201);
    const ownerSession = await request(server)
      .post('/v1/auth/otp/verify')
      .send({
        challengeId: otpOwner.body.challengeId,
        mobileE164: '+919820010001',
        otpCode: otpOwner.body.sandboxOtp,
        fullName: 'Aarav Mehta',
      })
      .expect(201);
    const ownerId: string = ownerSession.body.user.id;

    const otpTeam = await request(server)
      .post('/v1/auth/otp/request')
      .send({ mobileE164: '+919820010002', purpose: 'register' })
      .expect(201);
    const teamSession = await request(server)
      .post('/v1/auth/otp/verify')
      .send({
        challengeId: otpTeam.body.challengeId,
        mobileE164: '+919820010002',
        otpCode: otpTeam.body.sandboxOtp,
        fullName: 'Neha Kapoor',
      })
      .expect(201);
    const teamUserId: string = teamSession.body.user.id;
    const teamPersonalQr: string = teamSession.body.personalOperationalQr;

    // 3. Publish Legal Versions & Verify HTTP 451 Consent Gate Before UPI Intent
    const vTerms = await request(server)
      .post('/v1/legal/versions')
      .send({
        docType: 'terms',
        title: 'EV8NT Terms of Service',
        versionCode: '2026.1',
        fullTextMd: 'Full terms',
        synopsisMd: 'Synopsis',
        publishedBy: 'master-admin',
      })
      .expect(201);
    const vAup = await request(server)
      .post('/v1/legal/versions')
      .send({
        docType: 'aup',
        title: 'EV8NT Acceptable Use Policy',
        versionCode: '2026.1',
        fullTextMd: 'Full AUP',
        synopsisMd: 'Synopsis',
        publishedBy: 'master-admin',
      })
      .expect(201);
    const vPrivacy = await request(server)
      .post('/v1/legal/versions')
      .send({
        docType: 'privacy',
        title: 'EV8NT Privacy Notice',
        versionCode: '2026.1',
        fullTextMd: 'Full Privacy',
        synopsisMd: 'Synopsis',
        publishedBy: 'master-admin',
      })
      .expect(201);

    // Without personal acceptance -> MUST return HTTP 451
    await request(server)
      .post('/v1/billing/upi/intent')
      .send({
        idempotencyKey: 'http-ps-001',
        chargeType: 'PS',
        beneficiaryUserId: ownerId,
        payerUserId: ownerId,
      })
      .expect(451);

    // Record personal consent -> UPI intent succeeds for ₹4,248 (424800 paise)
    await request(server)
      .post('/v1/consents/accept')
      .send({
        userId: ownerId,
        documentVersionIds: [vTerms.body.id, vAup.body.id, vPrivacy.body.id],
      })
      .expect(201);

    const intentRes = await request(server)
      .post('/v1/billing/upi/intent')
      .send({
        idempotencyKey: 'http-ps-001',
        chargeType: 'PS',
        beneficiaryUserId: ownerId,
        payerUserId: ownerId,
      })
      .expect(201);
    expect(intentRes.body.intent.amountPaise).toBe(424800);

    // Reconcile UPI Webhook: reject forged signature (401), then settle with valid signature (201)
    const webhookPayload = {
      intentId: intentRes.body.intent.id,
      pspUtr: 'UTR_HTTP_2026_001',
      paidAmountPaise: 424800,
      payerLegalName: 'Aarav Mehta Events Pvt Ltd',
    };
    const rawBody = JSON.stringify(webhookPayload);

    await request(server)
      .post('/v1/billing/upi/webhook')
      .set('x-razorpay-signature', 'forged_sig')
      .send({ ...webhookPayload, rawBody })
      .expect(401);

    const settle = await request(server)
      .post('/v1/billing/upi/webhook')
      .set('x-razorpay-signature', 'sbx_valid_hmac_2026')
      .send({ ...webhookPayload, rawBody })
      .expect(201);
    expect(settle.body.reconciled).toBe(true);
    expect(settle.body.invoice.totalPaise).toBe(424800);

    // 4. Workspace Creation + Universal Personal QR Onboarding + Cycle Rejection
    const wsRes = await request(server)
      .post('/v1/workspaces')
      .send({ ownerUserId: ownerId, name: 'Storytellers Live Ops' })
      .expect(201);
    const workspaceId: string = wsRes.body.workspace.id;
    const ownerMembershipId: string = wsRes.body.ownerMembership.id;

    // Tampered QR -> MUST reject with 403
    await request(server)
      .post(`/v1/workspaces/${workspaceId}/members/onboard-qr`)
      .send({
        actorUserId: ownerId,
        personalQrUri: `${teamPersonalQr}TAMPER`,
        contextualRoleType: 'team',
        permissions: ['task:assign'],
      })
      .expect(403);

    // Valid Personal QR Onboarding reporting to owner
    const teamMemberRes = await request(server)
      .post(`/v1/workspaces/${workspaceId}/members/onboard-qr`)
      .send({
        actorUserId: ownerId,
        personalQrUri: teamPersonalQr,
        contextualRoleType: 'team',
        permissions: ['tasks:create_assign', 'scanning:scan_entry_exit'],
        reportingManagerMembershipId: ownerMembershipId,
      })
      .expect(201);
    const teamMembershipId: string = teamMemberRes.body.id;

    // Cycle check: setting owner to report to teamMember (who reports to owner) -> MUST reject 400
    await request(server)
      .patch(`/v1/workspaces/${workspaceId}/members/${ownerMembershipId}/manager`)
      .send({ managerMembershipId: teamMembershipId })
      .expect(400);

    // 5. Event + Task Evidence + Original-Assigner Approval + Venue 2D/Basic-3D Persistence
    const evRes = await request(server)
      .post('/v1/events')
      .send({
        creatorWorkspaceId: workspaceId,
        name: 'EV8NT Leadership Summit 2026',
        eventType: 'Conference',
        startsAt: '2026-12-26T09:00:00Z',
        endsAt: '2026-12-26T20:00:00Z',
        city: 'Mumbai',
        approxPax: 200,
        depositBalancePaise: 150000,
      })
      .expect(201);
    const eventId: string = evRes.body.event.id;

    const taskRes = await request(server)
      .post('/v1/tasks')
      .send({
        workspaceId,
        eventId,
        phase: 'pre',
        category: 'Production',
        title: 'Main Stage Rigging Sign-Off',
        assignerUserId: ownerId,
        primaryAssigneeUserId: teamUserId,
        dueAt: '2026-12-25T18:00:00Z',
      })
      .expect(201);
    const taskId: string = taskRes.body.id;

    // Progress to 10/10 with timestamped media evidence -> status submitted_for_approval
    const progRes = await request(server)
      .patch(`/v1/tasks/${taskId}/progress`)
      .send({
        actorUserId: teamUserId,
        progressSteps: 10,
        mediaEvidence: {
          mediaAssetId: 'media-stage-rig-01',
          description: 'Truss load check photo',
          realCapturedAt: '2026-12-25T14:00:00Z',
        },
      })
      .expect(200);
    expect(progRes.body.status).toBe('submitted_for_approval');
    expect(progRes.body.mediaItems).toHaveLength(1);

    // Assignee trying to self-approve -> MUST fail with 403 (TSK-03)
    await request(server)
      .post(`/v1/tasks/${taskId}/decision`)
      .send({ actorUserId: teamUserId, decision: 'approve' })
      .expect(403);

    // Original assigner approves -> succeeds
    const approvedTask = await request(server)
      .post(`/v1/tasks/${taskId}/decision`)
      .send({ actorUserId: ownerId, decision: 'approve' })
      .expect(201);
    expect(approvedTask.body.status).toBe('approved');

    // Venue Layout + Basic 3D Top View persistence
    const venueRes = await request(server)
      .post(`/v1/events/${eventId}/venue-layouts`)
      .send({
        spaceName: 'Grand Ballroom',
        setAsOperationalSelected: true,
        layout: {
          layoutId: 'lay-1',
          eventId,
          spaceName: 'Grand Ballroom',
          version: 1,
          unit: 'feet',
          widthFt: 60,
          lengthFt: 80,
          ceilingHeightFt: 18,
          orientation: 'portrait',
          rotationDeg: 0,
          infrastructure: [
            { id: 'st-1', type: 'stage', label: 'Main Stage', xFt: 16, yFt: 4, widthFt: 28, depthFt: 12, heightFt: 3, rotationDeg: 0 },
          ],
          clusters: [],
          published: true,
        },
      })
      .expect(201);
    expect(venueRes.body.saved.version).toBe(1);
    expect(venueRes.body.topView3d.boundsFt.ceilingHeight).toBe(18);
    expect(venueRes.body.topView3d.meshes.length).toBeGreaterThanOrEqual(5);

    // 6. Media Quarantine + Contextual Chat + Independent WhatsApp Channel + Ask EV8NT
    const badMedia = await request(server)
      .post('/v1/media/moderate')
      .send({
        ownerWorkspaceId: workspaceId,
        s3Bucket: 'ev8nt-media-ap-south-1',
        s3Key: 'uploads/explicit_flagged.png',
        mimeType: 'image/png',
        visibility: 'public',
        malwareClean: true,
        moderationSafe: true,
      })
      .expect(201);
    expect(badMedia.body.clientSafetyFlagsIgnored).toBe(true);
    expect(badMedia.body.moderationStatus).toBe('quarantined');
    expect(badMedia.body.visibility).toBe('private'); // Forced private

    // Quarantined media rejected in chat -> 403
    await request(server)
      .post('/v1/chat/messages')
      .send({
        contextType: 'event',
        contextId: eventId,
        workspaceId,
        senderUserId: ownerId,
        bodyText: 'Check this',
        mediaAssetId: badMedia.body.id,
      })
      .expect(403);

    // Clean contextual chat succeeds
    const chatRes = await request(server)
      .post('/v1/chat/messages')
      .send({
        contextType: 'event',
        contextId: eventId,
        workspaceId,
        senderUserId: ownerId,
        bodyText: 'Stage rigging approved, doors open at 08:30.',
      })
      .expect(201);
    expect(chatRes.body.message.bodyText).toContain('Stage rigging approved');

    // Independent WhatsApp Embedded Signup channel (direct third-party billing)
    const waRes = await request(server)
      .post('/v1/channels/connect')
      .send({
        ownerEstablishmentId: 'est-storytellers',
        actorUserId: ownerId,
        channelType: 'whatsapp',
        provider: 'meta_embedded',
        senderIdentifier: '+919820099999',
        encryptedCredentials: 'kms:ciphertext:waba_token',
      })
      .expect(201);
    expect(waRes.body.directThirdPartyBilling).toBe(true);

    // Ask EV8NT read-only grounded query
    const askRes = await request(server)
      .post('/v1/ask-ev8nt/query')
      .send({
        callerUserId: ownerId,
        workspaceId,
        eventId,
        question: 'What is our current event wallet billing status?',
      })
      .expect(201);
    expect(askRes.body.mode).toBe('READ_ONLY_GROUNDED');
    expect(askRes.body.citedReportId).toBe('E19');

    // 7. Provider Admin Audited Exceptional Access + Event Closure Archive + Live SQL Reports
    await prisma.providerAdmin.create({
      data: { userId: ownerId, roleName: 'master_admin', isMaster: true },
    });
    const ticket = await prisma.supportTicket.create({
      data: { reporterUserId: teamUserId, category: 'technical', summary: 'Check sync log' },
    });
    const grantRes = await request(server)
      .post('/v1/provider/exceptional-access')
      .send({
        actorUserId: ownerId,
        supportTicketId: ticket.id,
        reason: 'Customer requested technical investigation of event sync.',
        targetWorkspaceId: workspaceId,
        durationMinutes: 60,
      })
      .expect(201);
    expect(grantRes.body.supportTicketId).toBe(ticket.id);

    const closureRes = await request(server)
      .post(`/v1/events/${eventId}/close`)
      .send({ closedByUserId: ownerId, exceptions: [] })
      .expect(201);
    expect(closureRes.body.archiveVersion).toBe(1);

    // Live SQL Canonical Reports via HTTP GET /v1/reports/:reportId/execute
    const rP11 = await request(server).get('/v1/reports/P11/execute').expect(200);
    expect(rP11.body.metrics.grossInr).toBe(4248);

    const rP23 = await request(server).get('/v1/reports/P23/execute').expect(200);
    expect(rP23.body.metrics.activeUnexpiredGrants).toBe(1);

    const rE03 = await request(server).get(`/v1/reports/E03/execute?eventId=${eventId}`).expect(200);
    expect(rE03.body.metrics.approvedTasks).toBe(1);

    const rE60 = await request(server).get(`/v1/reports/E60/execute?eventId=${eventId}`).expect(200);
    expect(rE60.body.truthState).toBe('actual');
    expect(rE60.body.metrics.archiveVersion).toBe(1);
  }, 60000);
});
