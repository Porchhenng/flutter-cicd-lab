#!/usr/bin/env node
// The naming rule. ./deliver, the release page and GitHub all use this file, so the rule is written once.
//
//   node tool/version.mjs target BRANCH              who gets a version from this branch
//   node tool/version.mjs version                    the next version, from the pull request titles
//   node tool/version.mjs next                       shows the next build number, but does not take it
//   node tool/version.mjs claim                      takes the next build number, so nobody else can get it
//   node tool/version.mjs lock TARGET                lets only one delivery of this commit run, and prints a key
//   node tool/version.mjs unlock KEY                 opens that lock again
//   node tool/version.mjs name TARGET VERSION BUILD  the full name
//   node tool/version.mjs published TARGET [VERSION] the name this commit has already, or nothing
//   node tool/version.mjs previous TARGET            the version before this one, for the release notes
//   node tool/version.mjs title TITLE BRANCH         refuses a pull request title that the rule cannot read
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

// These four settings are different in each project.
const branches = new Map([['develop', 'dev'], ['master', 'production']]);
const targets = () => run('tool/targets.sh').split('\n');
const projectVersion = () => readFileSync('pubspec.yaml', 'utf8').match(/^version: ([^+\s]+)/m)?.[1];
const types = ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'build', 'ci', 'chore', 'style', 'revert'];

const number = String.raw`\d+\.\d+\.\d+`;
const title = new RegExp(String.raw`^(${types.join('|')})(\([^()]+\))?(!)?: \S`);

function run(command, ...words) {
  return execFileSync(command, words, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1e8 }).trim();
}
const git = (...words) => run('git', ...words);

// Git waits forever for a connection that died. These limits stop it, and most problems are gone at the next try.
const limit = Number(process.env.DELIVER_TIMEOUT ?? 30) * 1000;
const send = (...words) => spawnSync('git', words, { encoding: 'utf8', timeout: limit, killSignal: 'SIGKILL', maxBuffer: 1e8 });
function online(...words) {
  let last;
  for (let i = 0; i < 3; i++) {
    last = send(...words);
    if (last.status === 0) return last.stdout.trim();
  }
  return stop(`GitHub did not answer well. ${last.stderr.trim()}`.trim());
}

function stop(text) {
  console.error(text);
  process.exit(1);
}

// Every tag on GitHub, with the commit that it marks.
function tags() {
  const found = new Map();
  for (const line of online('ls-remote', '--tags', 'origin').split('\n').filter(Boolean)) {
    const [commit, ref] = line.split('\t');
    // An annotated tag has a second line that ends in ^{}, and only that line has the commit.
    found.set(ref.replace('refs/tags/', '').replace('^{}', ''), commit);
  }
  return [...found].map(([name, commit]) => ({ name, commit }));
}

const parts = version => version.replace(/^v/, '').split('.').map(Number);
const byVersion = (a, b) => parts(a.name).reduce((sum, part, i) => sum || part - parts(b.name)[i], 0);
const buildOf = tag => Number(tag.name.match(new RegExp(String.raw`^(?:build/|[^/]+/v${number}-|v${number}-build\.)(\d+)$`))?.[1] ?? 0);

function tagsOf(target, all) {
  if (target === 'production') return all.filter(tag => new RegExp(`^v${number}$`).test(tag.name)).sort(byVersion);
  return all
    .filter(tag => tag.name.startsWith(`${target}/`) && new RegExp(String.raw`/v${number}-\d+$`).test(tag.name))
    .sort((a, b) => buildOf(a) - buildOf(b));
}

const highestBuild = () => Math.max(0, ...tags().map(buildOf));

function targetOf(branch) {
  if (branches.has(branch)) return branches.get(branch);
  const [first, rest] = branch.split(/\/(.*)/s);
  return rest && targets().includes(first) ? first : undefined;
}

function nextVersion() {
  const production = tagsOf('production', tags()).at(-1);
  if (!production) return projectVersion() ?? stop('The project has no version yet.');
  if (git('rev-parse', '--is-shallow-repository') === 'true') stop('This copy has only a part of the Git history.');
  online('fetch', '-q', '--no-tags', 'origin', `refs/tags/${production.name}`);

  let [major, minor, patch] = parts(production.name);
  let size = 'fix';
  const log = git('log', '-z', '--format=%P%n%B', `${production.commit}..HEAD`);
  for (const entry of log.split('\0').filter(Boolean)) {
    const [parents, subject, ...body] = entry.split('\n');
    // GitHub writes the title of the pull request into the body of a merge commit.
    const text = parents.includes(' ') ? body.find(line => line.trim()) ?? '' : subject;
    const [, type, , breaking] = text.match(title) ?? [];
    if (breaking || body.some(line => /^BREAKING[ -]CHANGE: /.test(line))) size = 'breaking';
    else if (type === 'feat' && size === 'fix') size = 'feat';
  }
  if (size === 'breaking') [major, minor, patch] = [major + 1, 0, 0];
  else if (size === 'feat') [minor, patch] = [minor + 1, 0];
  else patch += 1;
  return `${major}.${minor}.${patch}`;
}

// Git makes a ref only if it does not exist yet, so of two computers only one can make it.
function make(ref, commit) {
  // The random text makes each one different. Git reports success for a second one that is exactly equal.
  const text = `object ${commit}\ntype commit\ntag ${ref.split('/').slice(2).join('/')}\ntagger delivery <delivery@example.invalid> ${Math.floor(Date.now() / 1000)} +0000\n\n${randomBytes(16).toString('hex')}\n`;
  const object = execFileSync('git', ['mktag'], { input: text, encoding: 'utf8' }).trim();
  // The push hook tests and builds the app. This push sends no code of ours, so it skips the hook.
  let push;
  for (let i = 0; i < 3; i++) {
    push = send('push', '-q', '--no-verify', 'origin', `${object}:${ref}`);
    if (push.status === 0) return object;
    // The answer can be lost after GitHub made the ref, so look at whose it is.
    const [owner] = online('ls-remote', 'origin', ref).split('\t');
    if (owner) return owner === object ? object : undefined;
  }
  return stop(`${ref} could not be made. ${push.stderr.trim()}`.trim());
}

// A commit that GitHub has already, so that nothing else is sent.
function commitOnGitHub() {
  online('fetch', '-q', '--no-tags', 'origin', 'HEAD');
  return git('rev-parse', 'FETCH_HEAD');
}

function lock(target) {
  const ref = `refs/deliveries/${target}/${git('rev-parse', 'HEAD')}`;
  const object = make(ref, commitOnGitHub());
  return object ? `${object}:${ref}`
    : stop(`Another delivery of this code for ${target} is running. If it stopped without an end, run: git push --no-verify origin :${ref}`);
}

function unlock(key) {
  const [object, ref] = key.split(':');
  // The lease makes sure that this opens only our own lock.
  for (let i = 0; i < 3; i++) {
    const push = send('push', '-q', '--no-verify', `--force-with-lease=${ref}:${object}`, 'origin', `:${ref}`);
    const [owner] = online('ls-remote', 'origin', ref).split('\t');
    if (!owner) return 'The lock is open.';
    if (owner !== object) return stop('This lock belongs to another delivery.');
    if (push.status === 0) break;
  }
  return stop(`The lock is still closed. To open it, run: git push --no-verify origin :${ref}`);
}

function claim() {
  const commit = commitOnGitHub();
  let build = highestBuild();
  for (let i = 0; i < 50; i++) {
    build += 1;
    if (make(`refs/tags/build/${build}`, commit)) return build;
  }
  return stop('There was no free build number after 50 tries.');
}

function name(target, version, build) {
  if (!new RegExp(`^${number}$`).test(version ?? '')) stop(`The version must look like 1.4.0, but it is '${version}'.`);
  if (target === 'production') return `v${version}`;
  if (!targets().includes(target)) stop(`The target must be one of these: ${targets().join(' ')}. It is '${target}'.`);
  if (!/^[1-9]\d*$/.test(build ?? '')) stop(`The build number must be a whole number, but it is '${build}'.`);
  return `${target}/v${version}-${build}`;
}

function published(target, version) {
  const head = git('rev-parse', 'HEAD');
  return tagsOf(target, tags())
    .filter(tag => tag.commit === head && (!version || target === 'production' || tag.name.startsWith(`${target}/v${version}-`)))
    .at(-1)?.name ?? '';
}

function previous(target) {
  const all = tags();
  return (tagsOf(target, all).at(-1) ?? tagsOf('production', all).at(-1))?.name ?? '';
}

function checkTitle(text, branch) {
  if (targetOf(branch)) return 'This pull request moves a round between targets, so its title is free.';
  if (title.test(text)) return 'The title is good.';
  return stop(`The title must start with a type, such as "feat: dark mode" or "fix: login button". The types are ${types.join(', ')}.`);
}

const [command, ...words] = process.argv.slice(2);
const commands = {
  target: branch => targetOf(branch) ?? stop(`${branch} does not belong to a target.`),
  version: nextVersion,
  next: () => highestBuild() + 1,
  claim,
  lock,
  unlock,
  name,
  published,
  previous,
  title: checkTitle,
};
if (!Object.hasOwn(commands, command ?? '')) stop(`Use one of these: ${Object.keys(commands).join(', ')}`);
try {
  console.log(String(commands[command](...words)));
} catch (error) {
  stop(String(error.stderr || error.message).trim());
}
