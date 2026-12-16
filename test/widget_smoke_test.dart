import 'package:bnz_one/app.dart';
import 'package:bnz_one/data/store/bnz_app_store.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Welcome screen renders verbatim Figma CTAs and navigates to BNZ Login',
      (tester) async {
    final store = BnzAppStore();
    await tester.pumpWidget(BnzOneApp(store: store));
    await tester.pumpAndSettle();

    expect(find.text('Get Started'), findsOneWidget);
    expect(find.text('Everything'), findsOneWidget);
    expect(find.text('Comes'), findsOneWidget);
    expect(find.text('Together'), findsOneWidget);
    expect(find.text('Select a workspace to continue.'), findsOneWidget);
    expect(find.text('Partner Login'), findsOneWidget);
    expect(find.text('Client Login'), findsOneWidget);

    await tester.tap(find.text('Partner Login'));
    await tester.pumpAndSettle();

    expect(find.text('Send Verification OTP'), findsOneWidget);
  });
}
