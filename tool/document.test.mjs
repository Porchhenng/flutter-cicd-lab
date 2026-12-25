// The standard shows the source code of these files. This test fails when the document and a file differ.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const read = file => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
const standard = read('docs/version-standard.md');

for (const file of [
  'tool/version.mjs',
  'tool/deliver.mjs',
  'tool/version.test.mjs',
  'tool/after-pull.mjs',
  '.github/workflows/title.yml',
]) {
  test(`the standard shows the real ${file}`, () => {
    const section = standard.split(`\n### \`${file}\`\n`)[1] ?? '';
    const code = section.match(/^```\w+\n(.*?)^```$/ms)?.[1];
    assert.equal(code, read(file));
  });
}
