import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'shared/sign_in/fake_sign_in_service.dart';

void main() {
  runApp(App(signInService: FakeSignInService()));
}
