import 'package:flutter_test/flutter_test.dart';
import 'package:fluttercicdlab/app.dart';
import 'package:fluttercicdlab/shared/sign_in/fake_sign_in_service.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('sign in, see the dashboard, and sign out', (tester) async {
    await tester.pumpWidget(App(signInService: FakeSignInService()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Sign in with Google'));
    await tester.pumpAndSettle();

    expect(find.text('Dashboard'), findsOneWidget);
    expect(find.text(FakeSignInService.sampleUser.name), findsOneWidget);

    await tester.tap(find.text('Sign out'));
    await tester.pumpAndSettle();

    expect(find.text('Sign in with Google'), findsOneWidget);
    expect(find.text('Dashboard'), findsNothing);
  });
}
