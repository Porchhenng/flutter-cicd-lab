import 'dart:developer';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:google_sign_in/google_sign_in.dart';

import 'app_user.dart';
import 'firebase_options.dart';
import 'sign_in_service.dart';

class FirebaseSignInService implements SignInService {
  FirebaseSignInService._();

  /// Connects to Firebase and Google. Call it once, before the app starts.
  static Future<FirebaseSignInService> start() async {
    await Firebase.initializeApp(options: firebaseOptions);
    await GoogleSignIn.instance.initialize();
    return FirebaseSignInService._();
  }

  final _auth = FirebaseAuth.instance;

  @override
  Stream<AppUser?> get userChanges => _auth.authStateChanges().map(appUserFor);

  @override
  Future<SignInOutcome> signIn() async {
    try {
      final account = await GoogleSignIn.instance.authenticate();
      final credential = GoogleAuthProvider.credential(
        idToken: account.authentication.idToken,
      );
      await _auth.signInWithCredential(credential);
      return SignInOutcome.signedIn;
    } on Exception catch (error) {
      final outcome = outcomeFor(error);
      if (outcome == SignInOutcome.failed) {
        log('Sign-in failed', error: error);
      }
      return outcome;
    }
  }

  @override
  Future<void> signOut() async {
    await GoogleSignIn.instance.signOut();
    await _auth.signOut();
  }
}

AppUser? appUserFor(User? user) => user == null
    ? null
    : AppUser(
        name: user.displayName ?? user.email ?? '',
        email: user.email ?? '',
        photoUrl: user.photoURL,
      );

SignInOutcome outcomeFor(Exception error) => switch (error) {
  GoogleSignInException(code: GoogleSignInExceptionCode.canceled) =>
    SignInOutcome.canceled,
  FirebaseAuthException(code: 'network-request-failed') =>
    SignInOutcome.noNetwork,
  _ => SignInOutcome.failed,
};
