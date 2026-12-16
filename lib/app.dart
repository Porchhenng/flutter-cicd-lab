import 'package:material_ui/material_ui.dart';

import 'dashboard/dashboard_screen.dart';
import 'login/login_screen.dart';
import 'shared/sign_in/app_user.dart';
import 'shared/sign_in/sign_in_service.dart';

class App extends StatefulWidget {
  const App({super.key, required this.signInService});

  final SignInService signInService;

  @override
  State<App> createState() => _AppState();
}

class _AppState extends State<App> {
  late final Stream<AppUser?> _userChanges = widget.signInService.userChanges;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Flutter CI/CD Lab',
      theme: ThemeData(colorSchemeSeed: Colors.indigo),
      darkTheme: ThemeData(
        colorSchemeSeed: Colors.indigo,
        brightness: Brightness.dark,
      ),
      home: StreamBuilder<AppUser?>(
        stream: _userChanges,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            );
          }

          final user = snapshot.data;
          if (user == null) {
            return LoginScreen(signInService: widget.signInService);
          }
          return DashboardScreen(
            user: user,
            signInService: widget.signInService,
          );
        },
      ),
    );
  }
}
