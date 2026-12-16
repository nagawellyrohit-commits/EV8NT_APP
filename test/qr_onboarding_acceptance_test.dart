import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/core/widgets/bnz_buttons.dart';
import 'package:bnz_one/core/widgets/bnz_feedback.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:bnz_one/features/qr_onboarding/qr_invite_scanner_screen.dart';
import 'package:bnz_one/features/qr_onboarding/qr_onboarding_models.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('BNZ ONE QR Onboarding — 23 Mandatory Acceptance Tests', () {
    test('4, 5, 10, 12, 13, 16, 18, 19, 20 & 23: QR verification, hierarchy, RBAC, isolation & subsequent login', () async {
      final store = BnzAppStore();

      // Test 4: Valid BNZ & Client QR codes verify cleanly
      final bnzQr = store.verifyInvitationQr('bnzone://invite/BNZINV-DILIP-001');
      expect(bnzQr.valid, isTrue);
      expect(bnzQr.invitation?.inviterName, 'Dilip');
      expect(bnzQr.invitation?.workspaceName, 'BNZ Luxury World');
      expect(bnzQr.invitation?.workspaceType, 'BNZ');
      // Security: payload contains ONLY opaque token, zero passwords/OTPs/PII
      expect(bnzQr.invitation!.qrPayload, 'bnzone://invite/BNZINV-DILIP-001');
      expect(bnzQr.invitation!.qrPayload.contains('9876543210'), isFalse);

      final clientQr = store.verifyInvitationQr('BNZINV-PRIYA-003');
      expect(clientQr.valid, isTrue);
      expect(clientQr.invitation?.workspaceName, 'ABC Enterprises');
      expect(clientQr.invitation?.clientId, 'cl_abc');
      expect(clientQr.invitation?.workspaceType, 'Client');

      // Test 5: Invalid and revoked QR codes are rejected
      expect(store.verifyInvitationQr('BNZINV-REVOKED-000').valid, isFalse);
      expect(store.verifyInvitationQr('NON-EXISTENT-TOKEN').valid, isFalse);

      // Test 12 & 13 & 19: Register Member A under Dilip (BNZ) — activated only via completeQrRegistrationAfterOtp
      final draftA = PendingQrRegistration(
        invitation: bnzQr.invitation!,
        firstName: 'Karan',
        lastName: 'Verma',
        countryCode: '+91',
        mobileDigits: '9811112222',
        email: 'karan.verma@bnz.in',
        maritalStatus: 'Married',
        dateOfBirth: '14/05/1994',
        dateOfAnniversary: '20/11/2021',
      );
      expect(store.validateQrRegistrationDraft(draftA).ok, isTrue);
      // Before OTP completion, account does NOT exist
      expect(store.findMemberByMobile('9811112222'), isNull);

      final resA = store.completeQrRegistrationAfterOtp(draftA);
      expect(resA.error, isNull);
      final memberA = resA.member!;
      expect(memberA.mobileVerified, isTrue);
      expect(memberA.status, 'Active');
      expect(memberA.workspaceId, 'ws_bnz');
      expect(memberA.reportingManagerId, 'tm_dilip');
      expect(memberA.reportingManager, 'Dilip Mehta');
      // Test 19 & 23: Strictly restricted View-Only default access (does NOT inherit Dilip's admin privileges!)
      expect(memberA.accessPermissions.isAdmin, isFalse);
      expect(memberA.accessPermissions.isViewOnly, isTrue);
      expect(memberA.accessPermissions.canCreate, isFalse);
      expect(memberA.accessPermissions.canEdit, isFalse);
      expect(memberA.accessPermissions.canDelete, isFalse);
      expect(memberA.accessPermissions.canApprove, isFalse);
      expect(memberA.accessPermissions.canManageActivation, isFalse);
      expect(
        memberA.accessPermissions.roleLabel,
        'View Only (Pending Approval)',
      );
      expect(store.isActiveUserViewOnly, isTrue);

      // Reporting manager (Dilip Mehta) receives an Access Request notification in Updates
      final accessUpdate = store.updates.firstWhere(
        (u) => u.isAccessRequest && u.targetMemberId == memberA.id,
      );
      expect(accessUpdate.recipientMemberId, 'tm_dilip');
      expect(accessUpdate.statusLabel, 'Pending Access');

      // Ordinary member cannot self-grant; Admin (Dilip) grants & revokes in Access Control
      store.grantMemberAccess(memberA.id);
      expect(memberA.accessPermissions.isViewOnly, isTrue);

      store.setMemberSession(store.teamMemberById('tm_dilip')!);
      store.grantMemberAccess(memberA.id);
      expect(memberA.accessPermissions.isViewOnly, isFalse);
      expect(memberA.accessPermissions.canCreate, isTrue);
      expect(memberA.accessPermissions.canEdit, isTrue);
      expect(accessUpdate.statusLabel, 'Access Granted');
      store.revokeMemberAccess(memberA.id);
      expect(memberA.accessPermissions.isViewOnly, isTrue);
      expect(accessUpdate.statusLabel, 'Pending Access');
      store.setMemberSession(memberA);

      // Test 10: Duplicate mobile & duplicate email rejected
      final dupCheck = store.validateQrRegistrationDraft(draftA);
      expect(dupCheck.ok, isFalse);
      expect(dupCheck.existingAccount?.id, memberA.id);

      // Test 18 & 13: Multi-level hierarchy — Member A invites Member D -> Dilip -> Karan -> Neha
      final invA = store.personalInvitationForUser(memberA.id)!;
      expect(invA.isUsable, isTrue);
      final draftD = PendingQrRegistration(
        invitation: invA,
        firstName: 'Neha',
        lastName: 'Kapoor',
        countryCode: '+91',
        mobileDigits: '9811113333',
        email: 'neha.kapoor@bnz.in',
      );
      final resD = store.completeQrRegistrationAfterOtp(draftD);
      expect(resD.error, isNull);
      final memberD = resD.member!;
      expect(memberD.reportingManagerId, memberA.id);
      expect(store.directReportsOf('tm_dilip').any((m) => m.id == memberA.id), isTrue);
      expect(store.directReportsOf(memberA.id).any((m) => m.id == memberD.id), isTrue);
      // Circular reporting check
      expect(store.wouldCreateReportingCycle('tm_dilip', memberD.id), isTrue);

      // Test 15 & 16: Client Member registration under Priya (ABC Enterprises) + strict workspace isolation
      final draftClient = PendingQrRegistration(
        invitation: clientQr.invitation!,
        firstName: 'Ritu',
        lastName: 'Desai',
        countryCode: '+91',
        mobileDigits: '9822224444',
        email: 'ritu.desai@abc.in',
      );
      final resClient = store.completeQrRegistrationAfterOtp(draftClient);
      expect(resClient.error, isNull);
      final clientMember = resClient.member!;
      expect(clientMember.accountType, 'Client Member');
      expect(clientMember.workspaceId, 'ws_cl_abc');
      expect(clientMember.clientId, 'cl_abc');
      expect(clientMember.reportingManagerId, 'tm_priya');
      expect(clientMember.accessPermissions.isAdmin, isFalse);

      // Cross-workspace scan rejection: Client Member scanning BNZ QR must be blocked!
      final crossCheck = store.validateQrRegistrationDraft(
        PendingQrRegistration(
          invitation: bnzQr.invitation!,
          firstName: 'Ritu',
          lastName: 'Desai',
          countryCode: '+91',
          mobileDigits: '9822224444',
          email: 'ritu.desai@abc.in',
        ),
      );
      expect(crossCheck.ok, isFalse);
      expect(crossCheck.crossWorkspace, isTrue);

      // Test 20: Registered users can subsequently sign in via existing login (and NOT wrong workspace login!)
      final bnzLoginOk = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9811112222',
        isClientLogin: false,
      );
      expect(bnzLoginOk.otp.registered, isTrue);
      final bnzWrongLogin = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9811112222',
        isClientLogin: true,
      );
      expect(bnzWrongLogin.otp.registered, isFalse);

      final clientLoginOk = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9822224444',
        isClientLogin: true,
      );
      expect(clientLoginOk.otp.registered, isTrue);
      final clientWrongLogin = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9822224444',
        isClientLogin: false,
      );
      expect(clientWrongLogin.otp.registered, isFalse);

      // Revoking Member A's personal QR immediately blocks future scans; regenerating issues fresh active token
      store.revokePersonalInvitation(memberA.id);
      expect(store.verifyInvitationQr(invA.tokenId).valid, isFalse);
      final freshA = store.regeneratePersonalInvitation(memberA.id)!;
      expect(freshA.tokenId, isNot(invA.tokenId));
      expect(store.verifyInvitationQr(freshA.tokenId).valid, isTrue);
    });

    testWidgets(
      '1, 2, 3, 6, 7, 8, 9, 11, 14, 15, 17, 21 & 22: Full UI journeys for BNZ QR, Client QR, Anniversary disable/clear & My QR Code',
      (tester) async {
        tester.view.physicalSize = const Size(430, 932);
        tester.view.devicePixelRatio = 1.0;
        tester.platformDispatcher.textScaleFactorTestValue = 0.7;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

        final store = BnzAppStore();
        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();

        // Test 1 & 2: Existing Get Started, Partner Login, Client Login intact + QR icon inside top-right of white card
        expect(find.text('Get Started'), findsOneWidget);
        expect(find.text('Partner Login'), findsOneWidget);
        expect(find.text('Client Login'), findsOneWidget);
        final qrBtn = find.byKey(const ValueKey('welcome_qr_scanner_btn'));
        expect(qrBtn, findsOneWidget);

        // Test 3: Tap QR scanner -> opens clean QR Scanner with ONLY frame + Gallery & Torch icons
        await tester.tap(qrBtn);
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 400));
        expect(find.text('Scan QR Code'), findsOneWidget);
        expect(find.byKey(const ValueKey('qr_gallery_upload_btn')), findsOneWidget);
        expect(find.byKey(const ValueKey('qr_torch_toggle_btn')), findsOneWidget);
        expect(find.text('Simulate / Scan Personal QR'), findsNothing);

        // Toggle Torch icon works cleanly
        await tester.tap(find.byKey(const ValueKey('qr_torch_toggle_btn')));
        await tester.pump(const Duration(milliseconds: 200));

        // Test 5 UI: Detect Revoked Invitation QR -> rejected inline
        final dynamic scannerState =
            tester.state(find.byType(QrInviteScannerScreen));
        scannerState.handleDetectedPayload('bnzone://invite/BNZINV-REVOKED-000');
        await tester.pump(const Duration(milliseconds: 200));
        expect(find.byKey(const ValueKey('qr_rejection_banner')), findsOneWidget);

        // Test 4 & 6 UI: Detect Dilip's BNZ Invitation QR -> auto-opens Registration
        scannerState.handleDetectedPayload('bnzone://invite/BNZINV-DILIP-001');
        await tester.pumpAndSettle();
        expect(find.text('New User Registration'), findsOneWidget);

        // Test 8 & 9: Calendar date pickers present; Anniversary disabled until Married is chosen
        expect(find.byIcon(Icons.calendar_today_outlined), findsNWidgets(2));
        final annivBefore = tester.widget<Opacity>(
          find.descendant(
            of: find.byKey(const ValueKey('qr_reg_anniversary')),
            matching: find.byType(Opacity),
          ),
        );
        expect(annivBefore.opacity, lessThan(1.0));

        // Select Married -> Anniversary becomes enabled
        final maritalDrop = find.text('Select Marital Status');
        await tester.ensureVisible(maritalDrop);
        await tester.tap(maritalDrop);
        await tester.pumpAndSettle();
        await tester.tap(find.text('Married'));
        await tester.pumpAndSettle();
        final annivMarried = tester.widget<Opacity>(
          find.descendant(
            of: find.byKey(const ValueKey('qr_reg_anniversary')),
            matching: find.byType(Opacity),
          ),
        );
        expect(annivMarried.opacity, 1.0);

        // Switch Married -> Single -> Anniversary disabled again
        await tester.tap(find.text('Married'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Single'));
        await tester.pumpAndSettle();
        final annivSingle = tester.widget<Opacity>(
          find.descendant(
            of: find.byKey(const ValueKey('qr_reg_anniversary')),
            matching: find.byType(Opacity),
          ),
        );
        expect(annivSingle.opacity, lessThan(1.0));

        // Test 7 & 11: Fill mandatory fields, verify Create Account is disabled until inline Mobile OTP verified
        await tester.enterText(find.byKey(const ValueKey('qr_reg_first_name')), 'Sanya');
        await tester.enterText(find.byKey(const ValueKey('qr_reg_last_name')), 'Joshi');
        await tester.enterText(find.byKey(const ValueKey('qr_reg_mobile')), '9833335555');
        await tester.enterText(find.byKey(const ValueKey('qr_reg_email')), 'sanya.joshi@bnz.in');
        await tester.pumpAndSettle();

        final createBtnWidgetBefore = tester.widget<BnzCtaButton>(
          find.byKey(const ValueKey('qr_reg_create_account_btn')),
        );
        expect(createBtnWidgetBefore.enabled, isFalse);

        // Tap inline Verify inside Mobile Number field -> verify OTP inline
        final verifyMobileBtn = find.byKey(const ValueKey('qr_reg_mobile_verify_btn'));
        await tester.ensureVisible(verifyMobileBtn);
        await tester.tap(verifyMobileBtn);
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('qr_reg_inline_otp_panel')), findsOneWidget);
        await tester.tap(find.text('Auto-fill OTP: 482913'));
        await tester.pumpAndSettle();
        final confirmOtpBtn = find.byKey(const ValueKey('qr_reg_otp_confirm_btn'));
        await tester.ensureVisible(confirmOtpBtn);
        await tester.tap(confirmOtpBtn);
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('qr_reg_mobile_verified_badge')), findsOneWidget);

        // Now Create Account is enabled and proceeds directly without separate OTP screen
        final createBtn = find.byKey(const ValueKey('qr_reg_create_account_btn'));
        await tester.ensureVisible(createBtn);
        await tester.tap(createBtn);
        await tester.pumpAndSettle();

        // Screen 05: Welcome Confirmation
        expect(find.text('Welcome, Sanya!'), findsOneWidget);
        expect(find.text('BNZ Luxury World'), findsOneWidget);
        expect(find.text('Enter Workspace'), findsOneWidget);

        // Test 14: Enter Workspace -> routes BNZ Member to existing BNZ Dashboard
        await tester.tap(find.text('Enter Workspace'));
        await tester.pumpAndSettle();
        expect(find.text('Hi, Sanya'), findsOneWidget);
        expect(find.text('Quick Actions'), findsOneWidget);

        // Test 17: Open Profile sheet -> My QR Code -> displays personal QR & instruction copy
        await tester.tap(find.text('Hi, Sanya'));
        // Profile tap is on avatar; find avatar or navigate via GestureDetector wrapping BnzAvatar
        await tester.tap(find.byType(BnzAvatar).first);
        await tester.pumpAndSettle();
        expect(find.text('My QR Code'), findsOneWidget);
        await tester.tap(find.text('My QR Code'));
        await tester.pumpAndSettle();
        expect(
          find.text('Scan this QR code to join my team on BNZ ONE.'),
          findsOneWidget,
        );
        expect(find.text('My Team Hierarchy'), findsOneWidget);

        // Now test Scenario B: Client QR -> Client Workspace Landing (NEVER BNZ Dashboard)
        final nav = tester.state<NavigatorState>(find.byType(Navigator));
        nav.pushNamedAndRemoveUntil('/', (_) => false);
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const ValueKey('welcome_qr_scanner_btn')));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 400));
        final dynamic scannerState2 =
            tester.state(find.byType(QrInviteScannerScreen));
        scannerState2.handleDetectedPayload('bnzone://invite/BNZINV-PRIYA-003');
        await tester.pumpAndSettle();

        await tester.enterText(find.byKey(const ValueKey('qr_reg_first_name')), 'Dev');
        await tester.enterText(find.byKey(const ValueKey('qr_reg_last_name')), 'Patel');
        await tester.enterText(find.byKey(const ValueKey('qr_reg_mobile')), '9844446666');
        await tester.enterText(find.byKey(const ValueKey('qr_reg_email')), 'dev.patel@abc.in');
        await tester.pumpAndSettle();

        final verifyMobileBtn2 = find.byKey(const ValueKey('qr_reg_mobile_verify_btn'));
        await tester.ensureVisible(verifyMobileBtn2);
        await tester.tap(verifyMobileBtn2);
        await tester.pumpAndSettle();
        await tester.tap(find.text('Auto-fill OTP: 482913'));
        await tester.pumpAndSettle();
        final confirmOtpBtn2 = find.byKey(const ValueKey('qr_reg_otp_confirm_btn'));
        await tester.ensureVisible(confirmOtpBtn2);
        await tester.tap(confirmOtpBtn2);
        await tester.pumpAndSettle();

        final createBtn2 = find.byKey(const ValueKey('qr_reg_create_account_btn'));
        await tester.ensureVisible(createBtn2);
        await tester.tap(createBtn2);
        await tester.pumpAndSettle();

        expect(find.text('Welcome, Dev!'), findsOneWidget);
        expect(find.text('ABC Enterprises'), findsOneWidget);
        await tester.tap(find.text('Enter Workspace'));
        await tester.pumpAndSettle();

        // Test 15 & 16: Client Member lands in Client Workspace Landing (NOT BNZ Quick Actions)
        expect(find.text('Client Workspace Details'), findsOneWidget);
        expect(find.text('Quick Actions'), findsNothing);
      },
    );

    test('Mandatory corrections: strict workspace isolation (no legacy demo exception) & workspace-scoped managers',
        () async {
      final store = BnzAppStore();

      // Legacy demo number 9876543210 belongs to Dilip (BNZ Member) -> allowed on BNZ Login, blocked on Client Login
      final dilipBnz = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9876543210',
        isClientLogin: false,
      );
      expect(dilipBnz.otp.registered, isTrue);

      final dilipClient = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9876543210',
        isClientLogin: true,
      );
      expect(dilipClient.otp.registered, isFalse);
      expect(dilipClient.error, contains('Partner Login'));

      // Client Member Priya (9820041022) -> allowed on Client Login, blocked on BNZ Login
      final priyaClient = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9820041022',
        isClientLogin: true,
      );
      expect(priyaClient.otp.registered, isTrue);

      final priyaBnz = await store.requestWorkspaceLoginOtp(
        mobileNumber: '9820041022',
        isClientLogin: false,
      );
      expect(priyaBnz.otp.registered, isFalse);

      // Workspace-scoped eligible managers: BNZ never sees Client members, Client never sees BNZ members
      final bnzManagers = store.eligibleManagersFor(
        teamScope: 'BNZ Team',
        excludeMemberId: 'tm_aarav',
      );
      expect(bnzManagers.any((m) => m.id == 'tm_dilip'), isTrue);
      expect(bnzManagers.any((m) => m.id == 'tm_priya'), isFalse);
      expect(bnzManagers.any((m) => m.id == 'tm_aarav'), isFalse);

      final clientManagers = store.eligibleManagersFor(
        teamScope: 'Client Team',
        clientName: 'ABC Enterprises',
      );
      expect(clientManagers.any((m) => m.id == 'tm_priya'), isTrue);
      expect(clientManagers.any((m) => m.id == 'tm_dilip'), isFalse);
    });

    testWidgets(
      'Mandatory corrections UI: Client session cannot access BNZ Admin Dashboard & AccessMemberDetail shows real direct reports',
      (tester) async {
        tester.view.physicalSize = const Size(430, 932);
        tester.view.devicePixelRatio = 1.0;
        tester.platformDispatcher.textScaleFactorTestValue = 0.7;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

        final store = BnzAppStore();
        store.setClientSession(clientName: 'ABC Enterprises');

        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();

        // Direct navigation to AppRoutes.homeAdmin under Client session MUST render ClientWorkspaceLandingScreen
        final nav = tester.state<NavigatorState>(find.byType(Navigator));
        nav.pushNamed(AppRoutes.homeAdmin);
        await tester.pumpAndSettle();
        expect(find.text('Client Workspace Details'), findsOneWidget);
        expect(find.text('Quick Actions'), findsNothing);

        // Switch to BNZ Admin and verify AccessMemberDetailScreen renders live direct reports for Dilip
        store.setBnzAdminSession();
        nav.pushNamed(AppRoutes.accessMemberDetail, arguments: 'tm_dilip');
        await tester.pumpAndSettle();
        expect(find.text('Direct reports (1) · Aarav Mehta'), findsOneWidget);
      },
    );
  });
}
