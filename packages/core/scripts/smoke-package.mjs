import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installPacked } from '../../../scripts/pack-workspace-package.mjs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));

const directory = mkdtempSync(join(tmpdir(), 'uitheme-core-package-'));

try {
  mkdirSync(join(directory, 'node_modules'));
  installPacked(packageRoot, directory, '@ui-theme/core');
  writeFileSync(
    join(directory, 'core.mjs'),
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createThemeController, getThemeScript, runThemeTransition } from '@ui-theme/core';
    import { getThemeScript as serverThemeScript, resolveThemeForServer } from '@ui-theme/core/server';
    import { themeScript } from '@ui-theme/core/vite';
    const require = createRequire(import.meta.url);
    for (const subpath of ['@ui-theme/core', '@ui-theme/core/server', '@ui-theme/core/vite', '@ui-theme/core/internal']) {
      const esm = Object.keys(await import(subpath)).filter((key) => key !== 'default').sort();
      const cjs = Object.keys(require(subpath)).filter((key) => key !== '__esModule').sort();
      assert.deepEqual(cjs, esm, subpath);
    }
    assert.equal(resolveThemeForServer('dark'), 'dark');
    assert.ok(getThemeScript({ colorThemes: ['default', 'ocean'] }).includes('theme-'));
    assert.ok(!serverThemeScript({ colorThemes: ['</script>'], defaultColorTheme: '</script>' }).includes('</script>'));
    assert.equal(themeScript({ nonce: 'abc' }).transformIndexHtml.handler()[0].attrs.nonce, 'abc');
    assert.equal(require('@ui-theme/core/vite').themeScript().transformIndexHtml.handler()[0].injectTo, 'head-prepend');
    const controller = createThemeController({ defaultTheme: 'dark' });
    assert.equal(controller.getServerSnapshot().theme, 'dark');
    assert.equal(typeof runThemeTransition, 'function');
    controller.dispose();
  `
  );
  execFileSync(
    process.execPath,
    ['--conditions=react-server', join(directory, 'core.mjs')],
    { stdio: 'inherit' }
  );
  console.log('Packed @ui-theme/core import and require consumers passed.');
} finally {
  rmSync(directory, { recursive: true, force: true });
}
