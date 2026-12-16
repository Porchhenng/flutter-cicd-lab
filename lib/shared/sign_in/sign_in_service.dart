import 'app_user.dart';

enum SignInOutcome { signedIn, canceled, noNetwork, failed }

abstract interface class SignInService {
  /// Sends the current user first (null when signed out), then every change.
  Stream<AppUser?> get userChanges;

  Future<SignInOutcome> signIn();

  Future<void> signOut();
}
