import assert from 'node:assert/strict';
import { selectReleaseVersion } from './release-version.mjs';
import getReleasePlan from '@changesets/get-release-plan';
import { execFile, execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  buildRegistry,
  controls,
} from '../packages/ui-theme-registry/src/build.ts';
import {
  baseManifest,
  baseVariants,
  coreRuntime,
  registryFrameworkLanguages,
  registryFrameworks,
  runtimePackage,
} from '../packages/ui-theme-cli/src/bases.ts';
import { createRegistryClient } from '../packages/ui-theme-cli/src/registry.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const temporary = realpathSync(
  mkdtempSync(join(tmpdir(), 'uitheme-registry-consumers-'))
);

const evidence = join(root, 'test-results/release-consumers-registry');

const registryRequire = createRequire(
  join(root, 'packages/ui-theme-registry/package.json')
);

const cliRequire = createRequire(
  join(root, 'packages/ui-theme-cli/package.json')
);

const webRequire = createRequire(join(root, 'packages/react/package.json'));

const cssRequire = createRequire(join(root, 'apps/ui-theme-web/package.json'));

const results = [];

const versions = {};

let browser;

let registryServer;

let preview;

rmSync(evidence, { recursive: true, force: true });

mkdirSync(evidence, { recursive: true });

function write(folder, name, content) {
  const path = join(folder, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function command(folder, executable, args, label) {
  console.log(`Checking ${label}...`);

  try {
    const output = execFileSync(executable, args, {
      cwd: folder,
      encoding: 'utf8',
      timeout: 180_000,
      stdio: 'pipe',
    });

    write(evidence, `${label}.log`, output);

    return output;
  } catch (error) {
    write(
      evidence,
      `${label}.log`,
      `${error.stdout ?? ''}\n${error.stderr ?? ''}`
    );
    throw new Error(`${label} failed; see ${join(evidence, `${label}.log`)}`, {
      cause: error,
    });
  }
}

async function asynchronousCommand(folder, args, label) {
  console.log(`Checking ${label}...`);

  try {
    const { stdout, stderr } = await promisify(execFile)(
      process.execPath,
      args,
      {
        cwd: folder,
        encoding: 'utf8',
        timeout: 180_000,
        env: { ...process.env, NODE_ENV: 'development' },
      }
    );

    write(evidence, `${label}.log`, stdout + stderr);
  } catch (error) {
    write(
      evidence,
      `${label}.log`,
      `${error.stdout ?? ''}\n${error.stderr ?? ''}`
    );
    throw new Error(`${label} failed; see ${join(evidence, `${label}.log`)}`, {
      cause: error,
    });
  }
}

// @solidjs/web does not export its package.json, so read it from the folder.
const packageVersion = (name) =>
  JSON.parse(
    readFileSync(
      join(packageDirectory(registryRequire, name), 'package.json'),
      'utf8'
    )
  ).version;

function packageDirectory(require, name) {
  let path;

  try {
    path = dirname(require.resolve(name));
  } catch (error) {
    // a package with subpath exports only, such as @ui-sdk/react, has no main.
    if (error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
    path = require.resolve
      .paths(name)
      .map((parent) => join(parent, name))
      .find((folder) => existsSync(join(folder, 'package.json')));
    assert.ok(path, `Cannot find ${name}`);
  }

  while (
    !existsSync(join(path, 'package.json')) ||
    JSON.parse(readFileSync(join(path, 'package.json'), 'utf8')).name !== name
  ) {
    const parent = dirname(path);
    assert.notEqual(parent, path, `Cannot find ${name}`);
    path = parent;
  }

  return path;
}

function link(folder, name, source) {
  const target = join(folder, 'node_modules', name);
  mkdirSync(dirname(target), { recursive: true });
  symlinkSync(source, target, 'dir');
}

const directories = {
  '@ui-theme/angular': 'angular',
  '@ui-theme/core': 'core',
  '@ui-theme/react': 'react',
  '@ui-theme/solid': 'solid',
  '@ui-theme/svelte': 'svelte',
  '@ui-theme/vue': 'vue',
  '@ui-theme/cli': 'ui-theme-cli',
};

function candidate(name, version) {
  const original = join(root, 'packages', directories[name]);
  const label = name.replace('@', '').replace('/', '-');
  const staging = join(temporary, `${label}-candidate`);
  mkdirSync(staging);
  cpSync(join(original, 'dist'), join(staging, 'dist'), { recursive: true });

  const manifest = JSON.parse(
    readFileSync(join(original, 'package.json'), 'utf8')
  );

  manifest.version = version;
  delete manifest.scripts;

  // npm pack keeps workspace ranges, so set the range that pnpm publishes
  for (const field of ['dependencies', 'peerDependencies'])
    for (const [dependency, range] of Object.entries(manifest[field] ?? {}))
      if (range.startsWith('workspace:'))
        manifest[field][dependency] = `^${versions[dependency]}`;

  write(staging, 'package.json', JSON.stringify(manifest));

  const packed = JSON.parse(
    command(
      staging,
      'npm',
      ['pack', '--json', '--ignore-scripts'],
      `${label}-pack`
    )
  )[0];

  const extracted = join(temporary, `${label}-extracted`);
  mkdirSync(extracted);
  command(
    extracted,
    'tar',
    ['-xzf', join(staging, packed.filename)],
    `${label}-extract`
  );
  cpSync(join(staging, packed.filename), join(evidence, packed.filename));

  return join(extracted, 'package');
}

async function listen(server) {
  await new Promise((resolveReady, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveReady);
  });

  return `http://127.0.0.1:${server.address().port}`;
}

try {
  const plan = await getReleasePlan(root);
  write(evidence, 'release-plan.json', JSON.stringify(plan, null, 2));

  const version = (name) => {
    const manifestPath = join(
      root,
      'packages',
      directories[name],
      'package.json'
    );

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

    return selectReleaseVersion(name, manifest.version, plan.releases);
  };

  const runtimeNames = [
    coreRuntime,
    ...registryFrameworks.map((framework) => runtimePackage(framework)),
  ];

  for (const name of [...runtimeNames, '@ui-theme/cli'])
    versions[name] = version(name);
  const webVersion = versions[coreRuntime];
  const cliVersion = versions['@ui-theme/cli'];

  const runtime = Object.fromEntries(
    runtimeNames.map((name) => [name, candidate(name, versions[name])])
  );

  const cli = candidate('@ui-theme/cli', cliVersion);

  // Link every runtime dependency of the packed CLI, so that a new dependency
  // cannot be missing from this check.
  const cliManifest = JSON.parse(
    readFileSync(join(cli, 'package.json'), 'utf8')
  );

  for (const name of Object.keys(cliManifest.dependencies ?? {}))
    link(cli, name, packageDirectory(cliRequire, name));
  assert.match(
    command(
      cli,
      process.execPath,
      ['dist/index.js', '--version'],
      'packed-cli-version'
    ),
    new RegExp(cliVersion.replaceAll('.', '\\.'))
  );

  const legacy = join(temporary, 'tailwind3-toolchain');
  write(
    legacy,
    'package.json',
    JSON.stringify({
      private: true,
      dependencies: { tailwindcss: '^3.4.0', 'tailwind-merge': '^2.6.0' },
    })
  );
  command(
    legacy,
    'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund'],
    'tailwind3-install'
  );
  const legacyRequire = createRequire(join(legacy, 'package.json'));
  const tailwind3 = legacyRequire('tailwindcss');
  const postcss = cssRequire('postcss');
  const tailwind4 = cssRequire('@tailwindcss/postcss');
  const tailwind4Directory = packageDirectory(cssRequire, 'tailwindcss');
  const registryDirectory = join(temporary, 'registry');
  registryServer = createServer((request, response) => {
    try {
      const path = resolve(
        registryDirectory,
        `.${new URL(request.url, 'http://local').pathname.replace(/^\/r/, '')}`
      );

      assert.ok(path.startsWith(`${registryDirectory}${sep}`));
      response.setHeader('content-type', 'application/json');
      response.end(readFileSync(path));
    } catch {
      response.writeHead(404);
      response.end('{}');
    }
  });
  const serverOrigin = await listen(registryServer);
  const registryOrigin = 'https://www.ui-theme.dev/r';
  const preload = join(temporary, 'registry-transport.mjs');
  writeFileSync(
    preload,
    `const request = globalThis.fetch; globalThis.fetch = (input, options) => request(String(input).replace('https://www.ui-theme.dev', ${JSON.stringify(serverOrigin)}), options);`
  );

  const registry = await buildRegistry({
    outDir: registryDirectory,
    origin: registryOrigin,
    releaseDir: join(temporary, 'no-releases'),
  });

  write(
    evidence,
    'registry-index.json',
    JSON.stringify(registry.index, null, 2)
  );

  const { build, preview: startPreview } = await import(
    pathToFileURL(registryRequire.resolve('vite')).href
  );

  const vuePlugin = (
    await import(
      pathToFileURL(registryRequire.resolve('@vitejs/plugin-vue')).href
    )
  ).default;

  const { svelte: sveltePlugin } = await import(
    pathToFileURL(registryRequire.resolve('@sveltejs/vite-plugin-svelte')).href
  );

  const solidPlugin = (
    await import(
      pathToFileURL(registryRequire.resolve('@solidjs/vite-plugin')).href
    )
  ).default;

  const { chromium } = webRequire('@playwright/test');
  browser = await chromium.launch();

  const consumerApps = {
    react: {
      dependencies: ['react', 'react-dom'],
      devDependencies: ['@types/react', '@types/react-dom'],
      types: ['react', 'react-dom'],
      extension: (language) => (language === 'ts' ? 'tsx' : 'jsx'),
      files: (language, extension) => ({
        [`src/main.${extension}`]: `import React from 'react'; import { createRoot } from 'react-dom/client'; import { UIThemeProvider, useUITheme } from '@ui-theme/react'; import {ThemeToggle} from './components/ui/theme-toggle'; import {ThemeSelector} from './components/ui/theme-selector'; import {ColorThemeSelector} from './components/ui/color-theme-selector'; import {IconThemeToggle} from './components/ui/icon-theme-toggle'; import {ThemeSwitcher} from './components/ui/theme-switcher'; import {ThemeDisclosure} from './components/ui/theme-disclosure'; import {ColorThemeDisclosure} from './components/ui/color-theme-disclosure'; function Controls(){const state=useUITheme(); return <div data-ready={state.mounted}><ThemeToggle/><ThemeSelector/><ColorThemeSelector/><IconThemeToggle/><ThemeSwitcher/><ThemeDisclosure label="Inline theme"/><ColorThemeDisclosure label="Inline color theme"/><output id="state">{state.theme}/{state.colorTheme}</output></div>;} createRoot(document.getElementById('root')${language === 'ts' ? '!' : ''}).render(<UIThemeProvider defaultTheme="light" colorThemes={['default','ocean']} duration={0}><Controls/></UIThemeProvider>);`,
      }),
      typeCheck: () => [
        registryRequire.resolve('typescript/bin/tsc'),
        '-p',
        'tsconfig.json',
      ],
      plugins: () => [],
      toggleLabel: 'Toggle appearance',
    },
    vue: {
      dependencies: ['vue'],
      devDependencies: [],
      types: [],
      extension: (language) => language,
      files: (language, extension) => ({
        [`src/main.${extension}`]: `import {createApp} from 'vue'; import {createUITheme} from '@ui-theme/vue'; import App from './App.vue'; createApp(App).use(createUITheme({defaultTheme:'light',colorThemes:['default','ocean'],duration:0})).mount('#root');`,
        'src/App.vue': `<script setup${language === 'ts' ? ' lang="ts"' : ''}>import {useUITheme} from '@ui-theme/vue'; import ThemeToggle from './components/ui/theme-toggle.vue'; import ThemeSelector from './components/ui/theme-selector.vue'; import ColorThemeSelector from './components/ui/color-theme-selector.vue'; import IconThemeToggle from './components/ui/icon-theme-toggle.vue'; import ThemeSwitcher from './components/ui/theme-switcher.vue'; import ThemeDisclosure from './components/ui/theme-disclosure.vue'; import ColorThemeDisclosure from './components/ui/color-theme-disclosure.vue'; const state=useUITheme();</script><template><div :data-ready="state.mounted.value"><ThemeToggle/><ThemeSelector/><ColorThemeSelector/><IconThemeToggle/><ThemeSwitcher/><ThemeDisclosure label="Inline theme"/><ColorThemeDisclosure label="Inline color theme"/><output id="state">{{state.theme.value}}/{{state.colorTheme.value}}</output></div></template>`,
      }),
      typeCheck: () => [
        join(packageDirectory(registryRequire, 'vue-tsc'), 'bin/vue-tsc.js'),
        '-p',
        'tsconfig.json',
      ],
      plugins: () => [vuePlugin()],
      toggleLabel: 'Toggle theme',
    },
    svelte: {
      dependencies: ['svelte'],
      devDependencies: [],
      types: [],
      extension: (language) => language,
      files: (language, extension) => ({
        [`src/main.${extension}`]: `import { mount } from 'svelte'; import App from './App.svelte'; mount(App, { target: document.getElementById('root')${language === 'ts' ? '!' : ''} });`,
        'src/App.svelte': `<script${language === 'ts' ? ' lang="ts"' : ''}>import { provideUITheme, useUITheme } from '@ui-theme/svelte'; import ThemeToggle from './components/ui/theme-toggle.svelte'; import ThemeSelector from './components/ui/theme-selector.svelte'; import ColorThemeSelector from './components/ui/color-theme-selector.svelte'; import IconThemeToggle from './components/ui/icon-theme-toggle.svelte'; import ThemeSwitcher from './components/ui/theme-switcher.svelte'; import ThemeDisclosure from './components/ui/theme-disclosure.svelte'; import ColorThemeDisclosure from './components/ui/color-theme-disclosure.svelte'; provideUITheme({defaultTheme:'light',colorThemes:['default','ocean'],duration:0}); const theme = useUITheme();</script><div data-ready={theme.mounted}><ThemeToggle/><ThemeSelector/><ColorThemeSelector/><IconThemeToggle/><ThemeSwitcher/><ThemeDisclosure label="Inline theme"/><ColorThemeDisclosure label="Inline color theme"/><output id="state">{theme.theme}/{theme.colorTheme}</output></div>`,
      }),
      typeCheck: () => [
        join(
          packageDirectory(registryRequire, 'svelte-check'),
          'bin/svelte-check'
        ),
        '--tsconfig',
        './tsconfig.json',
        '--fail-on-warnings',
      ],
      plugins: () => [sveltePlugin()],
      toggleLabel: 'Toggle theme',
    },
    solid: {
      dependencies: ['solid-js', '@solidjs/web'],
      devDependencies: [],
      types: [],
      compilerOptions: { jsx: 'preserve', jsxImportSource: '@solidjs/web' },
      extension: (language) => (language === 'ts' ? 'tsx' : 'jsx'),
      files: (language, extension) => ({
        [`src/main.${extension}`]: `import { render } from '@solidjs/web'; import { UIThemeProvider, useUITheme } from '@ui-theme/solid'; import {ThemeToggle} from './components/ui/theme-toggle'; import {ThemeSelector} from './components/ui/theme-selector'; import {ColorThemeSelector} from './components/ui/color-theme-selector'; import {IconThemeToggle} from './components/ui/icon-theme-toggle'; import {ThemeSwitcher} from './components/ui/theme-switcher'; import {ThemeDisclosure} from './components/ui/theme-disclosure'; import {ColorThemeDisclosure} from './components/ui/color-theme-disclosure'; function Controls(){const state=useUITheme(); return <div data-ready={String(state.mounted)}><ThemeToggle/><ThemeSelector/><ColorThemeSelector/><IconThemeToggle/><ThemeSwitcher/><ThemeDisclosure label="Inline theme"/><ColorThemeDisclosure label="Inline color theme"/><output id="state">{state.theme}/{state.colorTheme}</output></div>;} render(() => <UIThemeProvider defaultTheme="light" colorThemes={['default','ocean']} duration={0}><Controls/></UIThemeProvider>, document.getElementById('root')${language === 'ts' ? '!' : ''});`,
      }),
      typeCheck: () => [
        registryRequire.resolve('typescript/bin/tsc'),
        '-p',
        'tsconfig.json',
      ],
      plugins: () => [solidPlugin()],
      toggleLabel: 'Toggle theme',
    },
    angular: {
      dependencies: [
        '@angular/common',
        '@angular/compiler',
        '@angular/core',
        '@angular/platform-browser',
        'rxjs',
      ],
      devDependencies: [
        '@angular/build',
        '@angular/cli',
        '@angular/compiler-cli',
      ],
      types: [],
      compilerOptions: { module: 'preserve', noEmit: false },
      extension: () => 'ts',
      files: () => ({
        'angular.json': JSON.stringify({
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
                    optimization: false,
                  },
                },
              },
            },
          },
        }),
        'src/index.html':
          '<!doctype html><html><head><link rel="icon" href="data:,"><link rel="stylesheet" href="/style.css"></head><body><main id="root"><app-root></app-root></main></body></html>',
        'src/main.ts': `import { Component } from '@angular/core'; import { bootstrapApplication } from '@angular/platform-browser'; import { injectUITheme } from '@ui-theme/angular'; import { appConfig } from './app/app.config'; import { ThemeToggle } from './components/ui/theme-toggle'; import { ThemeSelector } from './components/ui/theme-selector'; import { ColorThemeSelector } from './components/ui/color-theme-selector'; import { IconThemeToggle } from './components/ui/icon-theme-toggle'; import { ThemeSwitcher } from './components/ui/theme-switcher'; import { ThemeDisclosure } from './components/ui/theme-disclosure'; import { ColorThemeDisclosure } from './components/ui/color-theme-disclosure'; @Component({ selector: 'app-root', imports: [ThemeToggle, ThemeSelector, ColorThemeSelector, IconThemeToggle, ThemeSwitcher, ThemeDisclosure, ColorThemeDisclosure], template: '<div [attr.data-ready]="state.mounted()"><theme-toggle /><theme-selector /><color-theme-selector /><icon-theme-toggle /><theme-switcher /><theme-disclosure label="Inline theme" /><color-theme-disclosure label="Inline color theme" /><output id="state">{{ state.theme() }}/{{ state.colorTheme() }}</output></div>' }) class App { readonly state = injectUITheme(); } bootstrapApplication(App, appConfig).catch(console.error);`,
        'src/app/app.config.ts': `import type { ApplicationConfig } from '@angular/core'; import { provideUITheme } from '@ui-theme/angular'; export const appConfig: ApplicationConfig = { providers: [provideUITheme({ defaultTheme: 'light', colorThemes: ['default', 'ocean'], duration: 0 })] };`,
      }),
      // ng build checks the templates strictly, so it is the type check
      typeCheck: () => [
        join(packageDirectory(registryRequire, '@angular/cli'), 'bin/ng.js'),
        'build',
      ],
      tsconfig: { angularCompilerOptions: { strictTemplates: true } },
      serve: (folder) => {
        const site = join(folder, 'dist/browser');

        const server = createServer((request, response) => {
          const path = (request.url ?? '/').split('?')[0];

          const file =
            path === '/style.css'
              ? join(folder, 'style.css')
              : existsSync(join(site, path)) &&
                  statSync(join(site, path)).isFile()
                ? join(site, path)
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

        return new Promise((resolveServer) =>
          server.listen(0, '127.0.0.1', () =>
            resolveServer({ httpServer: server })
          )
        );
      },
      plugins: () => [],
      toggleLabel: 'Toggle theme',
    },
  };

  for (const framework of registryFrameworks)
    assert.ok(consumerApps[framework], `missing consumer app: ${framework}`);

  for (const { framework, base } of baseVariants())
    for (const tailwind of [3, 4])
      for (const language of registryFrameworkLanguages(framework)) {
        const label = `${framework}-${base}-tw${tailwind}-${language}`;
        console.log(`Checking ${label} emitted registry consumer...`);
        const folder = join(temporary, label);

        const selected = registry.index.items.filter((item) => {
          const meta = item.meta.uiTheme;

          return (
            meta.framework === framework &&
            meta.base === base &&
            meta.tailwind === tailwind &&
            meta.language === language
          );
        });

        assert.equal(selected.length, controls.length);

        const dependencies = Object.fromEntries(
          selected
            .flatMap((item) => item.dependencies)
            .map((spec) => {
              const separator = spec.lastIndexOf('@');

              return [spec.slice(0, separator), spec.slice(separator + 1)];
            })
            .filter(([name]) => !runtimeNames.includes(name))
        );

        const packages = [coreRuntime, runtimePackage(framework)];

        const app = consumerApps[framework];

        const frameworkDependencies = Object.fromEntries(
          app.dependencies.map((name) => [name, packageVersion(name)])
        );

        write(
          folder,
          'package.json',
          JSON.stringify({
            name: label,
            private: true,
            type: 'module',
            devDependencies: Object.fromEntries(
              app.devDependencies.map((name) => [name, packageVersion(name)])
            ),
            dependencies: {
              ...dependencies,
              ...frameworkDependencies,
              ...Object.fromEntries(
                packages.map((name) => [name, versions[name]])
              ),
              vite: registryRequire('vite/package.json').version,
              tailwindcss:
                tailwind === 3
                  ? legacyRequire('tailwindcss/package.json').version
                  : cssRequire('tailwindcss/package.json').version,
            },
          })
        );

        for (const name of packages)
          cpSync(runtime[name], join(folder, 'node_modules', name), {
            recursive: true,
          });

        for (const name of Object.keys(frameworkDependencies))
          link(folder, name, packageDirectory(registryRequire, name));

        for (const name of Object.keys(dependencies))
          link(
            folder,
            name,
            packageDirectory(
              name === 'tailwind-merge' && tailwind === 3
                ? legacyRequire
                : registryRequire,
              name
            )
          );
        link(
          folder,
          'tailwindcss',
          tailwind === 3
            ? packageDirectory(legacyRequire, 'tailwindcss')
            : tailwind4Directory
        );
        link(folder, 'vite', packageDirectory(registryRequire, 'vite'));
        link(
          folder,
          '@types/react',
          dirname(registryRequire.resolve('@types/react/package.json'))
        );
        link(
          folder,
          '@types/react-dom',
          dirname(registryRequire.resolve('@types/react-dom/package.json'))
        );

        // Only the selected base's primitive packages are installed.
        for (const entry of baseManifest())
          for (const [entryFramework, support] of Object.entries(
            entry.frameworks
          ))
            for (const name of support.packages)
              assert.equal(
                existsSync(join(folder, 'node_modules', name)),
                entry.id === base && entryFramework === framework,
                `${label}: ${name}`
              );

        const extension = app.extension(language);

        write(
          folder,
          'index.html',
          `<html><head><link rel="stylesheet" href="/style.css"></head><body><main id="root"></main><script type="module" src="/src/main.${extension}"></script></body></html>`
        );

        for (const [path, content] of Object.entries(
          app.files(language, extension)
        ))
          write(folder, path, content);

        write(
          folder,
          'style.css',
          tailwind === 3
            ? '@tailwind base;\n@tailwind components;\n@tailwind utilities;'
            : '@import "tailwindcss";'
        );

        if (tailwind === 3)
          write(
            folder,
            'tailwind.config.mjs',
            `export default { content:[${JSON.stringify(join(folder, 'src/**/*.{tsx,jsx,vue,svelte,ts,js}'))}], theme:{extend:{}}, plugins:[] };`
          );
        write(
          folder,
          'tsconfig.json',
          JSON.stringify({
            compilerOptions: {
              target: 'ES2022',
              module: 'ESNext',
              moduleResolution: 'Bundler',
              jsx: 'react-jsx',
              strict: true,
              skipLibCheck: true,
              allowJs: true,
              checkJs: false,
              noEmit: true,
              lib: ['DOM', 'ES2022'],
              types: app.types,
              paths: { '@/*': ['./src/*'] },
              ...app.compilerOptions,
            },
            ...app.tsconfig,
            include: ['src/**/*'],
          })
        );
        command(
          folder,
          process.execPath,
          [
            join(cli, 'dist/index.js'),
            'init',
            '--cwd',
            folder,
            '--dry-run',
            '--yes',
          ],
          `${label}-packed-cli-preview`
        );

        const client = createRegistryClient({
          http: (url) =>
            fetch(url.replace('https://www.ui-theme.dev', serverOrigin)),
          webVersion,
          cliVersion,
        });

        const graph = await client.resolve(
          selected.map((item) => item.name),
          { framework, base, tailwind, language }
        );

        assert.deepEqual(
          graph.items.toSorted((a, b) => a.name.localeCompare(b.name)),
          selected.toSorted((a, b) => a.name.localeCompare(b.name))
        );
        await asynchronousCommand(
          folder,
          [join(cli, 'dist/index.js'), 'init', '--cwd', folder, '--yes'],
          `${label}-packed-cli-init`
        );
        await asynchronousCommand(
          folder,
          [
            '--import',
            preload,
            join(cli, 'dist/index.js'),
            'add',
            ...selected.map((item) => item.name),
            '--cwd',
            folder,
            '--base',
            base,
            '--language',
            language,
            '--yes',
          ],
          `${label}-packed-cli-add`
        );

        for (const item of selected)
          for (const file of item.files)
            assert.equal(
              readFileSync(
                join(folder, 'src/components/ui', file.target ?? file.path),
                'utf8'
              ),
              file.content
            );
        command(
          folder,
          process.execPath,
          [join(cli, 'dist/index.js'), 'info', '--cwd', folder],
          `${label}-packed-cli-info`
        );

        command(folder, process.execPath, app.typeCheck(), `${label}-types`);
        const css = readFileSync(join(folder, 'style.css'), 'utf8');

        const plugin =
          tailwind === 3
            ? tailwind3(
                (
                  await import(
                    pathToFileURL(join(folder, 'tailwind.config.mjs')).href
                  )
                ).default
              )
            : tailwind4({ base: folder });

        const compiled = await postcss([plugin]).process(css, {
          from: join(folder, 'style.css'),
        });

        assert.ok(
          /\.bg-background\s*\{/.test(compiled.css),
          `${label}: missing bg-background CSS`
        );
        assert.ok(
          /\.text-foreground\s*\{/.test(compiled.css),
          `${label}: missing text-foreground CSS`
        );
        assert.ok(
          /\.border-border\s*\{/.test(compiled.css),
          `${label}: missing border-border CSS`
        );
        assert.match(compiled.css, /\.dark/);
        write(evidence, `${label}.css`, compiled.css);
        write(folder, 'style.css', compiled.css);

        const config = {
          root: folder,
          configFile: false,
          resolve: {
            alias: { '@': join(folder, 'src') },
            dedupe: Object.values(consumerApps).flatMap(
              (consumer) => consumer.dependencies
            ),
          },
          plugins: app.plugins(),
          esbuild: { jsx: 'automatic' },
          build: { outDir: 'dist', minify: false },
          logLevel: 'error',
        };

        if (app.serve) preview = await app.serve(folder);
        else {
          await build(config);
          preview = await startPreview({
            ...config,
            preview: { host: '127.0.0.1', port: 0 },
          });
        }

        const address = preview.httpServer.address();
        const page = await browser.newPage({ colorScheme: 'light' });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`http://127.0.0.1:${address.port}`);
        await page.waitForSelector('[data-ready="true"]');
        await page.waitForFunction(
          () =>
            document.querySelector('#state')?.textContent === 'light/default'
        );

        const toggle = page.getByRole('button', {
          name: app.toggleLabel,
          exact: true,
        });

        const lightBackground = await toggle.evaluate(
          (element) => getComputedStyle(element).backgroundColor
        );

        assert.notEqual(
          lightBackground,
          'rgba(0, 0, 0, 0)',
          `${label}: semantic background did not resolve`
        );
        await toggle.click();
        await page.waitForFunction(
          () => document.querySelector('#state')?.textContent === 'dark/default'
        );

        await page.waitForFunction(
          ({ label, before }) => {
            const element = Array.from(
              document.querySelectorAll('button')
            ).find((button) => button.getAttribute('aria-label') === label);

            return (
              element && getComputedStyle(element).backgroundColor !== before
            );
          },
          {
            label: app.toggleLabel,
            before: lightBackground,
          }
        );

        const darkBackground = await toggle.evaluate(
          (element) => getComputedStyle(element).backgroundColor
        );

        assert.notEqual(
          darkBackground,
          lightBackground,
          `${label}: dark CSS did not change the semantic background`
        );
        await toggle.click();
        await page.waitForFunction(
          () =>
            document.querySelector('#state')?.textContent === 'light/default'
        );

        const appearance = page.getByRole('combobox', {
          name: 'Theme',
          exact: true,
        });

        await appearance.click();
        await page.getByRole('option', { name: 'Dark', exact: true }).click();
        await page.waitForFunction(
          () => document.querySelector('#state')?.textContent === 'dark/default'
        );

        const palette = page.getByRole('combobox', {
          name: 'Color theme',
          exact: true,
        });

        await palette.click();
        await page.getByRole('option', { name: 'Ocean', exact: true }).click();

        const light = page.getByRole('radio', {
          name: 'Light theme',
          exact: true,
        });

        await light.check();
        await light.focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(
          () => document.querySelector('#state')?.textContent === 'dark/ocean'
        );
        await page.screenshot({ path: join(evidence, `${label}.png`) });
        assert.deepEqual(errors, []);
        await page.close();
        await new Promise((resolveClosed) =>
          preview.httpServer.close(resolveClosed)
        );
        preview = undefined;
        results.push({
          framework,
          base,
          tailwind,
          language,
          components: selected.map((item) => item.name),
          types: true,
          productionBuild: true,
          css: true,
          browser: true,
          cli: true,
        });
        write(
          evidence,
          'summary.json',
          JSON.stringify(
            {
              checkedAt: new Date().toISOString(),
              webVersion,
              cliVersion,
              revision: registry.revision,
              cliGraphHarness:
                'packed CLI version/info/init-preview/init/add executed; production registry fetch transport redirected to local HTTP; injected RegistryClient graph also checked',
              dependencyIsolation:
                'packed runtime copied per fixture; existing compiler/framework/selected-primitive dependencies linked; Tailwind 3 and merge 2 installed in temporary toolchain',
              tailwind3: legacyRequire('tailwindcss/package.json').version,
              tailwind4: cssRequire('tailwindcss/package.json').version,
              results,
            },
            null,
            2
          )
        );
      }

  assert.equal(
    results.length,
    baseVariants().reduce(
      (total, { framework }) =>
        total + 2 * registryFrameworkLanguages(framework).length,
      0
    )
  );
  console.log(
    `All ${results.length * controls.length} emitted components passed. Evidence: ${evidence}`
  );
} finally {
  await browser?.close();

  if (preview)
    await new Promise((resolveClosed) =>
      preview.httpServer.close(resolveClosed)
    );

  if (registryServer)
    await new Promise((resolveClosed) => registryServer.close(resolveClosed));
  rmSync(temporary, { recursive: true, force: true });
}
