// Tests the naming rule and a delivery with small Git repositories in a temporary folder.
//   node --test tool/version.test.mjs
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { after, test } from 'node:test';
import { promisify } from 'node:util';

const root = mkdtempSync(join(tmpdir(), 'version-test-'));
after(() => rmSync(root, { recursive: true, force: true }));

// A hook sets GIT_ variables, and with them these tests would change the real project.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_') && key !== 'CI'),
);
Object.assign(env, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' });
for (const who of ['AUTHOR', 'COMMITTER']) {
  Object.assign(env, { [`GIT_${who}_NAME`]: 'Test', [`GIT_${who}_EMAIL`]: 'test@example.invalid' });
}

let count = 0;
function project() {
  const home = join(root, String(++count));
  const work = join(home, 'work');
  mkdirSync(join(home, 'bin'), { recursive: true });
  const at = (folder, ...words) =>
    execFileSync('git', words, { cwd: folder, env, encoding: 'utf8', stdio: 'pipe' }).trim();
  at(home, 'init', '-q', '--bare', '-b', 'master', 'origin.git');
  at(home, 'clone', '-q', 'origin.git', 'work');
  mkdirSync(join(work, 'tool'));
  for (const file of ['version.mjs', 'deliver.mjs'])
    cpSync(join(import.meta.dirname, file), join(work, 'tool', file));
  writeFileSync(
    join(work, 'delivery.json'),
    JSON.stringify({
      targets: ['dev', 'qa', 'uat'],
      branches: { develop: 'dev', master: 'production' },
      versionFile: 'package.json',
      test: 'node -e "process.exit(Number(process.env.FAIL ?? 0))"',
      build: `node -e "fs.writeFileSync('app.txt', process.env.VERSION + ' ' + process.env.BUILD)"`,
      file: 'app.txt',
    }),
  );
  writeFileSync(join(work, 'package.json'), '{\n  "name": "test",\n  "version": "1.0.0"\n}\n');
  writeFileSync(join(work, '.gitignore'), 'app.txt\n');
  const git = (...words) => at(work, ...words);
  git('checkout', '-q', '-B', 'master');
  git('add', '.');
  git('commit', '-q', '-m', 'First');
  git('push', '-q', '-u', 'origin', 'master');
  const commit = (...text) =>
    git('commit', '-q', '--allow-empty', ...text.flatMap(part => ['-m', part]));
  const tag = name => {
    git('tag', name);
    git('push', '-q', 'origin', `refs/tags/${name}`);
  };
  const start = (file, words, more = {}) =>
    spawnSync(process.execPath, [`tool/${file}.mjs`, ...words], {
      cwd: work,
      encoding: 'utf8',
      env: { ...env, ...more },
    });
  const rule = (...words) => {
    const it = start('version', words);
    assert.equal(it.status, 0, it.stderr);
    return it.stdout.trim();
  };
  const copies = number =>
    Array.from({ length: number }, (_, i) => {
      at(home, 'clone', '-q', 'origin.git', `copy${i}`);
      return join(home, `copy${i}`);
    });
  return { home, work, git, commit, tag, start, rule, copies };
}

test('the branch gives the target', () => {
  const { rule } = project();
  assert.equal(rule('target', 'qa/december'), 'qa');
  assert.equal(rule('target', 'develop'), 'dev');
  assert.equal(rule('target', 'master'), 'production');
  for (const branch of ['feature/login', 'qa', 'constructor'])
    assert.equal(rule('target', branch), 'none', branch);
});

test('the titles give the version', () => {
  const { rule, commit, tag } = project();
  commit('feat: early feature');
  assert.equal(rule('version'), '1.0.0', 'before production, the project file decides');
  tag('v1.3.0');
  commit('chore: tidy up');
  assert.equal(rule('version'), '1.3.1');
  commit('fix: login button');
  assert.equal(rule('version'), '1.3.1');
  commit('feat(login): dark mode');
  commit('feat: second feature');
  assert.equal(rule('version'), '1.4.0');
  commit('chore!: drop old phones');
  assert.equal(rule('version'), '2.0.0');
});

test('the first version is found in the files of different languages', () => {
  const { rule, work } = project();
  for (const text of [
    '{"name": "x", "version": "2.3.4"}',
    '{"version":"2.3.4"}',
    'name: x\nversion: 2.3.4+7\n',
    '[project]\nversion = "2.3.4"\n',
  ]) {
    writeFileSync(join(work, 'package.json'), text);
    assert.equal(rule('version'), '2.3.4', text);
  }
});

test('the title of a merged pull request counts, and a move between targets does not', () => {
  const { rule, git, commit, tag } = project();
  tag('v1.3.0');
  const merge = (branch, title, expected) => {
    git('switch', '-q', '-c', branch);
    commit('work');
    git('switch', '-q', 'master');
    git('merge', '-q', '--no-ff', branch, '-m', `Merge pull request from ${branch}`, '-m', title);
    assert.equal(rule('version'), expected);
  };
  merge('qa/december', 'Bring December to uat', '1.3.1');
  merge('feature/dark', 'feat: dark mode', '1.4.0');
});

test('an urgent fix in production counts, and 1.10.0 is higher than 1.9.0', () => {
  const { rule, git, commit, tag } = project();
  tag('v1.9.0');
  git('switch', '-q', '-c', 'qa/december');
  commit('fix: one');
  git('switch', '-q', 'master');
  commit('fix: urgent');
  tag('v1.10.0');
  git('tag', '-d', 'v1.10.0');
  git('switch', '-q', 'qa/december');
  assert.equal(rule('version'), '1.10.1');
});

test('a copy with a part of the history is refused', () => {
  const { home, tag, commit, git } = project();
  tag('v1.3.0');
  commit('feat: one');
  git('push', '-q');
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${home}/origin.git`, 'part'], {
    cwd: home,
    env,
    stdio: 'pipe',
  });
  const it = spawnSync(process.execPath, ['tool/version.mjs', 'version'], {
    cwd: join(home, 'part'),
    env,
    encoding: 'utf8',
  });
  assert.match(it.stderr, /only a part/);
});

test('claims at the same moment give different numbers', async () => {
  const { tag, copies } = project();
  tag('uat/v1.0.0-11');
  const run = cwd => promisify(execFile)(process.execPath, ['tool/version.mjs', 'claim'], { cwd, env });
  const results = await Promise.all(copies(8).map(run));
  assert.deepEqual(
    results.map(it => Number(it.stdout)).sort((a, b) => a - b),
    [12, 13, 14, 15, 16, 17, 18, 19],
  );
});

test(
  'a dead connection does not block forever, and a lost answer is not a lost claim',
  { skip: process.platform === 'win32' },
  () => {
    const { home, start } = project();
    const real = execFileSync('which', ['git'], { encoding: 'utf8' }).trim();
    // This git makes the ref, and then its first push never answers.
    writeFileSync(
      join(home, 'bin/git'),
      `#!/bin/bash
if [ "$1" = push ] && [ ! -e "${home}/hung" ]; then touch "${home}/hung"; "${real}" "$@"; exec sleep 60; fi
exec "${real}" "$@"
`,
    );
    chmodSync(join(home, 'bin/git'), 0o755);
    const it = start('version', ['claim'], {
      PATH: join(home, 'bin') + delimiter + env.PATH,
      DELIVERY_TIMEOUT: '2',
    });
    assert.equal(it.stdout.trim(), '1', it.stderr);
  },
);

test('titles are checked for features, but not between targets', () => {
  const { rule, start } = project();
  for (const title of ['feat: dark mode', 'fix(login): button', 'feat!: new accounts'])
    rule('title', title, 'feature/x');
  for (const title of ['Dark mode', 'feat:dark', 'Feat: dark', ''])
    assert.equal(start('version', ['title', title, 'feature/x']).status, 1, title);
  rule('title', 'Bring December to uat', 'qa/december');
});

test(
  'a delivery publishes once, also when many start together',
  { skip: process.platform === 'win32' },
  async () => {
    const { home, work, git, commit, start, copies } = project();
    // This gh makes the tag at the end, as GitHub does.
    writeFileSync(
      join(home, 'bin/gh'),
      `#!/bin/bash\nsleep 1\necho "$@" >>"${home}/gh.log"\ngit push -q --no-verify origin "$6:refs/tags/$3"\n`,
    );
    chmodSync(join(home, 'bin/gh'), 0o755);
    const more = { PATH: join(home, 'bin') + delimiter + env.PATH };
    const locks = () => git('ls-remote', 'origin', 'refs/deliveries/*');

    git('switch', '-q', '-c', 'qa/december');
    commit('feat: dark mode');
    assert.match(start('deliver', [], more).stderr, /Pull or push first/);
    git('push', '-q', '-u', 'origin', 'qa/december');

    const dry = start('deliver', ['--dry-run'], more);
    assert.match(dry.stdout, /would be qa\/v1\.0\.0-1\./);
    assert.equal(git('ls-remote', '--tags', 'origin'), '');

    assert.equal(start('deliver', [], { ...more, FAIL: '1' }).status, 1);
    assert.equal(locks(), '', 'a failure opens the lock');

    const all = copies(3);
    for (const copy of all)
      execFileSync('git', ['switch', '-q', 'qa/december'], { cwd: copy, env, stdio: 'pipe' });
    const run = cwd =>
      promisify(execFile)(process.execPath, ['tool/deliver.mjs'], { cwd, env: { ...env, ...more } });
    const results = await Promise.allSettled(all.map(run));
    assert.equal(results.filter(it => it.status === 'fulfilled').length, 1);
    assert.equal(readFileSync(join(home, 'gh.log'), 'utf8').trim().split('\n').length, 1);
    const winner = all[results.findIndex(it => it.status === 'fulfilled')];
    assert.equal(readFileSync(join(winner, 'app.txt'), 'utf8'), '1.0.0 2');
    assert.match(start('deliver', [], more).stderr, /published already as qa\/v1\.0\.0-2/);
    assert.match(start('deliver', ['production'], more).stderr, /only from the production branch/);
    assert.equal(locks(), '');
    assert.ok(work);
  },
);
