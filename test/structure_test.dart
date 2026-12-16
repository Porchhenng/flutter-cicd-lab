import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

const appPackage = 'package:fluttercicdlab/';
const filesAllowedOutsideFolders = {'main.dart', 'app.dart'};
const signInFolder = 'shared/sign_in/';

final importLine = RegExp(
  r'''^\s*(?:import|export)\s+['"]([^'"]+)['"]''',
  multiLine: true,
);

void main() {
  final files = Directory('lib')
      .listSync(recursive: true)
      .whereType<File>()
      .where((file) => file.path.endsWith('.dart'))
      .toList();

  test('the structure test finds the app code', () {
    expect(files, isNotEmpty);
  });

  test('rule 1: every file is in a feature folder or in shared', () {
    final problems = [
      for (final file in files)
        if (!pathInLib(file).contains('/') &&
            !filesAllowedOutsideFolders.contains(pathInLib(file)))
          'lib/${pathInLib(file)} must move into a folder',
    ];

    expect(problems, isEmpty);
  });

  test('rule 2: a feature does not import another feature', () {
    final problems = <String>[];
    for (final file in files) {
      final feature = folderOf(pathInLib(file));
      if (feature == null || feature == 'shared') continue;

      for (final target in importsOf(file)) {
        final targetFolder = folderOf(target);
        if (isAppCode(target) &&
            targetFolder != null &&
            targetFolder != 'shared' &&
            targetFolder != feature) {
          problems.add('lib/${pathInLib(file)} imports lib/$target');
        }
      }
    }

    expect(problems, isEmpty);
  });

  test('rule 3: only the sign-in service imports Firebase or Google', () {
    final problems = [
      for (final file in files)
        if (!pathInLib(file).startsWith(signInFolder))
          for (final target in importsOf(file))
            if (target.startsWith('package:firebase') ||
                target.startsWith('package:google'))
              'lib/${pathInLib(file)} imports $target',
    ];

    expect(problems, isEmpty);
  });
}

String pathInLib(File file) => file.uri.path.replaceFirst('lib/', '');

String? folderOf(String path) =>
    path.contains('/') ? path.split('/').first : null;

bool isAppCode(String target) => !target.contains(':');

/// App files come back as paths inside lib. Other imports stay unchanged.
Iterable<String> importsOf(File file) => importLine
    .allMatches(file.readAsStringSync())
    .map((match) => match.group(1)!)
    .map((target) {
      if (target.startsWith(appPackage)) {
        return target.substring(appPackage.length);
      }
      if (target.contains(':')) return target;
      return Uri.parse(pathInLib(file)).resolve(target).path;
    });
