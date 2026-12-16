import 'package:flutter_test/flutter_test.dart';
import 'package:fluttercicdlab/login/login_screen.dart';
import 'package:fluttercicdlab/shared/sign_in/sign_in_service.dart';

void main() {
  test('no network tells the user to connect to the internet', () {
    final message = messageFor(SignInOutcome.noNetwork);

    expect(
      message,
      'No internet connection. Connect to the internet and try again.',
    );
  });
}
