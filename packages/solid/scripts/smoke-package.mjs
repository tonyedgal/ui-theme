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
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installPacked } from '../../../scripts/pack-workspace-package.mjs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));

const directory = mkdtempSync(join(tmpdir(), 'uitheme-solid-package-'));

try {
  mkdirSync(join(directory, 'node_modules'));
  installPacked(resolve(packageRoot, '../core'), directory, '@ui-theme/core');

  const packed = installPacked(packageRoot, directory, '@ui-theme/solid');

  const manifest = JSON.parse(
    readFileSync(join(packed, 'package.json'), 'utf8')
  );

  assert.equal(manifest.dependencies, undefined);

  for (const name of ['solid-js', '@solidjs/web']) {
    mkdirSync(dirname(join(directory, 'node_modules', name)), {
      recursive: true,
    });
    symlinkSync(
      realpathSync(resolve(packageRoot, 'node_modules', name)),
      join(directory, 'node_modules', name)
    );
  }

  writeFileSync(
    join(directory, 'solid.mjs'),
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createComponent } from 'solid-js';
    import { renderToString } from '@solidjs/web';
    import { getThemeScript, preloadThemeLogo, UIThemeProvider, useUITheme } from '@ui-theme/solid';
    import * as core from '@ui-theme/core';
    const require = createRequire(import.meta.url);
    const Child = () => { const state = useUITheme(); return state.theme + '/' + state.colorTheme + '/' + state.mounted; };
    const html = (theme, color) => renderToString(() => createComponent(UIThemeProvider, { defaultTheme: theme, defaultColorTheme: color, colorThemes: ['default', 'rose'], get children() { return createComponent(Child, {}); } })).replace(/<!--.*?-->/g, '');
    assert.deepEqual([html('dark', 'rose'), html('light', 'default')], ['dark/rose/false', 'light/default/false']);
    assert.throws(() => renderToString(() => createComponent(Child, {})), /requires <UIThemeProvider>/);
    assert.equal(typeof getThemeScript, 'function');
    assert.equal(preloadThemeLogo, core.preloadThemeLogo);
    assert.throws(() => require.resolve('@ui-theme/solid'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  `
  );
  execFileSync(process.execPath, [join(directory, 'solid.mjs')], {
    stdio: 'inherit',
  });
  console.log('Packed @ui-theme/solid and Solid SSR consumers passed.');
} finally {
  rmSync(directory, { recursive: true, force: true });
}
