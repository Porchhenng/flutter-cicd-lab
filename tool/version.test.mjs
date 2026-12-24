// Runs the naming rule against small Git repositories on this computer. Nothing here uses GitHub.
//   node --test tool/version.test.mjs
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { promisify } from 'node:util';

const root = mkdtempSync(join(tmpdir(), 'version-test-'));
after(() => rmSync(root, { recursive: true, force: true }));
// A hook sets GIT_DIR, and then every git command here would change the real project.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
Object.assign(env, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' });
for (const who of ['AUTHOR', 'COMMITTER']) Object.assign(env, { [`GIT_${who}_NAME`]: 'Test', [`GIT_${who}_EMAIL`]: 'test@example.invalid' });

let count = 0;
function project() {
  const home = join(root, String(++count));
  mkdirSync(home);
  const at = (folder, ...words) => execFileSync('git', words, { cwd: folder, env, encoding: 'utf8', stdio: 'pipe' }).trim();
  at(home, 'init', '-q', '--bare', '-b', 'master', 'origin.git');
  const work = join(home, 'work');
  at(home, 'clone', '-q', 'origin.git', 'work');
  mkdirSync(join(work, 'tool'));
  mkdirSync(join(work, '.github/workflows'), { recursive: true });
  for (const file of ['version.mjs', 'targets.sh']) cpSync(join(import.meta.dirname, file), join(work, 'tool', file));
  writeFileSync(join(work, '.github/workflows/deliver.yml'), '        options: [qa, dev, uat, pre-release]\n');
  writeFileSync(join(work, 'pubspec.yaml'), 'name: test\nversion: 1.0.0+1\n');
  const git = (...words) => at(work, ...words);
  git('checkout', '-q', '-B', 'master');
  git('add', '.');
  git('commit', '-q', '-m', 'First');
  git('push', '-q', '-u', 'origin', 'master');
  const commit = (...text) => git('commit', '-q', '--allow-empty', ...text.flatMap(part => ['-m', part]));
  const tag = name => { git('tag', name); git('push', '-q', 'origin', `refs/tags/${name}`); };
  const all = (...words) => spawnSync(process.execPath, ['tool/version.mjs', ...words], { cwd: work, env, encoding: 'utf8' });
  const rule = (...words) => { const it = all(...words); assert.equal(it.status, 0, it.stderr); return it.stdout.trim(); };
  return { home, work, git, commit, tag, rule, all };
}

test('the branch gives the target', () => {
  const { rule, all } = project();
  assert.equal(rule('target', 'qa/december'), 'qa');
  assert.equal(rule('target', 'pre-release/a/b'), 'pre-release');
  assert.equal(rule('target', 'develop'), 'dev');
  assert.equal(rule('target', 'master'), 'production');
  for (const branch of ['feature/login', 'hotfix/crash', 'qa', 'constructor']) assert.equal(all('target', branch).status, 1, branch);
});

test('before the first production version, the project file gives the version', () => {
  const { rule, commit, tag } = project();
  tag('v1.0.0-build.5');
  commit('feat: dark mode');
  assert.equal(rule('version'), '1.0.0');
});

test('titles give the size of the step', () => {
  const { rule, commit, tag, git } = project();
  tag('v1.3.0');
  commit('chore: tidy up');
  assert.equal(rule('version'), '1.3.1');
  commit('fix: login button');
  assert.equal(rule('version'), '1.3.1');
  commit('Something without a type');
  assert.equal(rule('version'), '1.3.1');
  tag('qa/v1.3.1-9');
  commit('feat(login): dark mode');
  commit('feat: second feature');
  assert.equal(rule('version'), '1.4.0');
  const before = git('rev-parse', 'HEAD');
  commit('chore!: drop old phones');
  assert.equal(rule('version'), '2.0.0');
  git('reset', '-q', '--hard', before);
  commit('fix: storage', 'BREAKING CHANGE: old files are gone');
  assert.equal(rule('version'), '2.0.0');
});

test('a normal merge of a pull request counts too, and a round between targets does not', () => {
  const { rule, git, commit, tag } = project();
  tag('v1.3.0');
  git('switch', '-q', '-c', 'feature/one');
  commit('work');
  git('switch', '-q', 'master');
  git('merge', '-q', '--no-ff', 'feature/one', '-m', 'Merge pull request #1 from x/feature/one', '-m', 'Bring December to uat');
  assert.equal(rule('version'), '1.3.1');
  git('switch', '-q', '-c', 'feature/two');
  commit('work');
  git('switch', '-q', 'master');
  git('merge', '-q', '--no-ff', 'feature/two', '-m', 'Merge pull request #2 from x/feature/two', '-m', 'feat: two');
  assert.equal(rule('version'), '1.4.0');
});

test('an urgent fix that is not merged back still counts', () => {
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
  commit('fix: two');
  git('push', '-q');
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${home}/origin.git`, 'shallow'], { cwd: home, env, stdio: 'pipe' });
  const it = spawnSync(process.execPath, ['tool/version.mjs', 'version'], { cwd: join(home, 'shallow'), env, encoding: 'utf8' });
  assert.equal(it.status, 1);
  assert.match(it.stderr, /only a part/);
});

test('names have the right form', () => {
  const { rule, all } = project();
  assert.equal(rule('name', 'qa', '1.4.0', '6'), 'qa/v1.4.0-6');
  assert.equal(rule('name', 'production', '1.4.0', '6'), 'v1.4.0');
  for (const words of [['sit', '1.4.0', '6'], ['qa', '1.4', '6'], ['qa', '1.4.0'], ['qa', '1.4.0', '0']]) assert.equal(all('name', ...words).status, 1, words.join(' '));
});

test('the build number continues from every kind of old name', () => {
  const { rule, tag } = project();
  assert.equal(rule('next'), '1');
  tag('v1.0.0-build.5');
  assert.equal(rule('next'), '6');
  tag('uat/v1.0.0-11');
  tag('v2.0.0');
  assert.equal(rule('next'), '12');
  assert.equal(rule('next'), '12');
  assert.equal(rule('claim'), '12');
  assert.equal(rule('next'), '13');
});

test('claims at the same moment never give the same number, even with a push hook that fails', async () => {
  const { home, work, git } = project();
  const copies = Array.from({ length: 8 }, (_, i) => join(home, `copy${i}`));
  for (const copy of copies) execFileSync('git', ['clone', '-q', join(home, 'origin.git'), copy], { env, stdio: 'pipe' });
  writeFileSync(join(copies[0], '.git/hooks/pre-push'), '#!/bin/sh\nexit 1\n');
  chmodSync(join(copies[0], '.git/hooks/pre-push'), 0o755);
  const results = await Promise.all(copies.map(cwd => promisify(execFile)(process.execPath, ['tool/version.mjs', 'claim'], { cwd, env })));
  const numbers = results.map(it => Number(it.stdout)).sort((a, b) => a - b);
  assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(work && git('ls-remote', '--tags', 'origin').includes('build/8'));
});

test('a claim stops when the server refuses it', () => {
  const { home, all } = project();
  const hook = join(home, 'origin.git/hooks/pre-receive');
  writeFileSync(hook, '#!/bin/sh\nexit 1\n');
  chmodSync(hook, 0o755);
  const it = all('claim');
  assert.equal(it.status, 1);
  assert.match(it.stderr, /could not be made/);
});

test('only one of many deliveries of the same commit gets the lock', async () => {
  const { home, all, rule } = project();
  const copies = Array.from({ length: 6 }, (_, i) => join(home, `copy${i}`));
  for (const copy of copies) execFileSync('git', ['clone', '-q', join(home, 'origin.git'), copy], { env, stdio: 'pipe' });
  const results = await Promise.allSettled(copies.map(cwd => promisify(execFile)(process.execPath, ['tool/version.mjs', 'lock', 'qa'], { cwd, env })));
  const won = results.filter(it => it.status === 'fulfilled');
  assert.equal(won.length, 1);
  assert.match(results.find(it => it.status === 'rejected').reason.stderr, /Another delivery/);
  const uat = rule('lock', 'uat');
  const key = won[0].value.stdout.trim();
  assert.equal(all('unlock', uat.split(':')[0] + ':' + key.split(':')[1]).status, 1, 'a wrong key opens nothing');
  assert.equal(all('lock', 'qa').status, 1);
  rule('unlock', key);
  rule('lock', 'qa');
});

test('a connection that dies does not block forever, and a lost answer is not a lost lock', () => {
  const { home, work, git } = project();
  const real = execFileSync('which', ['git'], { encoding: 'utf8' }).trim();
  mkdirSync(join(home, 'bin'));
  // This git makes the ref, and then its first push never answers.
  writeFileSync(join(home, 'bin/git'), `#!/bin/bash
if [ "$1" = push ] && [ ! -e "${home}/hung" ]; then touch "${home}/hung"; "${real}" "$@"; exec sleep 60; fi
exec "${real}" "$@"
`);
  chmodSync(join(home, 'bin/git'), 0o755);
  const it = spawnSync(process.execPath, ['tool/version.mjs', 'lock', 'qa'], {
    cwd: work, encoding: 'utf8', env: { ...env, PATH: `${join(home, 'bin')}:${env.PATH}`, DELIVER_TIMEOUT: '2' },
  });
  assert.equal(it.status, 0, it.stderr);
  const [object, ref] = it.stdout.trim().split(':');
  assert.ok(git('ls-remote', 'origin', ref).startsWith(object));
});

test('a commit that is published already is found', () => {
  const { rule, commit, tag } = project();
  assert.equal(rule('published', 'qa'), '');
  tag('qa/v1.0.0-6');
  assert.equal(rule('published', 'qa'), 'qa/v1.0.0-6');
  assert.equal(rule('published', 'qa', '1.0.0'), 'qa/v1.0.0-6');
  assert.equal(rule('published', 'qa', '2.0.0'), '');
  assert.equal(rule('published', 'uat'), '');
  tag('v1.0.0');
  assert.equal(rule('published', 'production', '9.0.0'), 'v1.0.0');
  commit('fix: one');
  assert.equal(rule('published', 'qa'), '');
  assert.equal(rule('previous', 'qa'), 'qa/v1.0.0-6');
  assert.equal(rule('previous', 'uat'), 'v1.0.0');
});

test('titles are checked for features, but not between targets', () => {
  const { rule, all } = project();
  for (const text of ['feat: dark mode', 'fix(login): button', 'feat!: new accounts']) rule('title', text, 'feature/x');
  for (const text of ['Dark mode', 'feat:dark', 'feature: dark', 'Feat: dark', 'feat: ', '']) assert.equal(all('title', text, 'feature/x').status, 1, text);
  rule('title', 'Bring December to uat', 'qa/december');
  rule('title', 'Bring master back', 'master');
});
