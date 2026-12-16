import 'package:material_ui/material_ui.dart';

import '../shared/sign_in/sign_in_service.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.signInService});

  final SignInService signInService;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isSigningIn = false;
  String? _errorMessage;

  Future<void> _signIn() async {
    setState(() {
      _isSigningIn = true;
      _errorMessage = null;
    });

    var outcome = SignInOutcome.failed;
    try {
      outcome = await widget.signInService.signIn();
    } on Exception catch (error) {
      debugPrint('Sign-in failed: $error');
    }
    if (!mounted) return;

    setState(() {
      _isSigningIn = false;
      _errorMessage = messageFor(outcome);
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final errorMessage = _errorMessage;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Text(
                  'Flutter CI/CD Lab',
                  style: theme.textTheme.headlineMedium,
                ),
                const SizedBox(height: 32),
                FilledButton(
                  onPressed: _isSigningIn ? null : _signIn,
                  child: Text(
                    _isSigningIn ? 'Signing in…' : 'Sign in with Google',
                  ),
                ),
                if (errorMessage != null) ...[
                  const SizedBox(height: 16),
                  Text(
                    errorMessage,
                    textAlign: TextAlign.center,
                    style: TextStyle(color: theme.colorScheme.error),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

String? messageFor(SignInOutcome outcome) => switch (outcome) {
  SignInOutcome.signedIn || SignInOutcome.canceled => null,
  SignInOutcome.noNetwork =>
    'No internet connection. Connect to the internet and try again.',
  SignInOutcome.failed => 'Sign-in did not work. Try again.',
};
