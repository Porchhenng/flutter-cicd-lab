import 'dart:async';

import 'app_user.dart';
import 'sign_in_service.dart';

class FakeSignInService implements SignInService {
  FakeSignInService({
    AppUser? rememberedUser,
    this.nextOutcome = SignInOutcome.signedIn,
  }) : _user = rememberedUser;

  static const sampleUser = AppUser(
    name: 'Sample User',
    email: 'sample.user@example.com',
  );

  SignInOutcome nextOutcome;

  AppUser? _user;
  final _changes = StreamController<AppUser?>.broadcast(sync: true);

  @override
  Stream<AppUser?> get userChanges => Stream.multi((listener) {
    listener.add(_user);
    final subscription = _changes.stream.listen(listener.add);
    listener.onCancel = subscription.cancel;
  });

  @override
  Future<SignInOutcome> signIn() async {
    if (nextOutcome == SignInOutcome.signedIn) {
      _setUser(sampleUser);
    }
    return nextOutcome;
  }

  @override
  Future<void> signOut() async => _setUser(null);

  void _setUser(AppUser? user) {
    _user = user;
    _changes.add(user);
  }
}
