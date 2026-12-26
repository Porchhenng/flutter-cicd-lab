// Serves the release page on this computer only. Start it with: ./deliver --page
// The page sends a target and a version, and this file runs ./deliver with them.
import 'dart:convert';
import 'dart:io';
import 'dart:math';

final versionFormat = RegExp(r'^\d+\.\d+\.\d+$');
final targetFormat = RegExp(r'^[a-z][a-z0-9]*(-[a-z0-9]+)*$');
// rel refuses these names too, because they are its own commands or have another meaning.
const usedNames = {
  ...{'build', 'production', 'feature', 'hotfix'},
  ...{'init', 'deploy', 'version', 'build-number', 'target', 'title'},
  ...{'after-pull', 'help'},
};
final settingsFile = File('delivery.json');
final colorCodes = RegExp(r'\x1B\[[0-9;?]*[A-Za-z]');

// Only our own page knows this key, so another website cannot start a release.
final key = List.generate(
  32,
  (_) => Random.secure().nextInt(16).toRadixString(16),
).join();

bool running = false;

// The last dry run that passed. A release must match it.
String? tested;

Future<void> main() async {
  final port = int.parse(Platform.environment['PORT'] ?? '4600');
  final HttpServer server;
  try {
    server = await HttpServer.bind(InternetAddress.loopbackIPv4, port);
  } on SocketException {
    stderr.writeln(
      'Port $port is in use. The page may be open already: http://localhost:$port',
    );
    exit(1);
  }
  final address = 'http://localhost:$port';
  stdout.writeln(
    'The release page is at $address. Press Control-C to stop it.',
  );
  if (Platform.environment['OPEN'] != 'no') {
    await Process.run('open', [address]);
  }

  await for (final request in server) {
    answer(request, port).catchError((Object error) async {
      stderr.writeln(error);
      try {
        await send(request, 500, {'error': '$error'});
      } catch (_) {
        // The answer had started already, so there is nothing more to send.
      }
    });
  }
}

Future<void> answer(HttpRequest request, int port) async {
  final host = request.headers.value('host');
  if (host != 'localhost:$port' && host != '127.0.0.1:$port') {
    return send(request, 403, {
      'error': 'Open the page at http://localhost:$port',
    });
  }

  final route = '${request.method} ${request.uri.path}';
  if (route == 'GET /') {
    final page = await File.fromUri(Platform.script.resolve('index.html'))
        .readAsString();
    request.response.headers
      ..contentType = ContentType.html
      ..set('Cache-Control', 'no-store')
      ..set('X-Frame-Options', 'DENY');
    request.response.write(page.replaceFirst('KEY_FROM_SERVER', key));
    return request.response.close();
  }
  if (request.headers.value('x-key') != key) {
    return send(request, 403, {'error': 'Load the page again.'});
  }
  if (route == 'GET /state') return send(request, 200, await readState());
  if (route == 'POST /run') return run(request);
  if (route == 'POST /targets') return addTarget(request);
  return send(request, 404, {'error': 'Not found'});
}

Future<List<String>> readTargets() async {
  final settings = jsonDecode(await settingsFile.readAsString()) as Map;
  return (settings['targets'] as List).cast<String>();
}

Future<void> addTarget(HttpRequest request) async {
  final body = jsonDecode(await utf8.decoder.bind(request).join()) as Map;
  if (running) {
    return send(request, 409, {'error': 'Wait until this run is finished.'});
  }
  final name = '${body['name']}';
  final problem = !targetFormat.hasMatch(name) || name.length > 20
      ? 'Use up to 20 small letters, numbers and single dashes, such as sit or client-demo.'
      : usedNames.contains(name)
      ? 'The name $name has another meaning here. Choose another one.'
      : (await readTargets()).contains(name)
      ? 'There is a target $name already.'
      : null;
  if (problem != null) return send(request, 400, {'error': problem});

  // Only the list changes, so the rest of the file keeps its form.
  final text = await settingsFile.readAsString();
  await settingsFile.writeAsString(
    text.replaceFirstMapped(
      RegExp(r'("targets"\s*:\s*\[[^\]]*?)(\s*\])'),
      (list) => '${list[1]}, "$name"${list[2]}',
    ),
  );
  return send(request, 200, {});
}

Future<Map<String, Object?>> readState() async {
  final targets = await readTargets();
  final results = await Future.wait([
    command('git', ['branch', '--show-current']),
    command('git', ['status', '--porcelain']),
    command('rel', ['build-number']),
    command('gh', [
      ...['release', 'list', '--limit', '100'],
      ...['--json', 'tagName,publishedAt'],
    ]),
    command('rel', ['version']),
  ]);
  // A feature branch has no target, and then the page shows the first one.
  final target = await Process.run('rel', ['target', results[0]]);
  final latest = <String, Object?>{};
  for (final release in jsonDecode(results[3]) as List) {
    final name = release['tagName'] as String;
    final target = name.split('/').first;
    if (targets.contains(target)) {
      latest.putIfAbsent(
        target,
        () => {'name': name, 'date': release['publishedAt']},
      );
    }
  }
  return {
    'branch': results[0],
    'uncommitted': results[1].isNotEmpty,
    'build': int.parse(results[2]),
    'version': results[4],
    'target': '${target.stdout}'.trim(),
    'targets': targets,
    'latest': latest,
    'running': running,
  };
}

Future<void> run(HttpRequest request) async {
  final body = jsonDecode(await utf8.decoder.bind(request).join()) as Map;
  final target = body['target'];
  final version = body['version'];
  final release = body['release'] == true;
  if (!(await readTargets()).contains(target) ||
      version is! String ||
      !versionFormat.hasMatch(version)) {
    return send(request, 400, {
      'error': 'Choose a target and a version such as 1.4.0.',
    });
  }
  if (running) {
    return send(request, 409, {'error': 'Another run is not finished yet.'});
  }
  running = true;
  try {
    final commit = await command('git', ['rev-parse', 'HEAD']);
    final now = '$target $version $commit';
    if (release && tested != now) {
      return await send(request, 409, {
        'error': 'Do a dry run of this version first.',
      });
    }
    tested = null;

    request.response.headers.contentType = ContentType.text;
    request.response.bufferOutput = false;
    final process = await Process.start('./deliver', [
      target as String,
      version,
      if (!release) '--dry-run',
    ]);
    Future<void> show(Stream<List<int>> output) async {
      await for (final text in output.transform(
        const Utf8Decoder(allowMalformed: true),
      )) {
        try {
          request.response.write(text.replaceAll(colorCodes, ''));
        } catch (_) {
          // The page was closed. The run still finishes.
        }
      }
    }

    await Future.wait([show(process.stdout), show(process.stderr)]);
    final code = await process.exitCode;
    if (code == 0 && !release) tested = now;
    request.response.write('\nEXIT $code');
    await request.response.close();
  } finally {
    running = false;
  }
}

Future<String> command(String name, List<String> words) async {
  final result = await Process.run(name, words);
  if (result.exitCode != 0) {
    throw Exception('$name ${words.join(' ')}: ${result.stderr}'.trim());
  }
  return (result.stdout as String).trim();
}

Future<void> send(HttpRequest request, int status, Object body) {
  request.response.statusCode = status;
  request.response.headers.contentType = ContentType.json;
  request.response.write(jsonEncode(body));
  return request.response.close();
}
