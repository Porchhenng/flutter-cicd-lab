import 'package:flutter_test/flutter_test.dart';
import 'package:fluttercicdlab/login/login_screen.dart';
import 'package:fluttercicdlab/shared/sign_in/fake_sign_in_service.dart';
import 'package:fluttercicdlab/shared/sign_in/sign_in_service.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('a failed sign-in shows an error and lets the user try again', (
    tester,
  ) async {
    final signInService = FakeSignInService(nextOutcome: SignInOutcome.failed);
    await tester.pumpWidget(
      MaterialApp(home: LoginScreen(signInService: signInService)),
    );

    await tester.tap(find.text('Sign in with Google'));
    await tester.pumpAndSettle();

    expect(find.text('Sign-in did not work. Try again.'), findsOneWidget);
    expect(find.text('Sign in with Google'), findsOneWidget);
  });

  testWidgets('a canceled sign-in shows no error', (tester) async {
    final signInService = FakeSignInService(
      nextOutcome: SignInOutcome.canceled,
    );
    await tester.pumpWidget(
      MaterialApp(home: LoginScreen(signInService: signInService)),
    );

    await tester.tap(find.text('Sign in with Google'));
    await tester.pumpAndSettle();

    expect(find.text('Sign-in did not work. Try again.'), findsNothing);
  });
}
