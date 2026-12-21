import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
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

const directory = mkdtempSync(join(tmpdir(), 'uitheme-vue-package-'));

try {
  mkdirSync(join(directory, 'node_modules'));
  installPacked(resolve(packageRoot, '../core'), directory, '@ui-theme/core');
  installPacked(packageRoot, directory, '@ui-theme/vue');

  for (const name of ['vue', 'nuxt']) {
    symlinkSync(
      realpathSync(resolve(packageRoot, 'node_modules', name)),
      join(directory, 'node_modules', name)
    );
  }

  writeFileSync(
    join(directory, 'vue.mjs'),
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createSSRApp, h } from 'vue';
    import { renderToString } from 'vue/server-renderer';
    import { createUITheme, useUITheme, UIThemeProvider, preloadThemeLogo } from '@ui-theme/vue';
    import { getThemeScript } from '@ui-theme/vue/bootstrap';
    import * as core from '@ui-theme/core';
    const require = createRequire(import.meta.url);
    for (const subpath of ['@ui-theme/vue', '@ui-theme/vue/bootstrap']) {
      const esm = Object.keys(await import(subpath)).filter((key) => key !== 'default').sort();
      const cjs = Object.keys(require(subpath)).filter((key) => key !== '__esModule').sort();
      assert.deepEqual(cjs, esm, subpath);
    }
    assert.equal(preloadThemeLogo, core.preloadThemeLogo);
    assert.equal(require('@ui-theme/vue').preloadThemeLogo, require('@ui-theme/core').preloadThemeLogo);
    async function render(theme, color) {
      const app = createSSRApp({ setup() { const state = useUITheme(); return () => h('span', state.theme.value + '/' + state.colorTheme.value); } });
      app.use(createUITheme({ defaultTheme: theme, defaultColorTheme: color, colorThemes: ['default', 'rose'] }));
      return renderToString(app);
    }
    assert.deepEqual(await Promise.all([render('dark', 'rose'), render('light', 'default')]), ['<span>dark/rose</span>', '<span>light/default</span>']);
    assert.ok(UIThemeProvider);
    assert.equal(typeof getThemeScript, 'function');
    const nuxt = await import('@ui-theme/vue/nuxt');
    assert.equal(typeof nuxt.default, 'function');
    assert.equal((await nuxt.default.getMeta()).name, '@ui-theme/vue');
    assert.throws(() => require.resolve('@ui-theme/vue/nuxt'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  `
  );
  execFileSync(process.execPath, [join(directory, 'vue.mjs')], {
    stdio: 'inherit',
  });
  console.log(
    'Packed @ui-theme/vue, Vue SSR, and Nuxt module consumers passed.'
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
