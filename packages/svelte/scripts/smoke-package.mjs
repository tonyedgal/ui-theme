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

const directory = mkdtempSync(join(tmpdir(), 'uitheme-svelte-package-'));

try {
  mkdirSync(join(directory, 'node_modules'));
  installPacked(resolve(packageRoot, '../core'), directory, '@ui-theme/core');

  const packed = installPacked(packageRoot, directory, '@ui-theme/svelte');

  const manifest = JSON.parse(
    readFileSync(join(packed, 'package.json'), 'utf8')
  );

  assert.equal(manifest.dependencies, undefined);
  symlinkSync(
    realpathSync(resolve(packageRoot, 'node_modules/svelte')),
    join(directory, 'node_modules/svelte')
  );
  writeFileSync(
    join(directory, 'svelte.mjs'),
    `
    import assert from 'node:assert/strict';
    import { writeFileSync } from 'node:fs';
    import { createRequire } from 'node:module';
    import { compile } from 'svelte/compiler';
    import { render } from 'svelte/server';
    import { getThemeScript, provideUITheme, preloadThemeLogo } from '@ui-theme/svelte';
    import { cookieStorage, readUITheme, uiThemeHandle } from '@ui-theme/svelte/sveltekit';
    import * as core from '@ui-theme/core';
    const require = createRequire(import.meta.url);
    const component = (name, source) => writeFileSync(new URL(name, import.meta.url), compile(source, { generate: 'server', name: 'C' }).js.code);
    component('child.js', '<script>import { useUITheme } from "@ui-theme/svelte"; const state = useUITheme();</script><span>{state.theme}/{state.colorTheme}/{state.mounted}</span>');
    component('root.js', '<script>import { provideUITheme } from "@ui-theme/svelte"; import Child from "./child.js"; let { theme, color } = $props(); provideUITheme(() => ({ defaultTheme: theme, defaultColorTheme: color, colorThemes: ["default", "rose"] }));</script><Child />');
    const Root = (await import('./root.js')).default;
    const html = (theme, color) => render(Root, { props: { theme, color } }).body.replace(/<!--.*?-->/g, '');
    assert.deepEqual([html('dark', 'rose'), html('light', 'default')], ['<span>dark/rose/false</span>', '<span>light/default/false</span>']);
    assert.equal(typeof provideUITheme, 'function');
    assert.equal(typeof getThemeScript, 'function');
    assert.equal(preloadThemeLogo, core.preloadThemeLogo);
    assert.throws(() => require.resolve('@ui-theme/svelte'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.throws(() => require.resolve('@ui-theme/svelte/sveltekit'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    const cookies = { get: (name) => ({ theme: 'dark', 'color-theme': 'rose' })[name] };
    assert.deepEqual(readUITheme(cookies, { colorThemes: ['default', 'rose'] }), { colorThemes: ['default', 'rose'], defaultTheme: 'dark', defaultColorTheme: 'rose' });
    assert.equal(readUITheme({ get: () => 'blue' }).defaultTheme, 'system');
    const page = await uiThemeHandle({ colorThemes: ['default', 'rose'] })({
      event: { cookies },
      resolve: async (event, options) => options.transformPageChunk({ html: '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body></body></html>', done: true }),
    });
    assert.ok(page.includes('<html class="dark theme-rose" lang="en">'));
    const merged = await uiThemeHandle()({ event: { cookies: { get: () => undefined } }, resolve: async (event, options) => options.transformPageChunk({ html: '<html class="app"><head>', done: false }) });
    assert.ok(merged.startsWith('<html class="app theme-default"><head><script>'));
    const placed = await uiThemeHandle()({ event: { cookies }, resolve: async (event, options) => options.transformPageChunk({ html: '<html><head><script nonce="abc">%uitheme.script%</script>', done: false }) });
    assert.ok(placed.startsWith('<html class="dark theme-default"><head><script nonce="abc">(function(){'));
    assert.equal(placed.match(/<script/g).length, 1);
    assert.ok(page.includes('<head><script>(function(){'));
    assert.equal(cookieStorage.getItem('theme'), null);
  `
  );
  execFileSync(process.execPath, [join(directory, 'svelte.mjs')], {
    stdio: 'inherit',
  });
  console.log(
    'Packed @ui-theme/svelte, Svelte SSR, and SvelteKit handle consumers passed.'
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
