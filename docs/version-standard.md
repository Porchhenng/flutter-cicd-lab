# Standard for version names and delivery

You write a good pull request title and merge it. The project works out the version name, such as `qa/v1.4.0-6`, and publishes it. Nobody types a name or a number.

| I want to | Go to |
|---|---|
| Release my work in a project that has this already | [Do this every day](#do-this-every-day) |
| Add this to a new project | [Set up a project](#set-up-a-project) |
| Fix a problem | [When something goes wrong](#when-something-goes-wrong) |
| Look up a rule | [The rules](#the-rules) |

## Do this every day

### Release a change

1. Open a pull request into `develop`. Start the title with a type:

   | Your change | Title |
   |---|---|
   | Something new | `feat: dark mode` |
   | A repair | `fix: login button` |
   | Users cannot see it | `chore: update packages` |
   | It breaks something old | `feat!: new account system` |

2. Wait until "Tests" and "Title" are green.
3. Press "Squash and merge".
4. If GitHub builds the project, stop here. The version appears by itself.
5. If your own computer builds it, such as a Mac for an iPhone app, run:

   ```sh
   git switch develop
   git pull
   node tool/deliver.mjs
   ```

The last line shows the name, such as `Published dev/v1.4.0-6`.

### Give a round to qa

1. Create the branch:

   ```sh
   git switch develop
   git pull
   git switch -c qa/december
   git push -u origin qa/december
   ```

2. If your own computer builds the project, run `node tool/deliver.mjs`.

To repair something in the round, open a pull request into `qa/december`, and use "Squash and merge".

### Move the round to uat

1. The first time, create the branch from the qa round:

   ```sh
   git fetch
   git push origin origin/qa/december:refs/heads/uat/december
   ```

2. For each later repair, open a pull request from `qa/december` into `uat/december`. The title is free. Press "Create a merge commit". Never squash here, because the version is then too low.
3. If your own computer builds the project, switch to `uat/december`, pull, and run `node tool/deliver.mjs`.

### Release to the public

1. Open a pull request from `uat/december` into `master`.
2. Ask the person who approves releases. The merge is the approval.
3. Press "Create a merge commit".
4. If your own computer builds the project, switch to `master`, pull, and run `node tool/deliver.mjs`. The name is short, such as `v1.4.0`.
5. Open a pull request from `master` into `develop`, and press "Create a merge commit".

### Repair production quickly

1. Create the branch from `master`:

   ```sh
   git switch master
   git pull
   git switch -c hotfix/crash
   ```

2. Open a pull request into `master` with a title such as `fix: crash at start`.
3. Press "Squash and merge", and deliver as in "Release to the public", from step 4.

## Set up a project

You need Git, Node 22 or newer, and the GitHub command `gh`.

1. Copy the files of [The source code](#the-source-code) into the project. The four `.mjs` files are ready in the [tool folder of the lab](https://github.com/Porchhenng/flutter-cicd-lab/tree/develop/tool). Copy the others from the [Markdown version](https://github.com/Porchhenng/flutter-cicd-lab/blob/develop/docs/version-standard.md), because a PDF can lose the spaces that YAML files need.

   | Who builds the project | Leave these files out |
   |---|---|
   | GitHub | `tool/after-pull.mjs`, `lefthook.yml` |
   | A person's computer | `.github/workflows/delivery.yml` |

   Choose GitHub if it can build your project.

2. Open `delivery.json`. Write your targets, your branches, and your test and build commands.
3. Add the file that your build creates, such as `app.zip`, to `.gitignore`.
4. Let your build use the variables `VERSION` and `BUILD`, so that people can read them inside the product.
5. In `checks.yml` and `delivery.yml`, replace `npm ci` and `npm test` with the commands of your project.
6. If the project is in production already, mark the code that is in production now:

   ```sh
   git tag v1.3.0 COMMIT
   git push origin v1.3.0
   ```

7. Test the naming rule. The result must show `fail 0`:

   ```sh
   node --test tool/version.test.mjs
   ```

8. Try a delivery that publishes nothing:

   ```sh
   node tool/deliver.mjs qa --dry-run
   ```

   The last line must look like `The name would be qa/v1.0.0-1.`

9. Commit the files, open a pull request into `develop`, and merge it.
10. Let GitHub use the pull request title when it squashes. Write your own project in place of `OWNER/REPO`:

    ```sh
    gh api -X PATCH repos/OWNER/REPO \
      -f squash_merge_commit_title=PR_TITLE \
      -f squash_merge_commit_message=COMMIT_MESSAGES
    ```

11. On GitHub, open Settings, then Rules, then Rulesets. Make a branch ruleset for `develop` and `master`. Turn on "Require a pull request before merging" and "Require status checks to pass", and add the checks `Tests` and `Title`.

### Make sure that it works

Do these actions once. The setup is finished when every result is correct.

| Do this | Correct result |
|---|---|
| Open a pull request with the title `Dark mode` | "Title" fails |
| Change the title to `feat: dark mode` | "Title" passes |
| Merge it and deliver | A version such as `dev/v1.4.0-6` |
| Look at the version inside the product | The same version and build number |
| Deliver the same code again | Refused, and it shows the existing name |
| Let two people deliver at the same moment | One version |
| Break a test and deliver | Nothing is published |

## When something goes wrong

| You see | Do this |
|---|---|
| "Title" is red | Change the title so that it starts with `feat: `, `fix: ` or another type |
| `Commit your changes first` | Commit, then run the command again |
| `Pull or push first` | Run `git pull`. If you have your own commits, run `git push` |
| `This code is published already as ...` | Nothing. The version exists |
| `Another delivery of this code ... is running` | Wait a few minutes. If that delivery stopped, run the command in the message |
| `does not belong to a target` | Switch to the right branch, or name the target: `node tool/deliver.mjs qa` |
| `The Git server did not answer well` | Run the command again |
| `only a part of the Git history` | Run `git fetch --unshallow`. In a workflow, use `fetch-depth: 0` |
| A test or the build fails | Repair it, then run the command again. A missing build number is normal |
| A wrong version is published | Leave it, repair the code, and publish a new version |

## The rules

### Names

| Version for | Form | Example |
|---|---|---|
| Testers | `TARGET/vVERSION-BUILD` | `qa/v1.4.0-6` |
| The public | `vVERSION` | `v1.4.0` |

A target is who the version is for. The name is a Git tag on the code that was built, and it never moves.

### Branches

| Branch | Target |
|---|---|
| `develop` | dev |
| `qa/december` | qa |
| `uat/december` | uat |
| `pre-release/december` | pre-release, optional between uat and production |
| `master` | production |
| `feature/...`, `hotfix/...` | None |

- Never create a branch called only `qa` or `uat`. Git then refuses `qa/december`.
- Never give a branch a name that looks like a version, such as `qa/v1.4.0-6`.
- Never use `build`, `production`, `feature` or `hotfix` as the name of a target.

### Versions

Count from the last production version, and use the largest step.

| Titles since production `1.3.0` | Next version |
|---|---|
| Only `docs: `, `chore: ` and similar types | 1.3.1 |
| At least one `fix: ` | 1.3.1 |
| At least one `feat: ` | 1.4.0 |
| At least one title with `!` | 2.0.0 |

- One feature and five fixes still give 1.4.0. Only the build number changes.
- Before the first production version, the version comes from the project file, such as `package.json`.
- As an exception, you can choose the version: `node tool/deliver.mjs qa 2.0.0`.
- The types are `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, `chore`, `style` and `revert`.

### Builds

- All targets share one count of build numbers, and no number is used twice.
- Each target gets its own build, name and tag, even when the code did not change.
- A production version comes only from the production branch.
- If nobody delivers a merge, it has no version. The next delivery contains its changes.
- Never connect a personal computer to a public repo as a runner. A stranger can try to run code on it.

## The source code

| File | What it does |
|---|---|
| `delivery.json` | The choices of your project |
| `tool/version.mjs` | The naming rule |
| `tool/deliver.mjs` | Tests, builds, names and publishes one version |
| `tool/version.test.mjs` | Tests both programs |
| `.github/workflows/title.yml` | Refuses a wrong title |
| `.github/workflows/checks.yml` | Runs your tests on a pull request |
| `.github/workflows/delivery.yml` | Delivers after a merge |
| `tool/after-pull.mjs`, `lefthook.yml` | Optional. Deliver after a pull |

### `delivery.json`

The settings. `branches` holds the branches that belong to one target. `file` is what people download, and the build must create it. Add this file to `.gitignore`.

```json
{
  "targets": ["dev", "qa", "uat", "pre-release"],
  "branches": { "develop": "dev", "master": "production" },
  "versionFile": "package.json",
  "test": "npm test",
  "build": "npm run build",
  "file": "app.zip"
}
```

The test and build commands get the variables `VERSION` and `BUILD`. The build puts them inside the product. These are examples for other projects, and they are not tested. Set `file` to the file at the end of each build command.

| Project | `versionFile` | `test` | `build` |
|---|---|---|---|
| Flutter for iPhone, simulator | `pubspec.yaml` | `flutter test` | `flutter build ios --simulator --debug --build-name=$VERSION --build-number=$BUILD && ditto -c -k --keepParent build/ios/iphonesimulator/Runner.app app.zip` |
| Flutter for Android | `pubspec.yaml` | `flutter test` | `flutter build apk --build-name=$VERSION --build-number=$BUILD && cp build/app/outputs/flutter-apk/app-release.apk app.apk` |
| Web page with Vite | `package.json` | `npm test` | `VITE_VERSION=$VERSION VITE_BUILD=$BUILD npm run build && zip -qr app.zip dist` |
| Backend in a container | `package.json` | `npm test` | `docker build --build-arg VERSION --build-arg BUILD -t app . && docker save app -o app.tar` |

On Windows, the form is `%VERSION%`, not `$VERSION`.

### `tool/version.mjs`

The naming rule. All other files call it, so a name is made in only one place.

```js
// The naming rule. Everything that needs a name, a version or a number calls this file.
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const settings = JSON.parse(readFileSync('delivery.json', 'utf8'));

const types = 'feat|fix|perf|refactor|docs|test|build|ci|chore|style|revert';
const goodTitle = new RegExp(String.raw`^(${types})(\([^()]+\))?(!)?: \S`);
const productionTag = /^v\d+\.\d+\.\d+$/;
const anyBuild = /^(?:build\/|[^/]+\/v\d+\.\d+\.\d+-)(\d+)$/;

// ---------- Git ----------

export const git = (...words) =>
  execFileSync('git', words, { encoding: 'utf8', maxBuffer: 1e8 }).trim();

// Git waits forever for a connection that died, so each network step has a time limit.
const seconds = Number(process.env.DELIVERY_TIMEOUT ?? 30);
const send = (...words) =>
  spawnSync('git', words, {
    encoding: 'utf8',
    timeout: seconds * 1000,
    killSignal: 'SIGKILL',
    maxBuffer: 1e8,
  });

export function online(...words) {
  let last;
  for (let i = 0; i < 3; i++) {
    last = send(...words);
    if (last.status === 0) return last.stdout.trim();
  }
  throw new Error(`The Git server did not answer well. ${last.stderr.trim()}`);
}

// Every tag on the server, with the commit that it marks.
function allTags() {
  const found = new Map();
  for (const line of online('ls-remote', '--tags', 'origin').split('\n').filter(Boolean)) {
    const [commit, ref] = line.split('\t');
    // An annotated tag has a second line that ends in ^{}, and only that line has the commit.
    found.set(ref.replace('refs/tags/', '').replace('^{}', ''), commit);
  }
  return [...found].map(([name, commit]) => ({ name, commit }));
}

// ---------- Target ----------

export function targetOf(branch) {
  if (Object.hasOwn(settings.branches, branch)) return settings.branches[branch];
  const slash = branch.indexOf('/');
  const first = branch.slice(0, slash);
  return slash > 0 && settings.targets.includes(first) ? first : undefined;
}

// ---------- Version ----------

const parts = name => name.replace(/^v/, '').split('.').map(Number);
const byVersion = (a, b) => parts(a.name).reduce((sum, part, i) => sum || part - parts(b.name)[i], 0);
const buildOf = tag => Number(tag.name.match(anyBuild)?.[1] ?? 0);

// All versions of one target, from the oldest to the newest.
function versionsOf(target, tags) {
  if (target === 'production') return tags.filter(tag => productionTag.test(tag.name)).sort(byVersion);
  return tags
    .filter(tag => tag.name.startsWith(`${target}/v`) && anyBuild.test(tag.name))
    .sort((a, b) => buildOf(a) - buildOf(b));
}

export function nextVersion() {
  const last = versionsOf('production', allTags()).at(-1);
  if (!last) {
    // This finds the version in package.json, pubspec.yaml, pyproject.toml and similar files.
    const first = readFileSync(settings.versionFile, 'utf8').match(
      /(?:^|[{,])\s*"?version"?\s*[:=]\s*"?(\d+\.\d+\.\d+)/m,
    );
    if (!first) throw new Error(`There is no version in ${settings.versionFile}.`);
    return first[1];
  }
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    throw new Error('This copy has only a part of the Git history.');
  }
  online('fetch', '-q', '--no-tags', 'origin', `refs/tags/${last.name}`);

  let step = 'fix';
  const log = git('log', '-z', '--format=%P%n%B', `${last.commit}..HEAD`);
  for (const entry of log.split('\0').filter(Boolean)) {
    const [parents, subject, ...body] = entry.split('\n');
    // GitHub writes the title of the pull request into the body of a merge commit.
    const title = parents.includes(' ') ? (body.find(line => line.trim()) ?? '') : subject;
    const [, type, , mark] = title.match(goodTitle) ?? [];
    if (mark || body.some(line => line.startsWith('BREAKING CHANGE: '))) step = 'breaking';
    else if (type === 'feat' && step === 'fix') step = 'feat';
  }
  const [major, minor, patch] = parts(last.name);
  if (step === 'breaking') return `${major + 1}.0.0`;
  if (step === 'feat') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

// ---------- Build number and lock ----------

// Git makes a ref only if it does not exist yet, so of two computers only one can make it.
function makeRef(ref) {
  // The claim points to a commit that the server has already, so no code is sent.
  online('fetch', '-q', '--no-tags', 'origin', 'HEAD');
  const text = [
    `object ${git('rev-parse', 'FETCH_HEAD')}`,
    'type commit',
    `tag ${ref.split('/').slice(2).join('/')}`,
    `tagger delivery <delivery@example.invalid> ${Math.floor(Date.now() / 1000)} +0000`,
    '',
    // Without random text, Git reports success to a second computer that sends an equal tag.
    randomBytes(16).toString('hex'),
    '',
  ].join('\n');
  const object = execFileSync('git', ['mktag'], { input: text, encoding: 'utf8' }).trim();
  let push;
  for (let i = 0; i < 3; i++) {
    // A claim sends no code, so it does not need the checks of the push hook.
    push = send('push', '-q', '--no-verify', 'origin', `${object}:${ref}`);
    if (push.status === 0) return object;
    // The answer can be lost after the server made the ref, so look at whose it is.
    const [owner] = online('ls-remote', 'origin', ref).split('\t');
    if (owner) return owner === object ? object : undefined;
  }
  throw new Error(`${ref} could not be made. ${push.stderr.trim()}`);
}

export const nextBuild = () => Math.max(0, ...allTags().map(buildOf)) + 1;

export function claimBuild() {
  const first = nextBuild();
  for (let build = first; build < first + 50; build++) {
    if (makeRef(`refs/tags/build/${build}`)) return build;
  }
  throw new Error('There was no free build number after 50 tries.');
}

export function closeLock(target) {
  const ref = `refs/deliveries/${target}/${git('rev-parse', 'HEAD')}`;
  const object = makeRef(ref);
  if (object) return { ref, object };
  throw new Error(
    `Another delivery of this code for ${target} is running. ` +
      `If it stopped without an end, run: git push --no-verify origin :${ref}`,
  );
}

export function openLock({ ref, object }) {
  for (let i = 0; i < 3; i++) {
    // The lease makes sure that this opens only our own lock.
    send('push', '-q', '--no-verify', `--force-with-lease=${ref}:${object}`, 'origin', `:${ref}`);
    const [owner] = online('ls-remote', 'origin', ref).split('\t');
    if (owner !== object) return;
  }
  throw new Error(`The lock is still closed. To open it, run: git push --no-verify origin :${ref}`);
}

// ---------- Names ----------

export function nameOf(target, version, build) {
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw new Error(`The version must look like 1.4.0, but it is '${version}'.`);
  if (target === 'production') return `v${version}`;
  if (!settings.targets.includes(target)) {
    throw new Error(
      `The target must be one of these: ${settings.targets.join(', ')}. It is '${target}'.`,
    );
  }
  return `${target}/v${version}-${build}`;
}

// The name that this commit has already for this target.
// A typed version can give it a second name.
export function publishedName(target, typed) {
  const head = git('rev-parse', 'HEAD');
  return versionsOf(target, allTags())
    .filter(tag => tag.commit === head)
    .filter(tag => !typed || target === 'production' || tag.name.startsWith(`${target}/v${typed}-`))
    .at(-1)?.name;
}

// The version before this one, for the release notes.
export function previousName(target) {
  const tags = allTags();
  return (versionsOf(target, tags).at(-1) ?? versionsOf('production', tags).at(-1))?.name;
}

export function checkTitle(title, branch) {
  if (targetOf(branch) || goodTitle.test(title)) return 'The title is good.';
  throw new Error(
    `Start the title with a type, such as "feat: dark mode". The types are ${types.replaceAll('|', ', ')}.`,
  );
}

// ---------- Command line ----------

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const commands = {
    target: targetOf,
    version: nextVersion,
    next: nextBuild,
    claim: claimBuild,
    title: checkTitle,
  };
  const [command, ...words] = process.argv.slice(2);
  try {
    if (!Object.hasOwn(commands, command ?? ''))
      throw new Error(`Use one of these: ${Object.keys(commands).join(', ')}`);
    console.log(commands[command](...words) ?? 'none');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
```

### `tool/deliver.mjs`

One delivery. The steps have the same order as in [Steps of a delivery](#steps-of-a-delivery). To publish to another place than GitHub, change the `gh` command and push the tag yourself after the upload.

```js
// Tests, builds, names and publishes one version.
//
//   node tool/deliver.mjs              the branch and the titles decide everything
//   node tool/deliver.mjs qa           for another target
//   node tool/deliver.mjs qa 2.0.0     with a version that you choose, as an exception
//   node tool/deliver.mjs --dry-run    tests and builds, but publishes nothing
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import * as rule from './version.mjs';

const words = process.argv.slice(2);
const dryRun = words.includes('--dry-run');
const [chosen, typed] = words.filter(word => word !== '--dry-run');
const { settings, git, online } = rule;

function deliver() {
  const branch = git('branch', '--show-current');
  const target = chosen ?? rule.targetOf(branch);
  if (!target)
    throw new Error(
      `${branch} does not belong to a target. Name one, such as: node tool/deliver.mjs qa`,
    );
  if (target === 'production' && rule.targetOf(branch) !== 'production') {
    throw new Error('A production version comes only from the production branch.');
  }
  // This finds a wrong target or version before the delivery uses up a number.
  rule.nameOf(target, typed ?? '1.0.0', 1);
  if (dryRun) return publish(branch, target);

  if (git('status', '--porcelain')) throw new Error('Commit your changes first.');
  // On the Git server, a newer merge has its own delivery. A person must have the newest commit.
  if (!process.env.CI) {
    const [newest] = online('ls-remote', 'origin', `refs/heads/${branch}`).split('\t');
    if (newest !== git('rev-parse', 'HEAD'))
      throw new Error(`Your ${branch} is not the same as on the server. Pull or push first.`);
  }

  const lock = rule.closeLock(target);
  try {
    const name = rule.publishedName(target, typed);
    if (name) throw new Error(`This code is published already as ${name}.`);
    publish(branch, target);
  } finally {
    rule.openLock(lock);
  }
}

function publish(branch, target) {
  const version = typed ?? rule.nextVersion();
  const build = dryRun ? rule.nextBuild() : rule.claimBuild();
  const name = rule.nameOf(target, version, build);
  console.log(`Preparing ${name} from ${branch}, build ${build}`);

  // The test and build commands read VERSION and BUILD, and put them inside the product.
  const env = { ...process.env, VERSION: version, BUILD: String(build) };
  rmSync(settings.file, { force: true });
  execSync(settings.test, { env, stdio: 'inherit' });
  execSync(settings.build, { env, stdio: 'inherit' });
  if (!existsSync(settings.file)) throw new Error(`The build did not make ${settings.file}.`);
  if (dryRun) return console.log(`Dry run: nothing was published. The name would be ${name}.`);

  const before = rule.previousName(target);
  execFileSync(
    'gh',
    [
      'release',
      'create',
      name,
      settings.file,
      '--target',
      git('rev-parse', 'HEAD'),
      '--title',
      target === 'production' ? `${name}, build ${build}` : `${name} from ${branch}`,
      '--generate-notes',
      ...(before ? ['--notes-start-tag', before] : []),
      ...(target === 'production' ? [] : ['--prerelease']),
    ],
    { stdio: 'inherit', timeout: 10 * 60 * 1000 },
  );
  console.log(`Published ${name}`);
}

// Control-C stops the test or the build, and then this program can still open the lock.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {});
try {
  deliver();
} catch (error) {
  console.error(`Nothing was published. ${error.message}`);
  process.exitCode = 1;
}
```

### `tool/version.test.mjs`

The tests. They create Git repositories in a temporary folder, so they never touch your project or your server.

```js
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
```

### `.github/workflows/title.yml`

The title check. The word `edited` is important, because without it a corrected title is not checked again.

```yaml
name: Title

# The title of a pull request gives the next version, so a wrong title must not be merged.
on:
  pull_request:
    types: [opened, edited, reopened, synchronize]

permissions:
  contents: read

jobs:
  title:
    name: Title
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - name: Get the code
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

      - name: Read the title
        env:
          TITLE: ${{ github.event.pull_request.title }}
          BRANCH: ${{ github.head_ref }}
        run: node tool/version.mjs title "$TITLE" "$BRANCH"
```

### `.github/workflows/checks.yml`

The tests on each pull request. Replace the last two steps with the checks of your project.

```yaml
name: Checks

on:
  pull_request:

permissions:
  contents: read

jobs:
  tests:
    name: Tests
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Get the code
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

      - name: Naming rule
        run: node --test tool/version.test.mjs

      - name: Install the packages
        run: npm ci

      - name: Tests of the project
        run: npm test
```

### `.github/workflows/delivery.yml`

A delivery after each merge, with no person. Leave this file out if a person's computer builds the product. A new branch such as `qa/december` also starts it.

```yaml
name: Delivery

# A merge into the branch of a target starts this. Add a line here for each new target.
on:
  push:
    branches:
      - develop
      - master
      - 'qa/**'
      - 'uat/**'
      - 'pre-release/**'

jobs:
  delivery:
    name: Delivery
    runs-on: ubuntu-latest
    timeout-minutes: 30
    permissions:
      contents: write
    steps:
      - name: Get the code with the whole history
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0

      - name: Install the packages
        run: npm ci

      - name: Test, build, name and publish
        run: node tool/deliver.mjs
        env:
          GH_TOKEN: ${{ github.token }}
```

### `tool/after-pull.mjs`

A delivery after each pull, for a product that only a person's computer can build. Each person turns it on for their own copy, so nobody publishes by surprise.

```js
// Delivers after a pull. It does nothing until a person turns it on for their own copy:
//   git config delivery.afterPull true
import { spawnSync } from 'node:child_process';

const git = (...words) => spawnSync('git', words, { encoding: 'utf8' }).stdout.trim();

if (git('config', '--type=bool', 'delivery.afterPull') === 'true') {
  // A merge that you make on this computer is not on the server yet, so it is not a pull.
  const pulled = git('rev-parse', 'HEAD') === git('rev-parse', '@{upstream}');
  const target = spawnSync('node', ['tool/version.mjs', 'target', git('branch', '--show-current')], {
    encoding: 'utf8',
  }).stdout.trim();
  if (pulled && target && target !== 'none') {
    // Git gives a hook its own GIT_ variables, and they confuse other tools.
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
    );
    process.exitCode = spawnSync('node', ['tool/deliver.mjs'], { env, stdio: 'inherit' }).status ?? 1;
  }
}
```

### `lefthook.yml`

The hook that starts the file above. [Lefthook](https://lefthook.dev) runs commands at Git steps, and `lefthook install` turns it on.

```yaml
post-merge:
  jobs:
    - name: delivery
      run: node tool/after-pull.mjs
      fail_text: Nothing was published. Run node tool/deliver.mjs to try again.
```

To turn the hook on for your copy of the project, run:

```sh
lefthook install
git config delivery.afterPull true
```

## How it works inside

Read this only if you change the code or write it again in another language.

### Steps of a delivery

The order matters.

1. Find the target from the branch. Stop if the branch has none and nobody named one.
2. Stop if there are changes that are not committed, or if the server has newer commits on this branch.
3. Close the lock for this commit and target. Stop if it is closed already.
4. Stop if this commit has a version for this target. Show its name.
5. Work out the version.
6. Claim the build number.
7. Test, and build with the version and the build number inside.
8. Publish under the name, and create the tag on the commit that you built.
9. Open the lock. Do this also after a failure.

### Work out the version

1. Read all tags from the server. Do not trust the tags on the computer, because they can be old.
2. Find the highest tag with only a version, such as `v1.3.0`. Compare the numbers, not the text, because 1.10.0 is higher than 1.9.0.
3. Read all commits that are in the current branch but not in that tag: `git log v1.3.0..HEAD`.
4. For a normal commit, read the first line. For a merge commit from GitHub, read the first line of the body, because GitHub puts the title there.
5. Take the largest step. A body line that starts with `BREAKING CHANGE: ` counts the same as `!`.

This needs the whole Git history. In GitHub Actions, use `fetch-depth: 0`. Stop if the copy has only a part of the history.

### Claim a build number

A tag such as `build/7` is the claim. Git creates a tag only if it does not exist, so two computers can never both create it.

1. Find the highest build number in all tags on the server.
2. Create an annotated tag for the next number, with random text in its message. Push it.
3. If the push is refused because the tag exists, try the next number.
4. If the push fails for another reason, stop.

The random text is necessary. If two people push a tag that is exactly equal, Git reports success to both of them.

Never delete a `build/...` tag. It is the memory of the count.

### Close the lock

The lock works like the claim. It is a ref on the server with the name `refs/deliveries/TARGET/COMMIT`, and it also contains random text.

To open it, delete it only if it is still your own: `git push --force-with-lease=REF:OBJECT origin :REF`. If a computer stops in the middle, the lock stays closed. The message of the next delivery must then show the command that opens it.

### Problems to avoid

The lab found these problems in tests, in real deliveries or in research.

| Problem | Cause | What to do |
|---|---|---|
| Two people get the same build number | The script reads the highest number and adds one, but reserves nothing | Claim the number on the server |
| The same merge is published twice | GitHub creates the tag of a release only after the upload | Close a lock before the build |
| A push waits forever | The connection died, and Git has no time limit | Stop each network step after 30 seconds and try three times |
| A lost answer looks like a failure | The server created the ref, but the answer never arrived | After a failed push, read the ref and compare it with your own |
| A hook runs the tests again for each claim | The push hook runs on every push | Skip the hook for the claim and the lock, because they send no code |
| Git commands in a hook use the wrong repo | Git gives a hook its own `GIT_...` variables | Remove those variables before the hook starts other tools |

## What is tested

The [Flutter CI/CD lab](https://github.com/Porchhenng/flutter-cicd-lab) uses these rules and the `.mjs` files of this document for an iPhone app that is built on a Mac. It published real versions for dev, qa, uat and production with an earlier version of the program.

The tests of the current program pass on a Mac with a Git server in a local folder, and a dry run built the app. These parts are not tested yet:

- A real published version with the current program
- `checks.yml` and `delivery.yml` as shown here, so also a delivery that starts from the merge itself
- A real project that is not a mobile app
- Windows

This standard does not cover the upload to an app store. A store can refuse a build number that is lower than the last one it received.
