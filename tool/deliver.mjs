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
