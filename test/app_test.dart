import 'package:flutter_test/flutter_test.dart';
import 'package:fluttercicdlab/app.dart';
import 'package:fluttercicdlab/shared/sign_in/fake_sign_in_service.dart';

void main() {
  testWidgets('a remembered user goes straight to the dashboard', (
    tester,
  ) async {
    final signInService = FakeSignInService(
      rememberedUser: FakeSignInService.sampleUser,
    );
    await tester.pumpWidget(App(signInService: signInService));
    await tester.pumpAndSettle();

    expect(find.text('Dashboard'), findsOneWidget);
    expect(find.text('Sign in with Google'), findsNothing);
  });

  testWidgets('sign-out returns to the login screen', (tester) async {
    final signInService = FakeSignInService(
      rememberedUser: FakeSignInService.sampleUser,
    );
    await tester.pumpWidget(App(signInService: signInService));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Sign out'));
    await tester.pumpAndSettle();

    expect(find.text('Sign in with Google'), findsOneWidget);
    expect(find.text('Dashboard'), findsNothing);
  });
}
