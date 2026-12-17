import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const directory = mkdtempSync(join(tmpdir(), 'uitheme-svelte-consumer-'));

const evidence = join(root, 'test-results/release-consumers-svelte');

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
  const archive = pack('svelte');

  const app = join(directory, 'sveltekit');

  write(
    app,
    'package.json',
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: {
        '@ui-theme/core': `file:${core}`,
        '@ui-theme/svelte': `file:${archive}`,
        svelte: '5.60.2',
      },
      devDependencies: {
        '@sveltejs/kit': '2.70.4',
        '@sveltejs/vite-plugin-svelte': '7.3.3',
        vite: '8.3.5',
        typescript: '5.9.3',
        '@types/node': '22.20.5',
      },
    })
  );
  command(
    app,
    'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund'],
    'svelte-install'
  );
  write(
    app,
    'consumer.mts',
    `
import type { Handle } from '@sveltejs/kit';
import { provideUITheme, useUITheme, getThemeScript, type UIThemeOptions } from '@ui-theme/svelte';
import { cookieStorage, readUITheme, uiThemeHandle } from '@ui-theme/svelte/sveltekit';
const options: UIThemeOptions = { defaultTheme: 'dark', colorThemes: ['default', 'mocha'], storage: cookieStorage };
export const handle: Handle = uiThemeHandle({ colorThemes: ['default', 'mocha'] });
export const initial = readUITheme({ get: () => undefined });
export const api = [provideUITheme, useUITheme, options];
if (getThemeScript({ defaultTheme: 'dark' }).includes('</script>')) throw new Error('unsafe script');
`
  );
  write(
    app,
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        strict: true,
        skipLibCheck: false,
        lib: ['ES2022', 'DOM'],
        types: ['node'],
        noEmit: true,
      },
      include: ['consumer.mts'],
    })
  );
  tool(
    app,
    'typescript/bin/tsc',
    ['-p', 'tsconfig.json'],
    'svelte-declarations'
  );

  const options = "{ colorThemes: ['default', 'mocha'] }";
  write(app, 'svelte.config.js', 'export default { kit: {} };');
  write(
    app,
    'vite.config.js',
    "import { sveltekit } from '@sveltejs/kit/vite'; import { defineConfig } from 'vite'; export default defineConfig({ plugins: [sveltekit()] });"
  );
  write(
    app,
    'src/app.html',
    '<!doctype html><html lang="en"><head><meta charset="utf-8" />%sveltekit.head%</head><body><div style="display: contents">%sveltekit.body%</div></body></html>'
  );
  write(
    app,
    'src/hooks.server.js',
    `import { uiThemeHandle } from '@ui-theme/svelte/sveltekit'; export const handle = uiThemeHandle(${options});`
  );
  write(
    app,
    'src/routes/+layout.server.js',
    `import { readUITheme } from '@ui-theme/svelte/sveltekit'; export const load = ({ cookies }) => ({ uiTheme: readUITheme(cookies, ${options}) });`
  );
  write(
    app,
    'src/routes/+layout.svelte',
    `<script>import { provideUITheme } from '@ui-theme/svelte'; import { cookieStorage } from '@ui-theme/svelte/sveltekit'; let { data, children } = $props(); provideUITheme(() => ({ ...data.uiTheme, storage: cookieStorage }));</script>{@render children()}`
  );
  write(
    app,
    'src/routes/+page.svelte',
    `<script>import { useUITheme } from '@ui-theme/svelte'; const state = useUITheme();</script><main data-ready={state.mounted}><label>Appearance<select aria-label="Appearance" value={state.theme} onchange={(event) => state.setTheme(event.currentTarget.value)}><option>light</option><option>dark</option><option>system</option></select></label><label>Color theme<select aria-label="Color theme" value={state.colorTheme} onchange={(event) => state.setColorTheme(event.currentTarget.value)}><option>default</option><option>mocha</option></select></label><p>{state.theme}/{state.colorTheme}</p></main>`
  );
  tool(app, 'vite/bin/vite.js', ['build'], 'sveltekit-build');

  const port = await freePort();
  const serverUrl = `http://127.0.0.1:${port}`;

  server = spawn(
    process.execPath,
    [
      join(app, 'node_modules/vite/bin/vite.js'),
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    { cwd: app, stdio: ['ignore', 'pipe', 'pipe'] }
  );

  let response;

  for (let attempt = 0; attempt < 150; attempt++) {
    try {
      response = await fetch(serverUrl, {
        headers: { cookie: 'theme=dark; color-theme=mocha' },
      });

      if (response.ok) break;
    } catch {
      // wait only for the server process started by this check.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  assert.ok(response?.ok, 'SvelteKit preview server did not start');
  assert.match(
    await response.text(),
    /<html[^>]*class="dark theme-mocha"[^>]*><head><script>/
  );

  const { chromium } = createRequire(join(root, 'packages/react/package.json'))(
    '@playwright/test'
  );

  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({ colorScheme: 'light' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (/hydration/i.test(message.text())) errors.push(message.text());
    });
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
    await page.screenshot({ path: join(evidence, 'standalone-sveltekit.png') });
  } finally {
    await browser.close();
  }

  write(
    evidence,
    'summary.json',
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        svelte: {
          ran: true,
          standaloneInstall: true,
          strictDeclarations: true,
          serverCookies: true,
          sveltekitProduction: true,
          hydration: true,
        },
      },
      null,
      2
    )
  );
  console.log(
    `Independent Svelte/SvelteKit consumer passed. Evidence: ${evidence}`
  );
} finally {
  server?.kill();
  rmSync(directory, { recursive: true, force: true });
}
