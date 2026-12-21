import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const directory = mkdtempSync(join(tmpdir(), 'uitheme-angular-consumer-'));

const evidence = join(root, 'test-results/release-consumers-angular');

rmSync(evidence, { recursive: true, force: true });

mkdirSync(evidence, { recursive: true });

let server;

function write(folder, name, value) {
  const path = join(folder, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

function command(folder, binary, args, name) {
  console.log(`Checking ${name}...`);

  try {
    const output = execFileSync(binary, args, {
      cwd: folder,
      encoding: 'utf8',
      timeout: 240_000,
      stdio: 'pipe',
    });

    write(evidence, `${name}.log`, output);
  } catch (error) {
    write(
      evidence,
      `${name}.log`,
      `${error.stdout ?? ''}\n${error.stderr ?? ''}`
    );
    throw new Error(`${name} failed. See ${join(evidence, `${name}.log`)}`, {
      cause: error,
    });
  }
}

function tool(folder, name, args, log) {
  command(
    folder,
    process.execPath,
    [join(folder, 'node_modules', name), ...args],
    log
  );
}

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

try {
  const pack = (name) => {
    command(
      join(root, 'packages', name),
      'pnpm',
      ['pack', '--pack-destination', directory],
      `${name}-pack`
    );

    return join(
      directory,
      readdirSync(directory).find(
        (file) => file.startsWith(`ui-theme-${name}-`) && file.endsWith('.tgz')
      )
    );
  };

  const core = pack('core');
  const archive = pack('angular');

  const app = join(directory, 'angular');
  const angular = '21.2.27';
  const tools = '21.2.33';

  write(
    app,
    'package.json',
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: {
        '@ui-theme/core': `file:${core}`,
        '@ui-theme/angular': `file:${archive}`,
        '@angular/common': angular,
        '@angular/compiler': angular,
        '@angular/core': angular,
        '@angular/platform-browser': angular,
        rxjs: '7.8.2',
      },
      devDependencies: {
        '@angular/build': tools,
        '@angular/cli': tools,
        '@angular/compiler-cli': angular,
        typescript: '5.9.3',
      },
    })
  );
  command(
    app,
    'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund'],
    'angular-install'
  );

  const options = "{ colorThemes: ['default', 'mocha'] }";
  write(
    app,
    'angular.json',
    JSON.stringify({
      version: 1,
      cli: { analytics: false, cache: { enabled: false } },
      projects: {
        consumer: {
          projectType: 'application',
          root: '',
          sourceRoot: 'src',
          architect: {
            build: {
              builder: '@angular/build:application',
              options: {
                outputPath: 'dist',
                index: 'src/index.html',
                browser: 'src/main.ts',
                tsConfig: 'tsconfig.json',
              },
            },
          },
        },
      },
    })
  );
  write(
    app,
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        strict: true,
        skipLibCheck: false,
        target: 'ES2022',
        module: 'preserve',
        moduleResolution: 'bundler',
        lib: ['ES2022', 'DOM'],
        types: [],
      },
      angularCompilerOptions: { strictTemplates: true },
      include: ['src/**/*.ts'],
    })
  );
  write(
    app,
    'src/index.html',
    '<!doctype html><html lang="en"><head><meta charset="utf-8" /><link rel="icon" href="data:," /></head><body><app-root></app-root></body></html>'
  );
  write(
    app,
    'src/main.ts',
    `import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { injectUITheme, provideUITheme, type Theme } from '@ui-theme/angular';

@Component({
  selector: 'app-root',
  template: \`<main [attr.data-ready]="theme.mounted()"><label>Appearance<select aria-label="Appearance" [value]="theme.theme()" (change)="setTheme($event)">@for (item of theme.themes(); track item) {<option [value]="item">{{ item }}</option>}</select></label><label>Color theme<select aria-label="Color theme" [value]="theme.colorTheme()" (change)="setColor($event)">@for (item of theme.colorThemes(); track item) {<option [value]="item">{{ item }}</option>}</select></label><p>{{ theme.theme() }}/{{ theme.colorTheme() }}</p></main>\`,
})
class App {
  readonly theme = injectUITheme(() => ({ duration: 0 }));

  setTheme(event: Event) {
    const value = event.target instanceof HTMLSelectElement ? event.target.value : '';
    const theme = this.theme.themes().find((item: Theme) => item === value);

    if (theme) this.theme.setTheme(theme);
  }

  setColor(event: Event) {
    if (event.target instanceof HTMLSelectElement) this.theme.setColorTheme(event.target.value);
  }
}

bootstrapApplication(App, {
  providers: [provideZonelessChangeDetection(), provideUITheme(${options})],
}).catch((error: unknown) => console.error(error));
`
  );
  tool(app, '@angular/cli/bin/ng.js', ['build'], 'angular-build');
  write(
    app,
    'server-import.mjs',
    `import assert from 'node:assert/strict';
import { readUITheme, withUITheme } from '@ui-theme/angular/ssr';
const request = new Request('http://localhost/', { headers: { cookie: 'theme=dark; color-theme=mocha' } });
assert.equal(readUITheme(request, ${options}).defaultColorTheme, 'mocha');
const page = await withUITheme(new Response('<html lang="en"><head></head><body><app-root ngCspNonce="abc"></app-root></body></html>', { headers: { 'content-type': 'text/html' } }), request, ${options});
const html = await page.text();
assert.match(html, /<html class="dark theme-mocha" lang="en"><head><script nonce="abc">\\(function\\(\\)\\{/);
assert.equal(await withUITheme(null, request), null);
`
  );
  command(app, process.execPath, ['server-import.mjs'], 'angular-node-import');

  const site = join(app, 'dist/browser');

  server = createHttpServer((request, response) => {
    const path = join(site, (request.url ?? '/').split('?')[0]);

    const file =
      path.startsWith(site) && existsSync(path) && statSync(path).isFile()
        ? path
        : join(site, 'index.html');

    response.setHeader(
      'content-type',
      file.endsWith('.js')
        ? 'text/javascript'
        : file.endsWith('.css')
          ? 'text/css'
          : 'text/html'
    );
    response.end(readFileSync(file));
  });

  const port = await freePort();
  const serverUrl = `http://127.0.0.1:${port}`;

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));

  let response;

  for (let attempt = 0; attempt < 150; attempt++) {
    try {
      response = await fetch(serverUrl);

      if (response.ok) break;
    } catch {
      // wait only for the server process started by this check.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  assert.ok(response?.ok, 'Angular static server did not start');

  const { chromium } = createRequire(join(root, 'packages/react/package.json'))(
    '@playwright/test'
  );

  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({ colorScheme: 'light' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(serverUrl);
    await page.waitForSelector('main[data-ready="true"]');
    await page.getByLabel('Appearance', { exact: true }).selectOption('dark');
    await page.getByLabel('Color theme', { exact: true }).selectOption('mocha');
    await page.reload();
    await page.waitForSelector('main[data-ready="true"]');
    assert.equal(
      await page.getByLabel('Appearance', { exact: true }).inputValue(),
      'dark'
    );
    assert.equal(
      await page.getByLabel('Color theme', { exact: true }).inputValue(),
      'mocha'
    );
    assert.match(
      await page.locator('html').getAttribute('class'),
      /dark.*theme-mocha/
    );
    assert.deepEqual(errors, []);
    await page.screenshot({ path: join(evidence, 'standalone-angular.png') });
  } finally {
    await browser.close();
  }

  write(
    evidence,
    'summary.json',
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        angular: {
          ran: true,
          version: angular,
          standaloneInstall: true,
          strictTemplates: true,
          serverHelpers: true,
          production: true,
          persistence: true,
        },
      },
      null,
      2
    )
  );
  console.log(`Independent Angular consumer passed. Evidence: ${evidence}`);
} finally {
  server?.close();
  rmSync(directory, { recursive: true, force: true });
}
