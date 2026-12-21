import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installPacked } from '../../../scripts/pack-workspace-package.mjs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));

const coreRoot = resolve(packageRoot, '../core');

const directory = mkdtempSync(join(tmpdir(), 'uitheme-react-package-'));

const subpaths = [
  '@ui-theme/react',
  '@ui-theme/react/next',
  '@ui-theme/react/next/server',
  '@ui-theme/react/tanstack',
];

const run = (name, source, cwd) => {
  writeFileSync(join(cwd, `${name}.mjs`), source);
  execFileSync(process.execPath, [join(cwd, `${name}.mjs`)], {
    stdio: 'inherit',
  });
};

const install = (consumer) => {
  installPacked(coreRoot, consumer, '@ui-theme/core');

  return installPacked(packageRoot, consumer, '@ui-theme/react');
};

try {
  mkdirSync(join(directory, 'node_modules'));
  const packed = install(directory);

  const manifest = JSON.parse(
    readFileSync(join(packed, 'package.json'), 'utf8')
  );

  const { version } = JSON.parse(
    readFileSync(join(coreRoot, 'package.json'), 'utf8')
  );

  assert.equal(manifest.peerDependencies['@ui-theme/core'], `^${version}`);
  assert.equal(manifest.dependencies, undefined);

  for (const name of ['react', 'react-dom']) {
    symlinkSync(
      realpathSync(resolve(packageRoot, 'node_modules', name)),
      join(directory, 'node_modules', name)
    );
  }

  run(
    'react',
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createElement } from 'react';
    import { renderToString } from 'react-dom/server';
    import { UIThemeProvider, useUITheme, preloadThemeLogo } from '@ui-theme/react';
    import { NextUIThemeProvider } from '@ui-theme/react/next';
    import { getThemeScript } from '@ui-theme/react/next/server';
    import { buildServerThemeData } from '@ui-theme/react/tanstack';
    import * as core from '@ui-theme/core';
    const require = createRequire(import.meta.url);
    for (const subpath of ${JSON.stringify(subpaths)}) {
      const esm = Object.keys(await import(subpath)).filter((key) => key !== 'default').sort();
      const cjs = Object.keys(require(subpath)).filter((key) => key !== '__esModule').sort();
      assert.deepEqual(cjs, esm, subpath);
    }
    assert.equal(preloadThemeLogo, core.preloadThemeLogo);
    assert.equal(typeof NextUIThemeProvider, 'function');
    assert.ok(getThemeScript({ defaultTheme: 'dark' }).includes('dark'));
    assert.equal(buildServerThemeData('dark', 'ocean').theme, 'dark');
    assert.ok(renderToString(createElement(UIThemeProvider, { defaultTheme: 'dark' }, createElement('span', null, 'content'))).includes('content'));
    assert.equal(typeof useUITheme, 'function');
  `,
    directory
  );

  const react18 = join(directory, 'react-18');
  mkdirSync(join(react18, 'node_modules'), { recursive: true });
  writeFileSync(join(react18, 'package.json'), '{"private":true}');
  execFileSync(
    'npm',
    [
      'install',
      '--no-save',
      '--no-package-lock',
      '--no-audit',
      '--no-fund',
      '--silent',
      'react@18.0.0',
      'react-dom@18.0.0',
    ],
    { stdio: 'inherit', cwd: react18 }
  );
  install(react18);
  run(
    'react-18',
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createElement, version } from 'react';
    import { renderToString } from 'react-dom/server';
    import { UIThemeProvider } from '@ui-theme/react';
    const require = createRequire(import.meta.url);
    assert.match(version, /^18\\.0\\.0-/);
    for (const subpath of ${JSON.stringify(subpaths)}) {
      await import(subpath);
      require(subpath);
    }
    assert.ok(renderToString(createElement(UIThemeProvider, { defaultTheme: 'dark', globalClassName: 'is-dark', colorThemePrefix: 'palette-' }, createElement('span', null, 'content'))).includes('content'));
  `,
    react18
  );
  console.log(
    'Packed @ui-theme/react import, require, and React 18.0 consumers passed.'
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
