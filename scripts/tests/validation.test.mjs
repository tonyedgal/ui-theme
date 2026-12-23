import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { selectChecks } from '../validation-plan.mjs';
import { selectReleaseVersion } from '../release-version.mjs';

test('native changes do not select browser suites', () => {
  const plan = selectChecks(['packages/react-native/src/provider.tsx']);
  assert.deepEqual(plan.packages, ['@ui-theme/react-native']);
  assert.deepEqual(plan.browsers, []);
});

test('shared core changes protect every binding and the website', () => {
  const plan = selectChecks(['packages/core/src/animations.ts']);
  assert.deepEqual(plan.packages, [
    '@ui-theme/angular',
    '@ui-theme/core',
    '@ui-theme/react',
    '@ui-theme/solid',
    '@ui-theme/svelte',
    '@ui-theme/vue',
    'uitheme-web',
  ]);
  assert.deepEqual(plan.browsers, [
    'angular',
    'react',
    'solid',
    'svelte',
    'vue',
    'website',
  ]);
  assert.deepEqual(plan.consumers, [
    'angular',
    'registry',
    'solid',
    'svelte',
    'vue',
  ]);
  assert.equal(plan.website, true);
});

test('Svelte sources select the Svelte package, consumers, and website', () => {
  const plan = selectChecks(['packages/svelte/src/sveltekit.ts']);
  assert.deepEqual(plan.packages, ['@ui-theme/svelte']);
  assert.deepEqual(plan.browsers, ['svelte', 'website']);
  assert.deepEqual(plan.consumers, ['registry', 'svelte']);
  assert.equal(plan.website, true);
});

test('React sources also rebuild the compatibility package', () => {
  const plan = selectChecks(['packages/react/src/hooks/use-theme.ts']);
  assert.deepEqual(plan.packages, ['@ui-theme/react', 'uitheme-web']);
  assert.deepEqual(plan.browsers, ['react', 'website']);
});

test('Vue browser fixtures select the Vue browser suite', () => {
  const plan = selectChecks([
    'packages/vue/tests/vue-browser/fixtures/shared/ThemeHarness.vue',
  ]);

  assert.deepEqual(plan.packages, ['@ui-theme/vue']);
  assert.deepEqual(plan.browsers, ['vue']);
});

test('Solid sources select the Solid package, consumers, and website', () => {
  const plan = selectChecks(['packages/solid/src/context.ts']);
  assert.deepEqual(plan.packages, ['@ui-theme/solid']);
  assert.deepEqual(plan.browsers, ['solid', 'website']);
  assert.deepEqual(plan.consumers, ['registry', 'solid']);
  assert.equal(plan.website, true);
});

test('Angular sources select the Angular package, consumers, and website', () => {
  const plan = selectChecks(['packages/angular/src/ssr.ts']);
  assert.deepEqual(plan.packages, ['@ui-theme/angular']);
  assert.deepEqual(plan.browsers, ['angular', 'website']);
  assert.deepEqual(plan.consumers, ['angular', 'registry']);
  assert.equal(plan.website, true);
});

test('CI global changes protect products without running browsers', () => {
  const plan = selectChecks(['pnpm-lock.yaml'], { ci: true });
  assert.equal(plan.packages.length, 10);
  assert.equal(plan.website, true);
  assert.deepEqual(plan.browsers, []);
});

test('documentation does not select product builds', () => {
  const plan = selectChecks(['docs/ci.md', 'README.md']);
  assert.deepEqual(plan.packages, []);
  assert.equal(plan.website, false);
});

test('Nuxt public configuration selects the independent consumer', () => {
  const plan = selectChecks(['packages/vue/src/nuxt-module.ts']);
  assert.deepEqual(plan.consumers, ['registry', 'vue']);
  assert.ok(plan.browsers.includes('vue'));
});

test('unknown runtime paths fail conservatively to full local validation', () => {
  const plan = selectChecks(['new-runtime/bridge.ts']);
  assert.equal(plan.packages.length, 10);
  assert.equal(plan.consumers.length, 6);
});

test('website content selects its production browser smoke', () => {
  const plan = selectChecks(['apps/ui-theme-web/content/docs/index.mdx']);
  assert.equal(plan.website, true);
  assert.deepEqual(plan.browsers, ['website']);
});

test('staged snapshots reject broken staged code despite an unstaged repair', () => {
  snapshotCheck('broken', 'repaired', false);
});

test('staged snapshots ignore unstaged breakage and preserve the index', () => {
  snapshotCheck('repaired', 'broken', true);
});

function snapshotCheck(staged, working, passes) {
  const root = mkdtempSync(join(tmpdir(), 'uitheme-hook-test-'));

  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

  try {
    git('init', '-q');
    git('config', 'user.name', 'Validation test');
    git('config', 'user.email', 'validation@example.invalid');
    mkdirSync(join(root, 'scripts'), { recursive: true });

    for (const file of [
      'validation-plan.mjs',
      'validate.mjs',
      'test-staged.mjs',
    ]) {
      copyFileSync(resolve('scripts', file), join(root, 'scripts', file));
    }

    mkdirSync(join(root, 'packages/react-native/src'), { recursive: true });
    writeFileSync(join(root, 'package.json'), '{"private":true}');
    writeFileSync(join(root, 'pnpm-lock.yaml'), 'test lock');
    writeFileSync(join(root, 'packages/react-native/src/provider.tsx'), 'base');
    git('add', '.');
    git('commit', '-qm', 'fixture');
    const source = join(root, 'packages/react-native/src/provider.tsx');
    writeFileSync(source, staged);
    git('add', 'packages/react-native/src/provider.tsx');
    writeFileSync(source, working);
    const tree = git('write-tree');
    const bin = join(root, 'test-bin');
    mkdirSync(bin);
    const output = join(root, 'github-output.txt');
    writeFileSync(output, 'release=true\n');
    writeFileSync(
      join(bin, 'pnpm'),
      `#!/bin/sh\nif [ "$1" = install ]; then exit 0; fi\nif [ "$(cat packages/react-native/src/provider.tsx)" = broken ]; then exit 17; fi\nexit 0\n`,
      { mode: 0o755 }
    );

    const result = spawnSync(process.execPath, ['scripts/test-staged.mjs'], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_OUTPUT: output,
        PATH: `${bin}:${process.env.PATH}`,
      },
    });

    assert.equal(result.status === 0, passes, result.stdout + result.stderr);
    assert.equal(readFileSync(output, 'utf8'), 'release=true\n');
    assert.equal(readFileSync(source, 'utf8'), working);
    assert.equal(git('write-tree'), tree);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('registry source protects schema, installer and website in CI', () => {
  const plan = selectChecks(
    ['packages/ui-theme-registry/src/templates/vue/reka/theme-toggle.vue'],
    { ci: true }
  );

  assert.deepEqual(plan.packages, ['@ui-theme/cli', '@ui-theme/registry']);
  assert.equal(plan.website, true);
  assert.deepEqual(plan.browsers, []);
});

test('CLI source protects installer without rebuilding mobile or website', () => {
  const plan = selectChecks(['packages/ui-theme-cli/src/registry.ts'], {
    ci: true,
  });

  assert.deepEqual(plan.packages, ['@ui-theme/cli']);
  assert.equal(plan.website, false);
});

test('registry variants and CLI changes select the emitted consumer locally', () => {
  for (const path of [
    'packages/ui-theme-registry/src/build.ts',
    'packages/ui-theme-cli/src/install/index.ts',
  ]) {
    assert.ok(selectChecks([path]).consumers.includes('registry'));
    assert.deepEqual(selectChecks([path], { ci: true }).consumers, []);
  }
});

test('release consumers use related changesets and retain current versions after release', () => {
  assert.equal(
    selectReleaseVersion('uitheme-web', '1.2.0', [
      { name: 'uitheme-web', type: 'major', newVersion: '2.0.0' },
    ]),
    '2.0.0'
  );
  assert.equal(selectReleaseVersion('uitheme-web', '2.0.1', []), '2.0.1');
  assert.equal(
    selectReleaseVersion('uitheme-web', '2.0.1', [
      { name: '@ui-theme/react-native', type: 'major', newVersion: '2.0.0' },
    ]),
    '2.0.1'
  );
  assert.equal(
    selectReleaseVersion('uitheme-web', '2.0.1', [
      { name: 'uitheme-web', type: 'none', newVersion: '9.0.0' },
    ]),
    '2.0.1'
  );
  assert.throws(
    () =>
      selectReleaseVersion('uitheme-web', '2.0.1', [
        { name: 'uitheme-web', type: 'minor' },
      ]),
    /version/i
  );
});
