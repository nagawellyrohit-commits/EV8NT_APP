import 'package:bnz_one/app.dart';
import 'package:bnz_one/core/routes/app_routes.dart';
import 'package:bnz_one/core/widgets/bnz_form_controls.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('BnzInlineTimePicker — Parsing & Formatting', () {
    test('validates 01–12 hours and 00–59 minutes strictly', () {
      expect(BnzInlineTimePicker.parseValidHhMm('01:00'), (1, 0));
      expect(BnzInlineTimePicker.parseValidHhMm('12:59'), (12, 59));
      expect(BnzInlineTimePicker.parseValidHhMm('10:30'), (10, 30));

      expect(BnzInlineTimePicker.parseValidHhMm('00:30'), isNull);
      expect(BnzInlineTimePicker.parseValidHhMm('13:00'), isNull);
      expect(BnzInlineTimePicker.parseValidHhMm('10:60'), isNull);
      expect(BnzInlineTimePicker.parseValidHhMm('99:99'), isNull);
      expect(BnzInlineTimePicker.parseValidHhMm('10:3'), isNull);
    });

    test('parses 12-hour, date+time, and legacy 24-hour time strings', () {
      expect(BnzInlineTimePicker.parseTime('10:00 AM'), (10, 0, 'AM'));
      expect(BnzInlineTimePicker.parseTime('16/01/2027, 06:45 PM'), (6, 45, 'PM'));
      expect(BnzInlineTimePicker.parseTime('16 Jan 2027, 17:30'), (5, 30, 'PM'));
      expect(BnzInlineTimePicker.parseTime('16 Jan 2027, 00:15'), (12, 15, 'AM'));
    });

    test('BnzTimeInputFormatter automatically inserts colon between hours and minutes', () {
      const f = BnzTimeInputFormatter();
      TextEditingValue apply(String s) => f.formatEditUpdate(
            TextEditingValue.empty,
            TextEditingValue(text: s),
          );

      expect(apply('1').text, '1');
      expect(apply('10').text, '10');
      expect(apply('103').text, '10:3');
      expect(apply('1030').text, '10:30');
      expect(apply('094599').text, '09:45');
      expect(apply('ab12cd59').text, '12:59');
    });
  });

  group('BnzInlineTimePicker — Interactive Widget Behavior', () {
    testWidgets(
      'displays wider HH:MM numeric input and narrower AM/PM scroller with no extra labels or icons',
      (tester) async {
        String? selected = '10:00 AM';

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Padding(
                padding: const EdgeInsets.all(16),
                child: StatefulBuilder(
                  builder: (_, setState) => BnzInlineTimePicker(
                    label: 'Event Start Time',
                    value: selected,
                    onChanged: (v) => setState(() => selected = v),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Event Start Time'), findsOneWidget);
        final inputFinder = find.byKey(const ValueKey('bnz_time_input'));
        final periodFinder = find.byKey(const ValueKey('bnz_time_period'));
        expect(inputFinder, findsOneWidget);
        expect(periodFinder, findsOneWidget);

        final tf = tester.widget<TextField>(inputFinder);
        expect(tf.keyboardType, TextInputType.number);
        final inputRect = tester.getRect(inputFinder);
        final periodRect = tester.getRect(periodFinder);
        expect(periodRect.width, lessThan(inputRect.width));
        expect(periodRect.height, 38);

        expect(find.byIcon(Icons.access_time), findsNothing);
        expect(find.byIcon(Icons.keyboard), findsNothing);
        expect(find.text('OK'), findsNothing);
        expect(find.text('Confirm'), findsNothing);

        await tester.enterText(inputFinder, '0945');
        await tester.pumpAndSettle();
        expect(tf.controller?.text, '09:45');
        expect(selected, '09:45 AM');

        await tester.enterText(inputFinder, '1300');
        await tester.pumpAndSettle();
        expect(selected, '09:45 AM');

        await tester.enterText(inputFinder, '1065');
        await tester.pumpAndSettle();
        expect(selected, '09:45 AM');

        await tester.enterText(inputFinder, '1130');
        await tester.pumpAndSettle();
        expect(selected, '11:30 AM');

        await tester.tap(periodFinder);
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('bnz_time_scroller_period')), findsOneWidget);
        expect(find.text('PM'), findsOneWidget);

        await tester.tap(find.text('PM'));
        await tester.pumpAndSettle();
        expect(selected, '11:30 PM');
        expect(find.byKey(const ValueKey('bnz_time_scroller_period')), findsNothing);
      },
    );

    testWidgets('AddEventScreen renders both BnzInlineDatePicker and BnzInlineTimePicker cleanly',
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

      final nav = tester.state<NavigatorState>(find.byType(Navigator));
      nav.pushNamed(AppRoutes.addEvent);
      await tester.pumpAndSettle();

      expect(find.byType(BnzInlineDatePicker), findsNWidgets(2));
      expect(find.byType(BnzInlineTimePicker), findsNWidgets(2));
    });
  });
}
