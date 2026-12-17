import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));

const directory = mkdtempSync(join(tmpdir(), 'uitheme-v2-package-'));

const run = (name, source, flags = [], cwd = directory) => {
  const file = join(cwd, `${name}.mjs`);
  writeFileSync(file, source);
  execFileSync(process.execPath, [...flags, file], { stdio: 'inherit' });
};

try {
  execFileSync('pnpm', ['pack', '--pack-destination', directory], {
    stdio: 'pipe',
    cwd: packageRoot,
  });
  const archive = readdirSync(directory).find((file) => file.endsWith('.tgz'));
  assert.ok(archive);
  execFileSync('tar', ['-xzf', join(directory, archive), '-C', directory]);
  mkdirSync(join(directory, 'node_modules'));
  symlinkSync(
    join(directory, 'package'),
    join(directory, 'node_modules/uitheme-web')
  );
  run(
    'core-only',
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createThemeController } from 'uitheme-web';
    import { runThemeTransition } from 'uitheme-web/core';
    import { getThemeScript } from 'uitheme-web/next/server';
    import { getThemeScript as coreThemeScript } from 'uitheme-web/core';
    import { themeScript } from 'uitheme-web/vite';
    const require = createRequire(import.meta.url);
    assert.ok(coreThemeScript({ colorThemes: ['default', 'ocean'] }).includes('theme-'));
    assert.equal(require('uitheme-web/vite').themeScript().transformIndexHtml.handler()[0].injectTo, 'head-prepend');
    assert.equal(themeScript({ nonce: 'abc' }).transformIndexHtml.handler()[0].attrs.nonce, 'abc');
    const controller = createThemeController({ defaultTheme: 'dark' });
    assert.equal(controller.getServerSnapshot().theme, 'dark');
    assert.equal(typeof runThemeTransition, 'function');
    assert.ok(!getThemeScript({colorThemes:['</script>'],defaultColorTheme:'</script>'}).includes('</script>'));
    assert.equal(typeof require('uitheme-web/core').createThemeController, 'function');
    controller.dispose();
  `,
    ['--conditions=react-server']
  );

  for (const name of ['react', 'react-dom']) {
    symlinkSync(
      realpathSync(resolve(packageRoot, 'node_modules', name)),
      join(directory, 'node_modules', name)
    );
  }

  run(
    'react-only',
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createElement } from 'react';
    import { renderToString } from 'react-dom/server';
    import { UIThemeProvider, useUITheme } from 'uitheme-web/react';
    import { NextUIThemeProvider } from 'uitheme-web/next';
    const require = createRequire(import.meta.url);
    assert.equal(typeof require('uitheme-web/react').useTheme, 'function');
    assert.equal(typeof NextUIThemeProvider, 'function');
    assert.equal('UIThemeSelector' in await import('uitheme-web/react'), false);
    assert.ok(renderToString(createElement(UIThemeProvider, {defaultTheme:'dark'}, createElement('span', null, 'content'))).includes('content'));
    assert.equal(typeof useUITheme, 'function');
  `
  );
  rmSync(join(directory, 'node_modules/react'));
  rmSync(join(directory, 'node_modules/react-dom'));
  symlinkSync(
    realpathSync(resolve(packageRoot, 'node_modules/vue')),
    join(directory, 'node_modules/vue')
  );
  run(
    'vue-only',
    `
    import assert from 'node:assert/strict';
    import { createSSRApp, h } from 'vue';
    import { renderToString } from 'vue/server-renderer';
    import { createUITheme, useUITheme, UIThemeProvider } from 'uitheme-web/vue';
    import { getThemeScript } from 'uitheme-web/vue/bootstrap';
    async function render(theme, color) {
      const app = createSSRApp({ setup() { const state=useUITheme(); return () => h('span', state.theme.value+'/'+state.colorTheme.value); } });
      app.use(createUITheme({defaultTheme:theme,defaultColorTheme:color,colorThemes:['default','rose']}));
      return renderToString(app);
    }
    assert.deepEqual(await Promise.all([render('dark','rose'),render('light','default')]),['<span>dark/rose</span>','<span>light/default</span>']);
    assert.ok(UIThemeProvider);
    assert.equal(typeof getThemeScript, 'function');
  `
  );

  for (const name of ['react', 'react-dom', 'nuxt']) {
    symlinkSync(
      realpathSync(resolve(packageRoot, 'node_modules', name)),
      join(directory, 'node_modules', name)
    );
  }

  run(
    'all-subpaths',
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    const require = createRequire(import.meta.url);
    const subpaths = ['uitheme-web', 'uitheme-web/core', 'uitheme-web/react', 'uitheme-web/next', 'uitheme-web/next/server', 'uitheme-web/tanstack', 'uitheme-web/vue', 'uitheme-web/vue/bootstrap', 'uitheme-web/vite'];
    for (const subpath of subpaths) {
      const esm = await import(subpath);
      const cjs = require(subpath);
      assert.deepEqual(Object.keys(cjs).filter((key) => key !== 'default' && key !== '__esModule').sort(), Object.keys(esm).filter((key) => key !== 'default').sort(), subpath);
    }
    const nuxt = await import('uitheme-web/nuxt');
    assert.equal(typeof nuxt.default, 'function');
    assert.equal((await nuxt.default.getMeta()).name, 'uitheme-web');
    assert.throws(() => require.resolve('uitheme-web/nuxt'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    const core = { esm: await import('uitheme-web/core'), cjs: require('uitheme-web/core') };
    const vue = { esm: await import('uitheme-web/vue'), cjs: require('uitheme-web/vue') };
    assert.equal(vue.esm.preloadThemeLogo, core.esm.preloadThemeLogo);
    assert.equal(vue.cjs.preloadThemeLogo, core.cjs.preloadThemeLogo);
    assert.notEqual(core.esm.preloadThemeLogo, core.cjs.preloadThemeLogo);
  `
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
  cpSync(
    join(directory, 'package'),
    join(react18, 'node_modules/uitheme-web'),
    {
      recursive: true,
    }
  );
  run(
    'react-18',
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createElement, version } from 'react';
    import { renderToString } from 'react-dom/server';
    import { UIThemeProvider } from 'uitheme-web/react';
    const require = createRequire(import.meta.url);
    assert.match(version, /^18\\.0\\.0-/);
    for (const subpath of ['uitheme-web', 'uitheme-web/core', 'uitheme-web/react', 'uitheme-web/next', 'uitheme-web/next/server', 'uitheme-web/tanstack', 'uitheme-web/vite']) {
      await import(subpath);
      require(subpath);
    }
    assert.ok(renderToString(createElement(UIThemeProvider, {defaultTheme:'dark', globalClassName:'is-dark', colorThemePrefix:'palette-'}, createElement('span', null, 'content'))).includes('content'));
  `,
    [],
    react18
  );
  console.log(
    'Packed core, React-only, Vue-only, all-subpath, and React 18.0 require and import consumers passed.'
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
