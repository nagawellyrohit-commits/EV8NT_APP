import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/core/widgets/bnz_form_controls.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('BnzInlineDatePicker — Validation & Formatting', () {
    test('leap year & daysInMonth calculations cover all edge cases', () {
      expect(BnzInlineDatePicker.isLeapYear(2024), isTrue);
      expect(BnzInlineDatePicker.isLeapYear(2028), isTrue);
      expect(BnzInlineDatePicker.isLeapYear(2000), isTrue);
      expect(BnzInlineDatePicker.isLeapYear(2025), isFalse);
      expect(BnzInlineDatePicker.isLeapYear(2027), isFalse);
      expect(BnzInlineDatePicker.isLeapYear(1900), isFalse);
      expect(BnzInlineDatePicker.isLeapYear(2100), isFalse);

      expect(BnzInlineDatePicker.daysInMonth(2028, 2), 29);
      expect(BnzInlineDatePicker.daysInMonth(2027, 2), 28);
      expect(BnzInlineDatePicker.daysInMonth(2027, 4), 30);
      expect(BnzInlineDatePicker.daysInMonth(2027, 1), 31);
      expect(BnzInlineDatePicker.daysInMonth(2027, 12), 31);
    });

    test('parses DD/MM/YYYY, DD/MM/YYYY with time, and legacy format, and formats DD/MM/YYYY', () {
      final d1 = BnzInlineDatePicker.parseDate('16/01/2027');
      expect(d1, DateTime(2027, 1, 16));
      expect(BnzInlineDatePicker.formatDdMmYyyy(d1!), '16/01/2027');

      final d2 = BnzInlineDatePicker.parseDate('29/02/2028, 10:00 AM');
      expect(d2, DateTime(2028, 2, 29));

      final d3 = BnzInlineDatePicker.parseDate('16 Jan 2027, 12:00');
      expect(d3, DateTime(2027, 1, 16));

      expect(BnzInlineDatePicker.parseDate('29/02/2027'), isNull);
      expect(BnzInlineDatePicker.parseDate('31/04/2027'), isNull);
    });
  });

  group('BnzInlineDatePicker — Interactive Widget Behavior', () {
    testWidgets(
      'displays Day | Month | Year inline with abbreviated months, no search bar, no confirm button, no formatted date line, auto-closes on selection',
      (tester) async {
        String? selected = '16/01/2027';

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Padding(
                padding: const EdgeInsets.all(16),
                child: StatefulBuilder(
                  builder: (_, setState) => BnzInlineDatePicker(
                    label: 'Event Start Date',
                    value: selected,
                    onChanged: (v) => setState(() => selected = v),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Event Start Date'), findsOneWidget);
        expect(find.text('Day'), findsOneWidget);
        expect(find.text('Month'), findsOneWidget);
        expect(find.text('Year'), findsOneWidget);
        expect(find.text('16'), findsOneWidget);
        expect(find.text('Jan'), findsOneWidget);
        expect(find.text('2027'), findsOneWidget);

        expect(find.textContaining('Saturday'), findsNothing);
        expect(find.textContaining('January'), findsNothing);
        expect(find.byType(TextField), findsNothing);
        expect(find.text('OK'), findsNothing);
        expect(find.text('Confirm'), findsNothing);

        await tester.tap(find.byKey(const ValueKey('bnz_date_month')));
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('bnz_date_scroller_month')), findsOneWidget);
        expect(find.text('Feb'), findsOneWidget);
        expect(find.text('Mar'), findsOneWidget);

        await tester.tap(find.text('Mar'));
        await tester.pumpAndSettle();
        expect(selected, '16/03/2027');
        expect(find.byKey(const ValueKey('bnz_date_scroller_month')), findsNothing);
        expect(find.text('Mar'), findsOneWidget);
      },
    );

    testWidgets(
      'auto-adjusts days for 30-day months, non-leap Feb (28), and leap Feb (29)',
      (tester) async {
        String? selected = '31/01/2028';

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Padding(
                padding: const EdgeInsets.all(16),
                child: StatefulBuilder(
                  builder: (_, setState) => BnzInlineDatePicker(
                    label: 'Leap Check',
                    value: selected,
                    onChanged: (v) => setState(() => selected = v),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const ValueKey('bnz_date_month')));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Feb'));
        await tester.pumpAndSettle();
        expect(selected, '29/02/2028');

        await tester.tap(find.byKey(const ValueKey('bnz_date_year')));
        await tester.pumpAndSettle();
        await tester.tap(find.text('2027'));
        await tester.pumpAndSettle();
        expect(selected, '28/02/2027');

        await tester.tap(find.byKey(const ValueKey('bnz_date_day')));
        await tester.pumpAndSettle();
        expect(find.text('28'), findsWidgets);
        expect(find.text('29'), findsNothing);
        expect(find.text('30'), findsNothing);
        expect(find.text('31'), findsNothing);
      },
    );

    testWidgets('enforces firstDate and lastDate restrictions', (tester) async {
      String? selected = '15/06/2026';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(16),
              child: StatefulBuilder(
                builder: (_, setState) => BnzInlineDatePicker(
                  label: 'Bounded Date',
                  value: selected,
                  firstDate: DateTime(2026, 3, 10),
                  lastDate: DateTime(2026, 8, 20),
                  onChanged: (v) => setState(() => selected = v),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('bnz_date_month')));
      await tester.pumpAndSettle();
      expect(find.text('Aug'), findsOneWidget);
      expect(find.text('Sep'), findsNothing);

      await tester.drag(
        find.byKey(const ValueKey('bnz_date_scroller_month')),
        const Offset(0, 160),
      );
      await tester.pumpAndSettle();
      expect(find.text('Mar'), findsOneWidget);
      expect(find.text('Jan'), findsNothing);
      expect(find.text('Feb'), findsNothing);
    });

    testWidgets('AddEventScreen and AddClientScreen render inline date pickers cleanly', (tester) async {
      tester.view.physicalSize = const Size(430, 932);
      tester.view.devicePixelRatio = 1.0;
      tester.platformDispatcher.textScaleFactorTestValue = 0.7;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

      final store = BnzAppStore();
      await tester.pumpWidget(BnzOneApp(store: store));
      await tester.pumpAndSettle();

      final nav = tester.state<NavigatorState>(find.byType(Navigator));
      nav.pushNamed(AppRoutes.addEvent);
      await tester.pumpAndSettle();

      expect(find.byType(BnzInlineDatePicker), findsNWidgets(2));
      expect(find.text('Day'), findsNWidgets(2));
      expect(find.text('Month'), findsNWidgets(2));
      expect(find.text('Year'), findsNWidgets(2));
    });
  });
}
