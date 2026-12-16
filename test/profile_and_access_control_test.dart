import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/data/models/bnz_models.dart';
import 'package:bnz_one/data/models/bnz_permissions.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:bnz_one/features/qr_onboarding/qr_onboarding_models.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('BNZ ONE — Profile & Personal Information Sliding Panels Journey', () {
    testWidgets(
      'Dashboard -> Profile Icon -> Right Panel -> Personal Info Left Panel -> Done -> Close -> My QR -> Logout',
      (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final store = BnzAppStore();
        // Set Married + Anniversary on Dilip to verify conditional field rendering
        final dilip = store.teamMemberById('tm_dilip')!;
        dilip.maritalStatus = 'Married';
        dilip.dateOfBirth = '12/04/1988';
        dilip.dateOfAnniversary = '20/11/2015';

        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();

        // Navigate into BNZ Dashboard as Dilip
        final nav = tester.state<NavigatorState>(find.byType(Navigator));
        nav.pushReplacementNamed(AppRoutes.homeAdmin);
        await tester.pumpAndSettle();

        expect(find.text('Hi, Dilip'), findsOneWidget);

        // 1. Tap Profile Avatar -> opens Right-Side Profile Panel (~50% width)
        await tester.tap(find.byKey(const ValueKey('home_profile_avatar_btn')));
        await tester.pumpAndSettle();

        expect(find.text('Profile'), findsOneWidget);
        expect(find.text('Dilip Mehta'), findsOneWidget);
        expect(find.text('Personal Information'), findsOneWidget);
        expect(find.text('My QR Code'), findsOneWidget);
        expect(find.text('Account Security'), findsOneWidget);
        expect(find.text('Notifications'), findsOneWidget);
        expect(find.text('Preferences'), findsOneWidget);
        expect(find.text('Help & Support'), findsOneWidget);
        expect(find.text('Logout'), findsOneWidget);

        // Toggle Notifications On -> Off and verify store persists
        expect(store.notificationsEnabled, isTrue);
        await tester
            .tap(find.byKey(const ValueKey('profile_notifications_toggle')));
        await tester.pumpAndSettle();
        expect(store.notificationsEnabled, isFalse);

        // Tap Account Security -> honest unavailable toast
        await tester.tap(find.byKey(const ValueKey('profile_menu_security')));
        await tester.pumpAndSettle();
        expect(
          find.text('Account Security is not yet available.'),
          findsOneWidget,
        );

        // 2. Tap Personal Information -> Left-Side Panel slides open while Right Panel remains visible
        await tester
            .tap(find.byKey(const ValueKey('profile_menu_personal_info')));
        await tester.pumpAndSettle();

        expect(find.byKey(const ValueKey('personal_info_done_btn')),
            findsOneWidget);
        expect(find.text('Profile'), findsOneWidget); // right panel retained
        expect(find.text('First Name'), findsOneWidget);
        expect(find.text('Dilip'), findsOneWidget);
        expect(find.text('Last Name'), findsOneWidget);
        expect(find.text('Mehta'), findsOneWidget);
        expect(find.text('Organisation'), findsOneWidget);
        expect(find.text('BNZ Luxury World'), findsOneWidget);
        expect(find.text('Date of Anniversary'), findsOneWidget);
        expect(find.text('20/11/2015'), findsOneWidget);

        // 3. Tap Done -> dismisses ONLY Personal Information panel, returns to Right Profile Panel
        await tester.tap(find.byKey(const ValueKey('personal_info_done_btn')));
        await tester.pumpAndSettle();

        expect(find.byKey(const ValueKey('personal_info_done_btn')),
            findsNothing);
        expect(find.text('Profile'), findsOneWidget);

        // 4. Tap Close X -> returns cleanly to BNZ Dashboard
        await tester.tap(find.byKey(const ValueKey('profile_panel_close_btn')));
        await tester.pumpAndSettle();

        expect(find.text('Profile'), findsNothing);
        expect(find.text('Hi, Dilip'), findsOneWidget);

        // 5. Open Profile Panel -> My QR Code -> opens existing MyQrCodeScreen
        await tester.tap(find.byKey(const ValueKey('home_profile_avatar_btn')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const ValueKey('profile_menu_my_qr')));
        await tester.pumpAndSettle();

        expect(
          find.text('Scan this QR code to join my team on BNZ ONE.'),
          findsOneWidget,
        );

        // Go back to Dashboard, open Profile Panel -> Logout -> Welcome screen
        nav.pop();
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const ValueKey('home_profile_avatar_btn')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const ValueKey('profile_logout_btn')));
        await tester.pumpAndSettle();

        expect(find.text('Get Started'), findsOneWidget);
      },
    );

    testWidgets(
      'Personal Information hides Date of Anniversary when user is not Married',
      (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final store = BnzAppStore();
        final aarav = store.teamMemberById('tm_aarav')!;
        aarav.maritalStatus = 'Single';
        aarav.dateOfAnniversary = '01/01/2020';
        store.setMemberSession(aarav);

        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();
        final nav = tester.state<NavigatorState>(find.byType(Navigator));
        nav.pushReplacementNamed(AppRoutes.homeAdmin);
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const ValueKey('home_profile_avatar_btn')));
        await tester.pumpAndSettle();
        await tester
            .tap(find.byKey(const ValueKey('profile_menu_personal_info')));
        await tester.pumpAndSettle();

        expect(find.text('Aarav'), findsOneWidget);
        expect(find.text('Date of Anniversary'), findsNothing);
      },
    );
  });

  group('BNZ ONE — Individual Access Control (10 Mandatory Scenarios)', () {
    test(
      'Scenarios 1, 2, 3, 5, 6, 7, 8, 9 & 10: Domain & data-layer permission enforcement',
      () {
        final store = BnzAppStore();
        final dilip = store.teamMemberById('tm_dilip')!;
        final aarav = store.teamMemberById('tm_aarav')!;
        final priya = store.teamMemberById('tm_priya')!;

        // Add a second event to verify record-level isolation (Scenario 6)
        store.addEvent(
          EventModel(
            id: 'ev_gala',
            name: 'Mumbai Luxury Gala',
            clientId: 'cl_xyz',
            clientName: 'XYZ Industries',
            eventType: 'Gala',
            venueName: 'Taj Ballroom',
            startDateTime: '22 Feb 2027, 19:00',
            endDateTime: '22 Feb 2027, 23:00',
            description: 'Annual gala event',
            dateLabel: '22 Feb 2027',
            timeRange: '19:00 - 23:00',
            status: 'Live',
          ),
        );

        // Scenario 1: Member with no operational permissions -> View Only
        store.setMemberSession(aarav);
        expect(store.isActiveUserViewOnly, isTrue);
        expect(store.canManageAccessControl, isFalse);
        for (final perm in BnzActionPermission.values) {
          expect(store.canPerform(perm), isFalse);
        }

        // Scenario 9: Ordinary member unable to modify Access Control (own or others)
        final blockedSelf = store.saveMemberActionPermissions(
          aarav.id,
          {BnzActionPermission.addEvent},
        );
        expect(blockedSelf.ok, isFalse);
        expect(aarav.accessPermissions.isViewOnly, isTrue);

        // Switch to Admin (Dilip) to configure Aarav's permissions
        store.setMemberSession(dilip);
        expect(store.canManageAccessControl, isTrue);

        // Scenario 2: Member with ONLY Add Event permission (cannot edit event or add client)
        final res2 = store.saveMemberActionPermissions(
          aarav.id,
          {BnzActionPermission.addEvent},
        );
        expect(res2.ok, isTrue);
        store.setMemberSession(aarav);
        expect(store.canPerform(BnzActionPermission.addEvent), isTrue);
        expect(store.canPerform(BnzActionPermission.editEvent), isFalse);
        expect(store.canPerform(BnzActionPermission.addClient), isFalse);
        expect(store.canManageAccessControl, isFalse);

        // Scenario 3: Member with ONLY Add Guest permission (cannot edit or delete guest)
        store.setMemberSession(dilip);
        store.saveMemberActionPermissions(
          aarav.id,
          {BnzActionPermission.addGuest},
        );
        store.setMemberSession(aarav);
        expect(store.canPerform(BnzActionPermission.addGuest), isTrue);
        expect(store.canPerform(BnzActionPermission.editGuest), isFalse);
        expect(store.canPerform(BnzActionPermission.deleteGuest), isFalse);

        // Scenario 5: Venue modification permission WITHOUT publishing permission
        store.setMemberSession(dilip);
        store.saveMemberActionPermissions(
          aarav.id,
          {BnzActionPermission.modifyVenue},
        );
        store.setMemberSession(aarav);
        final venue = store.venueRecords.first;
        expect(
          store.canPerformOnEvent(
              BnzActionPermission.modifyVenue, venue.eventName),
          isTrue,
        );
        expect(
          store.canPerformOnEvent(
              BnzActionPermission.publishSeating, venue.eventName),
          isFalse,
        );
        final pubErr = store.publishVenueRecord(venue.id);
        expect(pubErr, isNotNull);
        expect(pubErr, contains('permission'));

        // Scenario 6: Permissions restricted strictly to assigned events
        expect(aarav.assignedEvents, contains('International Band Music Concert'));
        expect(aarav.assignedEvents, isNot(contains('Mumbai Luxury Gala')));
        expect(
          store.canPerformOnEvent(
            BnzActionPermission.modifyVenue,
            'International Band Music Concert',
          ),
          isTrue,
        );
        expect(
          store.canPerformOnEvent(
            BnzActionPermission.modifyVenue,
            'Mumbai Luxury Gala',
          ),
          isFalse,
        );
        expect(
          store.scopedEvents.map((e) => e.name),
          contains('International Band Music Concert'),
        );
        expect(
          store.scopedEvents.map((e) => e.name),
          isNot(contains('Mumbai Luxury Gala')),
        );

        // Scenario 7: Permission revocation by Admin
        store.setMemberSession(dilip);
        final revokeRes = store.saveMemberActionPermissions(aarav.id, {});
        expect(revokeRes.ok, isTrue);
        store.setMemberSession(aarav);
        expect(store.isActiveUserViewOnly, isTrue);
        expect(store.canPerform(BnzActionPermission.modifyVenue), isFalse);

        // Scenario 8: QR-registered member receives default View-Only access
        store.setMemberSession(dilip);
        final inv = store.ensurePersonalInvitation(dilip.id)!;
        final qrRes = store.completeQrRegistrationAfterOtp(
          PendingQrRegistration(
            invitation: inv,
            firstName: 'Kiran',
            lastName: 'Rao',
            countryCode: '+91',
            mobileDigits: '9811122233',
            email: 'kiran.rao@bnz.in',
          ),
        );
        expect(qrRes.member, isNotNull);
        expect(qrRes.member!.accessPermissions.isViewOnly, isTrue);
        expect(qrRes.member!.accessPermissions.isAdmin, isFalse);
        expect(store.canManageAccessControl, isFalse);

        // Scenario 10: Client Team excluded from BNZ individual permission mutation
        store.setMemberSession(dilip);
        final clientAttempt = store.saveMemberActionPermissions(
          priya.id,
          {BnzActionPermission.addEvent},
        );
        expect(clientAttempt.ok, isFalse);
        expect(priya.accessPermissions.roleLabel, 'Client Workspace Lead');
      },
    );

    testWidgets(
      'Scenarios 4, 5, 7, 9 & 10 UI: Two tabs (Team/Vendor), 14-card grid, sub-op sheet, dynamic Dashboard & Venue Publish gating',
      (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final store = BnzAppStore();
        final aarav = store.teamMemberById('tm_aarav')!;

        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();

        final nav = tester.state<NavigatorState>(find.byType(Navigator));

        // 1. Open Access Control Hub as Admin (Dilip) -> verify 2 tabs: Team | Vendor
        nav.pushNamed(AppRoutes.accessControlHub);
        await tester.pumpAndSettle();

        expect(find.byKey(const ValueKey('access_hub_tab_team')), findsOneWidget);
        expect(find.byKey(const ValueKey('access_hub_tab_vendor')), findsOneWidget);
        expect(find.text('Tasks'), findsNothing); // Replaced by Team | Vendor
        expect(find.text('All teams'), findsOneWidget);
        expect(find.text('BNZ Team'), findsOneWidget);
        expect(find.text('Client Team'), findsAtLeastNWidgets(1));

        // Filter to BNZ Team -> select Aarav Mehta
        await tester.tap(find.text('BNZ Team'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Aarav Mehta'));
        await tester.pumpAndSettle();

        // Verify member header, Default Access: View Only, and 0/14 counter
        expect(find.text('Aarav Mehta'), findsOneWidget);
        expect(find.text('Default Access'), findsOneWidget);
        expect(find.text('View Only'), findsOneWidget);
        expect(find.text('0/14'), findsOneWidget);

        // Scenario 4 & 5: Grant Add Event + Add Guest + Venue & Seating (ONLY Modify Venue, NOT Publish Seating)
        await tester.tap(find.byKey(const ValueKey('perm_card_addEvent')));
        await tester.pumpAndSettle();
        expect(find.text('1/14'), findsOneWidget);

        final addGuestCard = find.byKey(const ValueKey('perm_card_addGuest'));
        await tester.ensureVisible(addGuestCard);
        await tester.tap(addGuestCard);
        await tester.pumpAndSettle();
        expect(find.text('2/14'), findsOneWidget);

        final venueCard =
            find.byKey(const ValueKey('perm_card_venueAndSeating'));
        await tester.ensureVisible(venueCard);
        await tester.tap(venueCard);
        await tester.pumpAndSettle();

        // Granular sub-operation sheet opens without auto-granting Publish Seating
        expect(find.text('Venue & Seating Permissions'), findsOneWidget);
        await tester.tap(find.byKey(const ValueKey('sub_perm_modifyVenue')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const ValueKey('sub_perm_apply_btn')));
        await tester.pumpAndSettle();
        expect(find.text('3/14'), findsOneWidget);
        expect(find.text('1/5 Permitted'), findsOneWidget);

        // Save Access Permissions
        final saveBtn =
            find.byKey(const ValueKey('access_save_permissions_btn'));
        await tester.ensureVisible(saveBtn);
        await tester.tap(saveBtn);
        await tester.pumpAndSettle();

        // Switch live session to Aarav (no re-registration required)
        store.setMemberSession(aarav);
        nav.pushNamedAndRemoveUntil(AppRoutes.homeAdmin, (_) => false);
        await tester.pumpAndSettle();

        // Dynamic Quick Actions: Add Event & Add Guests visible; Add Client, Access Control & Scan QR hidden!
        expect(find.text('Add Event'), findsOneWidget);
        expect(find.text('Add\nGuests'), findsOneWidget);
        expect(find.text('Add Client'), findsNothing);
        expect(find.text('Access\nControl'), findsNothing);
        expect(find.text('Scan QR'), findsNothing);

        // Scenario 5 UI: Open Allocation Review -> Publish Seating Plan button is HIDDEN!
        nav.pushNamed(
          AppRoutes.venueAllocationReview,
          arguments: store.venueRecords.first.id,
        );
        await tester.pumpAndSettle();
        expect(find.text('Publish Seating Plan'), findsNothing);

        // Scenario 9 UI: Ordinary member trying to navigate directly to Access Control -> blocked!
        nav.pushNamed(AppRoutes.accessControlHub);
        await tester.pumpAndSettle();
        expect(find.text('Access Restricted'), findsOneWidget);

        // Scenario 10 UI: Switch back to Admin, open Client Team member Priya -> no 14-card grid shown
        store.setMemberSession(store.teamMemberById('tm_dilip')!);
        nav.pushNamed(
          AppRoutes.accessMemberDetail,
          arguments: 'tm_priya',
        );
        await tester.pumpAndSettle();
        expect(find.text('Priya Shah'), findsOneWidget);
        expect(find.text('Grant Action Permissions'), findsNothing);
      },
    );
  });
}
