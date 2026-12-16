import 'package:material_ui/material_ui.dart';

import '../shared/sign_in/app_user.dart';
import '../shared/sign_in/sign_in_service.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({
    super.key,
    required this.user,
    required this.signInService,
  });

  final AppUser user;
  final SignInService signInService;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Dashboard')),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                _UserPhoto(user: user),
                const SizedBox(height: 16),
                Text(user.name, style: theme.textTheme.headlineSmall),
                const SizedBox(height: 4),
                Text(user.email, style: theme.textTheme.bodyLarge),
                const SizedBox(height: 32),
                OutlinedButton(
                  onPressed: signInService.signOut,
                  child: const Text('Sign out'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _UserPhoto extends StatelessWidget {
  const _UserPhoto({required this.user});

  final AppUser user;

  @override
  Widget build(BuildContext context) {
    final photoUrl = user.photoUrl;
    final initial = user.name.isEmpty
        ? '?'
        : user.name.characters.first.toUpperCase();

    return CircleAvatar(
      radius: 40,
      foregroundImage: photoUrl == null ? null : NetworkImage(photoUrl),
      onForegroundImageError: photoUrl == null ? null : (_, _) {},
      child: Text(initial),
    );
  }
}
