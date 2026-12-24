import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'shared/sign_in/firebase_sign_in_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final signInService = await FirebaseSignInService.start();
  runApp(App(signInService: signInService));
}
