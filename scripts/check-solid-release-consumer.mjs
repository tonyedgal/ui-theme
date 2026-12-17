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

const directory = mkdtempSync(join(tmpdir(), 'uitheme-solid-consumer-'));

const evidence = join(root, 'test-results/release-consumers-solid');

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
  const archive = pack('solid');

  const app = join(directory, 'solid');

  write(
    app,
    'package.json',
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: {
        '@ui-theme/core': `file:${core}`,
        '@ui-theme/solid': `file:${archive}`,
        'solid-js': '2.0.5',
        '@solidjs/web': '2.0.5',
      },
      devDependencies: {
        '@solidjs/vite-plugin': '3.0.1',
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
    'solid-install'
  );
  write(
    app,
    'consumer.tsx',
    `
import { UIThemeProvider, useUITheme, useTheme, getThemeScript, type UIThemeOptions, type UIThemeProviderProps } from '@ui-theme/solid';
const options: UIThemeOptions = { defaultTheme: 'dark', colorThemes: ['default', 'mocha'] };
const props: UIThemeProviderProps = { ...options, children: <p>child</p> };
export const element = <UIThemeProvider {...props} />;
export function Reader() { const theme = useUITheme(() => ({ duration: 300 })); return <p>{theme.theme}</p>; }
export const api = [useTheme];
if (getThemeScript({ defaultTheme: 'dark' }).includes('</script>')) throw new Error('unsafe script');
`
  );
  write(
    app,
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'preserve',
        jsxImportSource: '@solidjs/web',
        strict: true,
        skipLibCheck: false,
        lib: ['ES2022', 'DOM'],
        types: ['node'],
        noEmit: true,
      },
      include: ['consumer.tsx'],
    })
  );
  tool(
    app,
    'typescript/bin/tsc',
    ['-p', 'tsconfig.json'],
    'solid-declarations'
  );
  write(
    app,
    'server-import.mjs',
    "import { UIThemeProvider, getThemeScript } from '@ui-theme/solid'; if (typeof UIThemeProvider !== 'function' || !getThemeScript().startsWith('(function(){')) process.exit(1);"
  );
  command(app, process.execPath, ['server-import.mjs'], 'solid-node-import');

  const options = "{ colorThemes: ['default', 'mocha'] }";
  write(
    app,
    'src/main.jsx',
    `import { render } from '@solidjs/web';
import { UIThemeProvider, useUITheme } from '@ui-theme/solid';
function Page() {
  const state = useUITheme();
  return <main data-ready={String(state.mounted)}><label>Appearance<select aria-label="Appearance" value={state.theme} onChange={(event) => state.setTheme(event.currentTarget.value)}><option>light</option><option>dark</option><option>system</option></select></label><label>Color theme<select aria-label="Color theme" value={state.colorTheme} onChange={(event) => state.setColorTheme(event.currentTarget.value)}><option>default</option><option>mocha</option></select></label><p>{state.theme}/{state.colorTheme}</p></main>;
}
render(() => <UIThemeProvider {...${options}}><Page /></UIThemeProvider>, document.getElementById('app'));
`
  );
  write(
    app,
    'index.html',
    '<!doctype html><html lang="en"><head><meta charset="utf-8" /><!--uitheme--></head><body><div id="app"></div><script type="module" src="/src/main.jsx"></script></body></html>'
  );
  write(
    app,
    'vite.config.js',
    `import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';
import { getThemeScript } from '@ui-theme/solid';
export default defineConfig({
  plugins: [
    solid(),
    { name: 'uitheme', transformIndexHtml: (html) => html.replace('<!--uitheme-->', '<script>' + getThemeScript(${options}) + '</script>') },
  ],
});
`
  );
  tool(app, 'vite/bin/vite.js', ['build'], 'solid-build');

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
      response = await fetch(serverUrl);

      if (response.ok) break;
    } catch {
      // wait only for the server process started by this check.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  assert.ok(response?.ok, 'Solid preview server did not start');
  assert.match(
    await response.text(),
    /<head><meta charset="utf-8" \/><script>\(function\(\)\{/
  );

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
    await page.screenshot({ path: join(evidence, 'standalone-solid.png') });
  } finally {
    await browser.close();
  }

  write(
    evidence,
    'summary.json',
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        solid: {
          ran: true,
          standaloneInstall: true,
          strictDeclarations: true,
          nodeImport: true,
          viteProduction: true,
          persistence: true,
        },
      },
      null,
      2
    )
  );
  console.log(`Independent Solid consumer passed. Evidence: ${evidence}`);
} finally {
  server?.kill();
  rmSync(directory, { recursive: true, force: true });
}
