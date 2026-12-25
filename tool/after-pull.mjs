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
