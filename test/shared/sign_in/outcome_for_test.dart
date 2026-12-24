import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fluttercicdlab/shared/sign_in/firebase_sign_in_service.dart';
import 'package:fluttercicdlab/shared/sign_in/sign_in_service.dart';
import 'package:google_sign_in/google_sign_in.dart';

void main() {
  test('closing the Google window counts as canceled', () {
    const error = GoogleSignInException(
      code: GoogleSignInExceptionCode.canceled,
    );

    expect(outcomeFor(error), SignInOutcome.canceled);
  });

  test('a Firebase network error counts as no network', () {
    final error = FirebaseAuthException(code: 'network-request-failed');

    expect(outcomeFor(error), SignInOutcome.noNetwork);
  });

  test('any other error counts as failed', () {
    final error = FirebaseAuthException(code: 'user-disabled');

    expect(outcomeFor(error), SignInOutcome.failed);
  });
}
