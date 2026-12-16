import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/data/models/bnz_models.dart';
import 'package:bnz_one/data/models/bnz_permissions.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('BNZ ONE — QR Scanner Mode & Gift Distribution', () {
    test(
      'Validations & Independent Access Control: duplicate guest blocked, duplicate gift ID blocked, invalid/wrong-event QR rejected, Guest Entry remains independent',
      () {
        final store = BnzAppStore();
        final dilip = store.teamMemberById('tm_dilip')!;
        final aarav = store.teamMemberById('tm_aarav')!;
        final ev = store.events.first;
        final rahul = store.guests.firstWhere((g) => g.firstName == 'Rahul');
        final secondGuest =
            store.guests.firstWhere((g) => g.id != rahul.id);

        // Add a second event to verify event-bound QR validation
        store.addEvent(
          EventModel(
            id: 'ev_other',
            name: 'Delhi Gala Night',
            clientId: 'cl_xyz',
            clientName: 'XYZ Industries',
            eventType: 'Gala',
            venueName: 'Grand Ballroom',
            startDateTime: '28/02/2027, 19:00',
            endDateTime: '28/02/2027, 23:00',
            description: 'Evening gala',
            dateLabel: '28 Feb 2027',
            timeRange: '19:00 - 23:00',
            status: 'Live',
          ),
        );

        // 1. Independent permissions: grant Aarav ONLY Guest Entry (NOT Gift Distribution)
        store.setMemberSession(dilip);
        store.saveMemberActionPermissions(
          aarav.id,
          {BnzActionPermission.qrGuestEntry},
        );
        store.setMemberSession(aarav);
        expect(store.canPerform(BnzActionPermission.qrGuestEntry), isTrue);
        expect(store.canPerform(BnzActionPermission.qrGiftDistribution), isFalse);

        final deniedDist = store.distributeGiftToGuest(
          guestId: rahul.id,
          eventId: ev.id,
          rawGiftQr: 'bnzone://gift/${ev.id}/GIFT-2027-001',
        );
        expect(deniedDist.ok, isFalse);

        // 2. Grant Aarav ONLY Gift Distribution (NOT Guest Entry)
        store.setMemberSession(dilip);
        store.saveMemberActionPermissions(
          aarav.id,
          {BnzActionPermission.qrGiftDistribution},
        );
        store.setMemberSession(aarav);
        expect(store.canPerform(BnzActionPermission.qrGuestEntry), isFalse);
        expect(store.canPerform(BnzActionPermission.qrGiftDistribution), isTrue);

        // 3. Guest QR validation against selected event
        final wrongEventGuest = store.resolveGuestFromRegistrationQr(
          rawPayload: 'bnzone://guest/${rahul.id}',
          eventId: 'ev_other',
        );
        expect(wrongEventGuest.guest, isNull);
        expect(wrongEventGuest.error, contains('Delhi Gala Night'));

        // Guest search strictly scoped to selected Client + Event (by ID, Name, Mobile)
        store.addGuest(
          GuestModel(
            id: 'gs_other_client',
            firstName: 'Kabir',
            lastName: 'Sen',
            mobile: '+91 99999 88888',
            email: 'kabir@xyz.in',
            clientName: 'XYZ Industries',
            eventName: 'Delhi Gala Night',
            category: 'VIP',
          ),
        );
        expect(
          store
              .searchEventGuestsForGift(
                query: rahul.id,
                clientName: ev.clientName,
                eventName: ev.name,
              )
              .map((g) => g.id),
          contains(rahul.id),
        );
        expect(
          store
              .searchEventGuestsForGift(
                query: 'Rahul',
                clientName: ev.clientName,
                eventName: ev.name,
              )
              .map((g) => g.id),
          contains(rahul.id),
        );
        expect(
          store
              .searchEventGuestsForGift(
                query: rahul.mobile.replaceAll(RegExp(r'\D'), '').substring(2),
                clientName: ev.clientName,
                eventName: ev.name,
              )
              .map((g) => g.id),
          contains(rahul.id),
        );
        // Guest from another Client/Event is NEVER returned
        expect(
          store.searchEventGuestsForGift(
            query: 'Kabir',
            clientName: ev.clientName,
            eventName: ev.name,
          ),
          isEmpty,
        );

        final validGuest = store.resolveGuestFromRegistrationQr(
          rawPayload: 'bnzone://guest/${rahul.id}',
          eventId: ev.id,
        );
        expect(validGuest.guest?.id, rahul.id);
        expect(rahul.checkedIn, isFalse); // NEVER marks event entry!

        // 4. Invalid gift QR & wrong-event gift QR rejected
        final invalidGift = store.distributeGiftToGuest(
          guestId: rahul.id,
          eventId: ev.id,
          rawGiftQr: 'RANDOM-INVALID-CODE',
        );
        expect(invalidGift.ok, isFalse);

        final wrongEventGift = store.distributeGiftToGuest(
          guestId: rahul.id,
          eventId: ev.id,
          rawGiftQr: 'bnzone://gift/ev_other/GIFT-2027-001',
        );
        expect(wrongEventGift.ok, isFalse);
        expect(wrongEventGift.error, contains('different event'));

        // 5. Valid gift distribution maps Gift ID -> Guest ID + Event ID + Timestamp + Operator
        final okDist = store.distributeGiftToGuest(
          guestId: rahul.id,
          eventId: ev.id,
          rawGiftQr: 'bnzone://gift/${ev.id}/GIFT-2027-001',
        );
        expect(okDist.ok, isTrue);
        expect(okDist.record?.giftId, 'GIFT-2027-001');
        expect(okDist.record?.guestId, rahul.id);
        expect(okDist.record?.eventId, ev.id);
        expect(okDist.record?.distributedByName, 'Aarav Mehta');
        expect(okDist.record?.distributedAtLabel, isNotEmpty);
        // Guest Entry remains completely independent!
        expect(rahul.checkedIn, isFalse);

        // 6. Duplicate gift to same guest blocked (even if non-admin tries override)
        final dupGuest = store.distributeGiftToGuest(
          guestId: rahul.id,
          eventId: ev.id,
          rawGiftQr: 'bnzone://gift/${ev.id}/GIFT-2027-002',
          allowAuthorizedDuplicate: true,
        );
        expect(dupGuest.ok, isFalse);
        expect(dupGuest.error, contains('already distributed'));

        // 7. Same Gift ID cannot be assigned to a second guest
        final dupGiftId = store.distributeGiftToGuest(
          guestId: secondGuest.id,
          eventId: ev.id,
          rawGiftQr: 'bnzone://gift/${ev.id}/GIFT-2027-001',
        );
        expect(dupGiftId.ok, isFalse);
        expect(dupGiftId.error, contains('already been assigned'));

        // 8. Admin explicit override permits authorized replacement with a fresh Gift ID
        store.setMemberSession(dilip);
        final adminOverride = store.distributeGiftToGuest(
          guestId: rahul.id,
          eventId: ev.id,
          rawGiftQr: 'bnzone://gift/${ev.id}/GIFT-2027-009',
          allowAuthorizedDuplicate: true,
        );
        expect(adminOverride.ok, isTrue);
        expect(adminOverride.record?.overrideAuthorized, isTrue);
      },
    );

    testWidgets(
      'UI Flow: Scanner Mode (Guest Entry | Gift Distribution) -> Select Client/Event -> Scan Guest -> Guest Details -> Scan Gift -> Confirm -> Auto-Return to Guest Scanner',
      (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final store = BnzAppStore();
        final rahul = store.guests.firstWhere((g) => g.firstName == 'Rahul');
        expect(rahul.checkedIn, isFalse);

        await tester.pumpWidget(BnzOneApp(store: store));
        await tester.pumpAndSettle();

        final nav = tester.state<NavigatorState>(find.byType(Navigator));

        // 1. Open Scanner Mode Selection -> verify both cards
        nav.pushNamed(AppRoutes.qrScannerMode);
        await tester.pumpAndSettle();

        expect(find.text('Select Scanner Mode'), findsOneWidget);
        expect(find.byKey(const ValueKey('scanner_mode_guest_entry')),
            findsOneWidget);
        expect(find.byKey(const ValueKey('scanner_mode_gift_distribution')),
            findsOneWidget);

        // Verify Journey 01 (Guest Entry) still opens existing Gate Number screen untouched
        await tester
            .tap(find.byKey(const ValueKey('scanner_mode_guest_entry')));
        await tester.pumpAndSettle();
        expect(find.text('Enter Gate Number'), findsOneWidget);

        // Go back and enter Journey 02 (Gift Distribution)
        nav.pop();
        await tester.pumpAndSettle();
        await tester
            .tap(find.byKey(const ValueKey('scanner_mode_gift_distribution')));
        await tester.pumpAndSettle();

        // 2. Select Client & Event once -> Open Guest Scanner
        expect(find.text('Select Client & Event'), findsOneWidget);
        await tester.tap(find.byKey(const ValueKey('gift_start_scanner_btn')));
        await tester.pumpAndSettle();

        expect(find.text('Scan Guest Registration QR'), findsOneWidget);
        expect(find.byKey(const ValueKey('gift_guest_scanner_frame')),
            findsOneWidget);

        // Search for guest NOT in this client/event -> shows No guest found
        await tester.enterText(
          find.byKey(const ValueKey('gift_guest_search_input')),
          'NonExistentGuest999',
        );
        await tester.tap(find.byKey(const ValueKey('gift_guest_search_btn')));
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('gift_no_guest_found')),
            findsOneWidget);

        // 3. Search by Guest Name / ID / Mobile -> maps guest of that client & event -> Guest Details
        await tester.enterText(
          find.byKey(const ValueKey('gift_guest_search_input')),
          rahul.fullName,
        );
        await tester.tap(find.byKey(const ValueKey('gift_guest_search_btn')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(ValueKey('gift_search_result_${rahul.id}')));
        await tester.pumpAndSettle();

        expect(find.text('Guest Details'), findsOneWidget);
        expect(find.text(rahul.fullName), findsOneWidget);
        expect(find.text(rahul.id), findsOneWidget);
        expect(find.text(rahul.category), findsOneWidget);
        expect(find.text('Seat Allocation'), findsOneWidget);
        expect(find.text('Pending'), findsOneWidget);
        expect(find.byKey(const ValueKey('gift_scan_gift_btn')), findsOneWidget);
        expect(rahul.checkedIn, isFalse);

        // 4. Tap Scan Gift -> reject invalid QR, then scan valid physical Gift QR
        await tester.tap(find.byKey(const ValueKey('gift_scan_gift_btn')));
        await tester.pumpAndSettle();
        expect(find.text('Scan Gift QR'), findsOneWidget);

        await tester.enterText(
          find.byKey(const ValueKey('gift_physical_qr_input')),
          'BAD-QR',
        );
        await tester
            .tap(find.byKey(const ValueKey('gift_physical_qr_submit_btn')));
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('gift_scan_error_banner')),
            findsOneWidget);

        await tester.tap(
          find.byKey(const ValueKey('gift_scan_sample_physical_btn')),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 200));

        // 5. Brief Distribution Confirmation shown
        expect(find.byKey(const ValueKey('gift_distribution_confirmed_card')),
            findsOneWidget);
        expect(find.text('Gift Distributed'), findsOneWidget);

        // 6. Auto-returns to Guest Scanner retaining Client, Event & Gift Distribution mode!
        await tester.pump(const Duration(milliseconds: 1700));
        await tester.pumpAndSettle();

        expect(find.text('Scan Guest Registration QR'), findsOneWidget);
        expect(find.textContaining('Gift Distribution Mode'), findsOneWidget);
        expect(rahul.checkedIn, isFalse); // Still independent of Guest Entry!

        // 7. Re-searching Rahul by Guest ID shows Distributed status & blocks duplicate by default
        await tester.enterText(
          find.byKey(const ValueKey('gift_guest_search_input')),
          rahul.id,
        );
        await tester.tap(find.byKey(const ValueKey('gift_guest_search_btn')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(ValueKey('gift_search_result_${rahul.id}')));
        await tester.pumpAndSettle();
        expect(find.text('Distributed'), findsOneWidget);
        expect(find.byKey(const ValueKey('gift_scan_gift_btn')), findsNothing);
      },
    );
  });
}
