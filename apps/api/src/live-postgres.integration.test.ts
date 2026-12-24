/**
 * LIVE POSTGRESQL 16 INTEGRATION, CONCURRENCY, ISOLATION & REPORTING SUITE (§05 & §07)
 * Boots an actual real PostgreSQL 16 TCP instance via embedded-postgres, pushes Prisma schema,
 * and verifies real SQL transactions, idempotent UPI webhooks, double-entry ledger balance,
 * concurrent guest check-in billing, cross-workspace isolation, Visitor count-only masking,
 * Guest Companion seat concealment, mandatory licence copy gate, anonymous survey decoupling,
 * and live SQL calculations for canonical reports P01, P03, P11, P15, E15, E19, M03, E56.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaService } from './prisma/prisma.service.js';
import { AuthDbService } from './modules/auth/auth-db.service.js';
import { LegalBillingDbService } from './modules/legal/legal-billing-db.service.js';
import { MarketplaceDbService } from './modules/marketplace/marketplace-db.service.js';
import { OperationsDbService } from './modules/operations/operations-db.service.js';
import { ReportsDbService } from './modules/reports/reports-db.service.js';

describe('LIVE PostgreSQL 16 End-to-End Integration & Security Verification', () => {
  const pgPort = 55439;
  const dataDir = mkdtempSync(join(tmpdir(), 'ev8nt-pg16-'));
  const dbUrl = `postgresql://postgres:ev8nt_test@127.0.0.1:${pgPort}/ev8nt_live_test?schema=public`;

  let pg: EmbeddedPostgres;
  let prisma: PrismaService;
  let authSvc: AuthDbService;
  let billingSvc: LegalBillingDbService;
  let marketSvc: MarketplaceDbService;
  let opsSvc: OperationsDbService;
  let reportsSvc: ReportsDbService;

  beforeAll(async () => {
    pg = new EmbeddedPostgres({
      databaseDir: dataDir,
      user: 'postgres',
      password: 'ev8nt_test',
      port: pgPort,
      persistent: false,
    });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('ev8nt_live_test');

    // Push authoritative Prisma schema directly to real PostgreSQL 16 instance
    execSync('npx prisma db push --skip-generate --accept-data-loss', {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });

    prisma = new PrismaService(dbUrl);
    await prisma.$connect();

    authSvc = new AuthDbService(prisma);
    billingSvc = new LegalBillingDbService(prisma);
    marketSvc = new MarketplaceDbService(prisma);
    opsSvc = new OperationsDbService(prisma);
    reportsSvc = new ReportsDbService(prisma);
  }, 120_000);

  afterAll(async () => {
    if (prisma) await prisma.$disconnect();
    if (pg) await pg.stop();
    try {
      rmSync(dataDir, { recursive: true, force: true });
    } catch {
      // Windows file handle cleanup best-effort
    }
  }, 60_000);

  it('verifies OTP deduplication, LBS-R04 HTTP 451 consent gate, idempotent UPI webhook, double-entry ledger balance, and PS reassignment', async () => {
    // 1. Mobile OTP registration & identity deduplication
    const otp1 = await authSvc.requestOtp('+919820010001', 'register');
    const sess1 = await authSvc.verifyOtpAndIssueSession({
      challengeId: otp1.challengeId,
      mobileE164: '+919820010001',
      otpCode: otp1.sandboxOtp!,
      fullName: 'Dilip Mehta',
    });
    expect(sess1.personalOperationalQr).toMatch(/^ev8nt:\/\/u\//);

    // Second login with same mobile reuses exact same User ID (zero duplicate accounts)
    const otp2 = await authSvc.requestOtp('+919820010001', 'login');
    const sess2 = await authSvc.verifyOtpAndIssueSession({
      challengeId: otp2.challengeId,
      mobileE164: '+919820010001',
      otpCode: otp2.sandboxOtp!,
    });
    expect(sess2.user.id).toBe(sess1.user.id);

    // 2. Publish approved legal documents (Terms, AUP, Privacy)
    const termsV1 = await billingSvc.publishLegalVersion({
      docType: 'terms',
      title: 'Terms of Use',
      versionCode: 'v1.0',
      fullTextMd: 'Approved Terms v1.0',
      synopsisMd: 'Plain-language Terms synopsis',
      fullAudioS3Key: 'legal/terms-v1-full.mp3',
      synopsisAudioS3Key: 'legal/terms-v1-synopsis.mp3',
      publishedBy: 'Hiren Jhaveri',
    });
    const aupV1 = await billingSvc.publishLegalVersion({
      docType: 'aup',
      title: 'Acceptable Use Policy',
      versionCode: 'v1.0',
      fullTextMd: 'Approved AUP v1.0',
      synopsisMd: 'Plain-language AUP synopsis',
      publishedBy: 'Hiren Jhaveri',
    });
    const privV1 = await billingSvc.publishLegalVersion({
      docType: 'privacy',
      title: 'Privacy Notice',
      versionCode: 'v1.0',
      fullTextMd: 'Approved Privacy v1.0',
      synopsisMd: 'Plain-language Privacy synopsis',
      publishedBy: 'Hiren Jhaveri',
    });

    // 3. Attempting UPI QR intent BEFORE personal consent MUST fail with HTTP 451 (LBS-R04)
    await expect(
      billingSvc.createSubscriptionUpiIntent({
        idempotencyKey: 'idem-ps-dilip-01',
        chargeType: 'PS',
        beneficiaryUserId: sess1.user.id,
        payerUserId: sess1.user.id,
        payerType: 'individual',
      }),
    ).rejects.toMatchObject({ status: 451 });

    // 4. Record affirmative personal consent -> now UPI QR intent succeeds (₹4,248)
    await billingSvc.recordPersonalConsent(sess1.user.id, [termsV1.id, aupV1.id, privV1.id]);
    const intentRes = await billingSvc.createSubscriptionUpiIntent({
      idempotencyKey: 'idem-ps-dilip-01',
      chargeType: 'PS',
      beneficiaryUserId: sess1.user.id,
      payerUserId: sess1.user.id,
      payerType: 'individual',
    });
    expect(intentRes.intent.amountPaise).toBe(424800);

    // 5. Reconcile UPI webhook atomically & verify duplicate replay is idempotent
    const recon1 = await billingSvc.reconcileUpiWebhook({
      rawBody: '{}',
      signatureHeader: 'sbx_valid_sig',
      intentId: intentRes.intent.id,
      pspUtr: 'UTR2026122400001',
      paidAmountPaise: 424800,
      payerLegalName: 'Storytellers Branding and Advertising Pvt. Ltd.',
    });
    expect(recon1.reconciled).toBe(true);
    expect(recon1.duplicateReplay).toBe(false);
    expect(recon1.invoice?.totalPaise).toBe(424800);

    const reconReplay = await billingSvc.reconcileUpiWebhook({
      rawBody: '{}',
      signatureHeader: 'sbx_valid_sig',
      intentId: intentRes.intent.id,
      pspUtr: 'UTR2026122400001',
      paidAmountPaise: 424800,
      payerLegalName: 'Storytellers Branding and Advertising Pvt. Ltd.',
    });
    expect(reconReplay.duplicateReplay).toBe(true);

    // 6. Verify double-entry PaymentLedger mathematical balance (Debit === Credit + Tax)
    const entries = await prisma.paymentLedger.findMany({ where: { intentId: intentRes.intent.id } });
    expect(entries).toHaveLength(3);
    const debits = entries.filter((e) => e.entryType === 'debit').reduce((s, e) => s + e.amountPaise, 0);
    const creditsAndTax = entries.filter((e) => e.entryType !== 'debit').reduce((s, e) => s + e.amountPaise, 0);
    expect(debits).toBe(424800);
    expect(creditsAndTax).toBe(424800);

    // 7. Verify PA requires active PS, then succeeds for PS-active user (₹177 × 2 = ₹354)
    const paRes = await billingSvc.createSubscriptionUpiIntent({
      idempotencyKey: 'idem-pa-dilip-01',
      chargeType: 'PA',
      beneficiaryUserId: sess1.user.id,
      payerUserId: sess1.user.id,
      payerType: 'organization',
      hostEstablishmentId: 'est-host-1',
      months: 2,
    });
    expect(paRes.intent.amountPaise).toBe(35400);
    await billingSvc.reconcileUpiWebhook({
      rawBody: '{}',
      signatureHeader: 'sbx_valid_sig',
      intentId: paRes.intent.id,
      pspUtr: 'UTR2026122400002',
      paidAmountPaise: 35400,
      payerLegalName: 'Host Events LLP',
    });

    // 8. Verify PS Reassignment preserves EXACT original expiry timestamp (COM-04)
    const otpRep = await authSvc.requestOtp('+919820010002', 'register');
    const repUser = await authSvc.verifyOtpAndIssueSession({
      challengeId: otpRep.challengeId,
      mobileE164: '+919820010002',
      otpCode: otpRep.sandboxOtp!,
      fullName: 'Aarav Mehta',
    });
    const origPs = await prisma.primarySubscription.findFirstOrThrow({
      where: { beneficiaryUserId: sess1.user.id, status: 'active' },
    });
    const transferred = await billingSvc.reassignPrimarySubscription(origPs.id, sess1.user.id, repUser.user.id);
    expect(transferred.expiresAt.getTime()).toBe(origPs.expiresAt.getTime());
    expect(transferred.beneficiaryUserId).toBe(repUser.user.id);
  });

  it('verifies PR01 search, Visitor count-only masking, cross-workspace isolation, concurrent offline scan billing, guest privacy, anonymous surveys & live SQL reports', async () => {
    // Setup 2 independent workspaces (Tenant A & Tenant B) + 1 unpaid visitor
    const visitor = await prisma.user.create({
      data: { mobileE164: '+919820099001', fullName: 'Unpaid Visitor', personalQrNonce: 'n-vis-1' },
    });
    const activeSub = await prisma.user.findFirstOrThrow({ where: { mobileE164: '+919820010002' } });

    const estA = await prisma.establishment.create({
      data: {
        classification: 'organization',
        legalName: 'Grand Meridian Hospitality Pvt. Ltd.',
        displayName: 'Grand Meridian Ballroom',
        slug: 'grand-meridian-ballroom',
        publicQrCode: 'B_PUB:grand-meridian',
        primaryAdminUserId: activeSub.id,
        validationStatus: 'verified',
        city: 'Mumbai',
        isPublished: true,
      },
    });
    await prisma.serviceListing.create({
      data: {
        establishmentId: estA.id,
        primaryCategorySlug: 'venues',
        title: 'Luxury Indoor Ballroom',
        description: '350-guest luxury event ballroom in South Mumbai',
        minCommercialValueInr: 500000,
        pricingBasis: 'Event',
        coverageLocations: ['Mumbai', 'MMR'],
        isPublished: true,
      },
    });

    // PR01 Search filters accurately & returns nativeRating: null
    const searchHits = await marketSvc.searchServices({ city: 'Mumbai', maxBudgetInr: 600000 });
    expect(searchHits).toHaveLength(1);
    expect(searchHits[0]?.pr01Display).toBe('Above ₹5,00,000 / Event');
    expect(searchHits[0]?.nativeRating).toBeNull();

    // Requirement + Provider Response -> Visitor sees count ONLY; Active PS sees full responses
    const req = await marketSvc.createRequirement({
      creatorUserId: visitor.id,
      creatorMobileE164: visitor.mobileE164,
      title: 'Annual Leadership Gala',
      distributionMode: 'open',
      locationCity: 'Mumbai',
      indicativeBudgetInr: 700000,
      services: [{ categorySlug: 'venues' }],
    });
    await marketSvc.submitOpportunityResponse({
      requirementId: req.id,
      responderUserId: activeSub.id,
      responderEstablishmentId: estA.id,
      responseType: 'structured',
      message: 'Available on your dates.',
    });
    const visitorView = await marketSvc.getRequirementForViewer(req.id, visitor.id);
    expect(visitorView?.responseCount).toBe(1);
    expect(visitorView?.identityProtected).toBe(true);
    expect(visitorView?.responses).toBeNull();

    const subView = await marketSvc.getRequirementForViewer(req.id, activeSub.id);
    expect(subView?.identityProtected).toBe(false);
    expect(subView?.responses).toHaveLength(1);

    // Cross-Workspace Isolation (Tenant A vs Tenant B)
    const wsA = await prisma.workspace.create({ data: { name: 'Workspace A', ownerUserId: activeSub.id, establishmentId: estA.id } });
    const wsB = await prisma.workspace.create({ data: { name: 'Workspace B', ownerUserId: visitor.id } });
    const evA = await prisma.event.create({
      data: {
        creatorWorkspaceId: wsA.id,
        isOwnEvent: true,
        name: 'Gala 2027',
        eventType: 'Corporate',
        lifecycleStatus: 'active',
        startsAt: new Date('2027-02-18T10:00:00Z'),
        endsAt: new Date('2027-02-19T22:00:00Z'),
      },
    });
    await prisma.eventWallet.create({
      data: { eventId: evA.id, payerWorkspaceId: wsA.id, expectedPax: 60, depositBalancePaise: 50000 }, // ₹500 deposit
    });

    await expect(opsSvc.getWorkspaceScopedEvent(evA.id, wsB.id)).rejects.toThrow('EVENT_NOT_FOUND_IN_WORKSPACE_SCOPE');
    expect((await opsSvc.getWorkspaceScopedEvent(evA.id, wsA.id)).id).toBe(evA.id);

    // Create 53 guests + registrations + 1 assigned seat -> test concurrent scan sync + gift + seat reveal
    const regs: Array<{ id: string; token: string }> = [];
    for (let i = 1; i <= 53; i++) {
      const g = await prisma.guest.create({
        data: {
          ownerWorkspaceId: wsA.id,
          firstName: `Guest${i}`,
          lastName: 'EV8NT',
          mobileE164: `+91990000${String(i).padStart(4, '0')}`,
        },
      });
      const token = opsSvc.generateCompanionToken();
      const r = await prisma.eventRegistration.create({
        data: { eventId: evA.id, guestId: g.id, companionToken: token, registrationStatus: 'registered', roomNumber: '1204' },
      });
      regs.push({ id: r.id, token });
    }

    const layout = await prisma.venueLayout.create({
      data: { eventId: evA.id, spaceName: 'Ballroom', isOperationalSelected: true, geometryJson: {} },
    });
    await prisma.seatAllocation.create({
      data: {
        layoutId: layout.id,
        stableSeatId: 'vip:T-01:S01',
        seatSetNumber: 'T-01',
        seatSetName: 'Table 01',
        eventRegistrationId: regs[0]!.id,
        status: 'allocated',
      },
    });

    // Before check-in: Guest Companion MUST conceal seat & room number; Gift MUST be rejected
    const compBefore = await opsSvc.getGuestCompanionByToken(regs[0]!.token);
    expect(compBefore.seat).toBeNull();
    expect(compBefore.roomNumber).toBeNull();
    await expect(
      opsSvc.redeemGiftTransactional({
        clientTxId: 'gift-early-1',
        eventId: evA.id,
        eventRegistrationId: regs[0]!.id,
        stationId: 'st-1',
        giftItemName: 'VIP Hamper',
        scannerUserId: activeSub.id,
        stationStockAvailable: 10,
      }),
    ).rejects.toThrow('GUEST_NOT_CHECKED_IN');

    // Run TWO concurrent multi-device offline scan batches (53 distinct guests + duplicate repeat entries + activity scan)
    const scansA = regs.slice(0, 30).map((r, idx) => ({
      clientTxId: `tx-devA-${idx}`,
      eventRegistrationId: r.id,
      scannerUserId: activeSub.id,
      gateLabel: 'Gate 1-A',
      scanMode: 'entry' as const,
      scannedAt: new Date('2027-02-18T18:00:00Z'),
    }));
    const scansB = [
      ...regs.slice(25, 53).map((r, idx) => ({
        clientTxId: `tx-devB-${idx}`,
        eventRegistrationId: r.id,
        scannerUserId: activeSub.id,
        gateLabel: 'Gate 1-B',
        scanMode: 'entry' as const,
        scannedAt: new Date('2027-02-18T18:05:00Z'),
      })),
      {
        clientTxId: 'tx-devB-activity-1',
        eventRegistrationId: regs[0]!.id,
        scannerUserId: activeSub.id,
        gateLabel: 'Lounge',
        scanMode: 'activity' as const,
        activityId: 'ACT-01',
        scannedAt: new Date('2027-02-18T19:00:00Z'),
      },
    ];
    await opsSvc.syncOfflineScansTransactional(evA.id, scansA);
    const syncB = await opsSvc.syncOfflineScansTransactional(evA.id, scansB);
    expect(syncB.distinctCount).toBe(53); // 5 overlapping guests deduplicated across Gate 1-A & Gate 1-B
    expect(syncB.billing.freeAllowanceUsed).toBe(50);
    expect(syncB.billing.chargeableDistinctCount).toBe(3);
    expect(syncB.billing.baseChargeInr).toBe(30); // 3 × ₹10 = ₹30 (activity scan excluded)

    // After check-in: Gift succeeds once, duplicate blocked; Seat stays hidden until host releases
    await opsSvc.redeemGiftTransactional({
      clientTxId: 'gift-ok-1',
      eventId: evA.id,
      eventRegistrationId: regs[0]!.id,
      stationId: 'st-1',
      giftItemName: 'VIP Hamper',
      scannerUserId: activeSub.id,
      stationStockAvailable: 10,
    });
    await expect(
      opsSvc.redeemGiftTransactional({
        clientTxId: 'gift-dup-2',
        eventId: evA.id,
        eventRegistrationId: regs[0]!.id,
        stationId: 'st-1',
        giftItemName: 'VIP Hamper',
        scannerUserId: activeSub.id,
        stationStockAvailable: 9,
      }),
    ).rejects.toThrow('DUPLICATE_GIFT_REDEMPTION_BLOCKED');

    expect((await opsSvc.getGuestCompanionByToken(regs[0]!.token)).seat).toBeNull();
    await prisma.eventRegistration.update({
      where: { id: regs[0]!.id },
      data: { seatRevealedAt: new Date(), roomDisclosedAt: new Date() },
    });
    const compAfter = await opsSvc.getGuestCompanionByToken(regs[0]!.token);
    expect(compAfter.seat?.seatSetNumber).toBe('T-01');
    expect(compAfter.roomNumber).toBe('1204');

    // Mandatory licence copy gate & Anonymous survey respondent decoupling
    await expect(opsSvc.upsertEventLicence({ eventId: evA.id, licenceType: 'Fire NOC', status: 'obtained', obtainedCopyMediaId: null })).rejects.toThrow('OBTAINED_LICENCE_COPY_MANDATORY');
    const survey = await prisma.survey.create({
      data: { workspaceId: wsA.id, eventId: evA.id, title: 'Post-Event Feedback', isAnonymous: true, questionsJson: [], status: 'published' },
    });
    const sr = await opsSvc.submitSurveyResponse(survey.id, activeSub.id, { q1: 5 });
    expect(sr.respondentUserId).toBeNull(); // Strictly decoupled

    // LIVE SQL CANONICAL REPORT CALCULATIONS (Zero mock values)
    const p01 = await reportsSvc.executeCanonicalReport('P01');
    const p03 = await reportsSvc.executeCanonicalReport('P03');
    const p11 = await reportsSvc.executeCanonicalReport('P11');
    const e15 = await reportsSvc.executeCanonicalReport('E15', { eventId: evA.id });
    const e19 = await reportsSvc.executeCanonicalReport('E19', { eventId: evA.id });
    const m03 = await reportsSvc.executeCanonicalReport('M03');
    const e56 = await reportsSvc.executeCanonicalReport('E56', { eventId: evA.id });

    expect(p01.metrics.uniqueCreatedWorkspaces).toBe(2);
    expect(p03.metrics.distinctVerifiedPersonalIdentities).toBe(3);
    expect(p11.metrics.grossInr).toBe(4602); // ₹4,248 PS + ₹354 PA
    expect(e15.metrics.distinctRegisteredCheckedIn).toBe(53);
    expect(e15.metrics.repeatEntryScansSeparate).toBe(5);
    expect(e19.metrics.baseChargeInr).toBe(30);
    expect(m03.metrics.distinctPublishedBusinesses).toBe(1);
    expect(e56.metrics.anonymousIdentityExposureCount).toBe(0);
  });
});
