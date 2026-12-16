import 'package:bnz_one/data/models/bnz_models.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('BnzAppStore domain workflows', () {
    test('OTP verification distinguishes valid and unregistered numbers', () async {
      final store = BnzAppStore();
      final validReq = await store.api.requestOtp(
        mobileNumber: '9876543210',
        isClientLogin: false,
      );
      expect(validReq.registered, isTrue);

      final invalidReq = await store.api.requestOtp(
        mobileNumber: '9876543211',
        isClientLogin: false,
      );
      expect(invalidReq.registered, isFalse);

      expect(
        await store.api.verifyOtp(mobileNumber: '9876543210', otp: '482913'),
        isTrue,
      );
      expect(
        await store.api.verifyOtp(mobileNumber: '9876543210', otp: '482910'),
        isFalse,
      );
    });

    test('Client registration, guest bulk move/delete, and QR check-in mutate state', () {
      final store = BnzAppStore();
      final initialClients = store.clients.length;
      store.addClient(
        ClientModel(
          id: 'cl_test',
          companyName: 'Test Events Pvt. Ltd.',
          initials: 'TE',
          companyType: 'Pvt. Ltd.',
        ),
      );
      expect(store.clients.length, initialClients + 1);

      store.moveGuestsToCategory({'gs_2'}, 'VIP');
      expect(store.guests.firstWhere((g) => g.id == 'gs_2').category, 'VIP');

      store.markGuestEntered('gs_4', 'Gate 2');
      final rahul = store.guests.firstWhere((g) => g.id == 'gs_4');
      expect(rahul.checkedIn, isTrue);
      expect(rahul.gateNumber, 'Gate 2');
    });

    test('VenuePlanModel computes total area, free area, and planned seats accurately', () {
      final plan = VenuePlanModel(
        id: 'vp_test',
        name: 'Grand Ballroom',
        eventName: 'International Band Music Concert',
        lengthFt: 120,
        widthFt: 80,
        items: [
          VenueItemModel(name: 'Stage', kind: 'element', widthFt: 36, depthFt: 12),
          VenueItemModel(name: 'Centre aisle', kind: 'aisle', widthFt: 6, depthFt: 52),
          VenueItemModel(
            name: 'Round Tables',
            kind: 'seating',
            widthFt: 38,
            depthFt: 22,
            chairsPerTable: 8,
          ),
        ],
      );

      expect(plan.totalSqFt, 9600);
      expect(plan.elementsArea, 432);
      expect(plan.aislesArea, 312);
      expect(plan.seatingArea, 836);
      expect(plan.freeSqFt, 9600 - 432 - 312 - 836);
      expect(plan.plannedSeats, 64);
    });
  });
}
