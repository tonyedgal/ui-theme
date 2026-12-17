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

const directory = mkdtempSync(join(tmpdir(), 'uitheme-angular-package-'));

try {
  mkdirSync(join(directory, 'node_modules'));
  installPacked(resolve(packageRoot, '../core'), directory, '@ui-theme/core');

  const packed = installPacked(packageRoot, directory, '@ui-theme/angular');

  const manifest = JSON.parse(
    readFileSync(join(packed, 'package.json'), 'utf8')
  );

  assert.equal(manifest.dependencies, undefined);

  for (const name of ['@angular/core', 'rxjs']) {
    mkdirSync(dirname(join(directory, 'node_modules', name)), {
      recursive: true,
    });
    symlinkSync(
      realpathSync(resolve(packageRoot, 'node_modules', name)),
      join(directory, 'node_modules', name)
    );
  }

  writeFileSync(
    join(directory, 'angular.mjs'),
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { getThemeScript, injectUITheme, preloadThemeLogo, provideUITheme } from '@ui-theme/angular';
    import { cookieStorage, readUITheme, withUITheme } from '@ui-theme/angular/ssr';
    import * as core from '@ui-theme/core';
    const require = createRequire(import.meta.url);
    assert.equal(typeof provideUITheme({ colorThemes: ['default', 'rose'] }), 'object');
    assert.throws(() => injectUITheme(), /injection context|NG0203/);
    assert.equal(typeof getThemeScript, 'function');
    assert.equal(preloadThemeLogo, core.preloadThemeLogo);
    assert.throws(() => require.resolve('@ui-theme/angular'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.throws(() => require.resolve('@ui-theme/angular/ssr'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    const request = (cookie) => new Request('http://localhost/', { headers: { cookie } });
    assert.deepEqual(readUITheme(request('theme=dark; color-theme=rose'), { colorThemes: ['default', 'rose'] }), { colorThemes: ['default', 'rose'], defaultTheme: 'dark', defaultColorTheme: 'rose' });
    assert.equal(readUITheme(request('theme=blue')).defaultTheme, 'system');
    assert.equal(readUITheme(null).defaultTheme, 'system');
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body><app-root ngcspnonce="abc"></app-root></body></html>';
    const page = (body, type = 'text/html; charset=utf-8') => new Response(body, { status: 200, headers: { 'content-type': type, 'content-length': String(body.length), 'x-app': '1' } });
    const themed = await withUITheme(page(html), request('theme=dark; color-theme=rose'), { colorThemes: ['default', 'rose'] });
    const text = await themed.text();
    assert.ok(text.includes('<html class="dark theme-rose" lang="en"><head><script nonce="abc">(function(){'));
    assert.equal(themed.headers.get('content-length'), null);
    assert.equal(themed.headers.get('x-app'), '1');
    const json = page('{}', 'application/json');
    assert.equal(await withUITheme(json, request('')), json);
    assert.equal(await withUITheme(null, request('')), null);
    assert.equal(cookieStorage.getItem('theme'), null);
  `
  );
  execFileSync(process.execPath, [join(directory, 'angular.mjs')], {
    stdio: 'inherit',
  });
  console.log(
    'Packed @ui-theme/angular and Angular SSR helper consumers passed.'
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
