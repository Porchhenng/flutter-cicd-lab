import 'package:flutter_test/flutter_test.dart';
import 'package:fluttercicdlab/dashboard/dashboard_screen.dart';
import 'package:fluttercicdlab/shared/sign_in/app_user.dart';
import 'package:fluttercicdlab/shared/sign_in/fake_sign_in_service.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('the dashboard shows the name and email of the user', (
    tester,
  ) async {
    const user = AppUser(name: 'Dara', email: 'dara@example.com');
    await tester.pumpWidget(
      MaterialApp(
        home: DashboardScreen(user: user, signInService: FakeSignInService()),
      ),
    );

    expect(find.text('Dara'), findsOneWidget);
    expect(find.text('dara@example.com'), findsOneWidget);
  });
}
