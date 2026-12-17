import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]
  );

// longest first, so @ui-theme/react/next does not become uitheme-web/react/next
const names = [
  ['@ui-theme/react/next/server', 'uitheme-web/next/server'],
  ['@ui-theme/react/tanstack', 'uitheme-web/tanstack'],
  ['@ui-theme/react/next', 'uitheme-web/next'],
  ['@ui-theme/react', 'uitheme-web/react'],
  ['@ui-theme/vue/bootstrap', 'uitheme-web/vue/bootstrap'],
  ['@ui-theme/vue/nuxt', 'uitheme-web/nuxt'],
  ['@ui-theme/vue', 'uitheme-web/vue'],
  ['@ui-theme/core/vite', 'uitheme-web/vite'],
  ['@ui-theme/core', 'uitheme-web/core'],
];

// the vue entries import the shared controller from uitheme-web/core, as in 2.3.0
for (const file of files('dist')) {
  const source = readFileSync(file, 'utf8');

  const next = names.reduce(
    (text, [from, to]) => text.replaceAll(from, to),
    source
  );

  if (next !== source) writeFileSync(file, next);
  assert.ok(!next.includes('@ui-theme/'), `${file} still names @ui-theme/*`);
}
