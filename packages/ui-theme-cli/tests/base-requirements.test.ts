// A base can require an app package version and a CSS layer. The fake base
// reaches the CLI through the manifest alone.
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  baseManifest,
  setBaseManifest,
  unmetRequirement,
  type BaseDefinition,
} from '../src/bases';
import { runCli } from '../src/commands/index';
import { declareLayer } from '../src/tailwind/index';
import type { RegistryGraph } from '../src/types';

const fake: BaseDefinition = {
  id: 'fake-kit',
  displayName: 'Fake Kit',
  shortName: 'Fake',
  frameworks: {
    react: {
      templates: 'react/fake-kit',
      packages: ['@fake-kit/react'],
      requires: {
        package: 'fake-peer',
        range: '>=19',
        note: 'Update fake-peer first.',
      },
      css: { layer: 'fake-kit' },
    },
  },
};

const roots: string[] = [];

let restore: () => void;

beforeEach(() => {
  restore = setBaseManifest([...baseManifest(), fake]);
});

afterEach(async () => {
  restore();
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
  );
});

const message = (found: string) =>
  `Fake Kit requires fake-peer >=19; found ${found}. Update fake-peer first.`;

describe('base requirements', () => {
  it.each([
    [{ installed: '19.1.0' }, undefined],
    [{ installed: '19.0.0-rc.1' }, undefined],
    [{ installed: '18.3.1', declared: '^19.0.0' }, message('fake-peer 18.3.1')],
    [{ declared: '^19.0.0' }, undefined],
    [{ declared: '^18.2.0' }, message('fake-peer ^18.2.0')],
    [{ declared: '^18 || ^19' }, undefined],
    [{ declared: 'workspace:*' }, undefined],
    [{ declared: 'workspace:^18.0.0' }, message('fake-peer ^18.0.0')],
    [{ declared: 'latest' }, undefined],
    [{}, message('no fake-peer')],
  ])('%j gives %s', (app, expected) => {
    expect(unmetRequirement('fake-kit', 'react', app)).toBe(expected);
  });

  it('ignores a base without requirements', () => {
    expect(unmetRequirement('base-ui', 'react', {})).toBeUndefined();
  });
});

describe('base CSS layers', () => {
  it.each([
    ['@import "tailwindcss";\n', '@layer fake-kit;\n@import "tailwindcss";\n'],
    [
      '@tailwind base;\n@tailwind components;\n',
      '@layer fake-kit;\n@tailwind base;\n@tailwind components;\n',
    ],
    [
      '@charset "utf-8";\n@import "tailwindcss";\n',
      '@charset "utf-8";\n@layer fake-kit;\n@import "tailwindcss";\n',
    ],
    [
      '@layer theme, base;\n@import "tailwindcss";\n',
      '@layer fake-kit;\n@layer theme, base;\n@import "tailwindcss";\n',
    ],
    ['@layer base, fake-kit;\n', '@layer base, fake-kit;\n'],
  ])('declares the layer first in %j', (source, expected) => {
    const once = declareLayer(source, 'fake-kit');

    expect(once).toBe(expected);
    expect(declareLayer(once, 'fake-kit')).toBe(once);
  });
});

async function app(peer?: string) {
  const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-'));
  roots.push(cwd);
  await mkdir(join(cwd, 'src'), { recursive: true });
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({
      name: 'consumer',
      dependencies: {
        vite: '7',
        react: '19',
        tailwindcss: '4.1.0',
        '@fake-kit/react': '1.0.0',
      },
    })
  );
  await writeFile(join(cwd, 'src/style.css'), '@import "tailwindcss";\n');
  await writeFile(
    join(cwd, 'tsconfig.json'),
    '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}'
  );
  await writeFile(
    join(cwd, 'src/main.tsx'),
    `import {createRoot} from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<App />);`
  );

  for (const [name, version] of [
    ['uitheme-web', '2.0.0'],
    ...(peer ? [['fake-peer', peer]] : []),
  ]) {
    await mkdir(join(cwd, 'node_modules', name), { recursive: true });
    await writeFile(
      join(cwd, 'node_modules', name, 'package.json'),
      JSON.stringify({ name, version })
    );
  }

  return cwd;
}

function io() {
  let output = '';

  const write = (text: string) => {
    output += text + '\n';
  };

  return { stdout: write, stderr: write, output: () => output };
}

function registry(base: string) {
  const graph: RegistryGraph = {
    manifest: {
      schemaVersion: 1,
      stable: {
        revision: 'abc12345',
        index: '/r/v1/abc12345/registry.json',
        webVersion: '^2.0.0',
        cliVersion: '^1.0.0',
      },
    },
    items: [
      {
        name: 'theme-toggle',
        type: 'registry:ui',
        title: 'Theme toggle',
        description: '',
        dependencies: [],
        registryDependencies: [],
        files: [
          {
            path: 'theme-toggle.tsx',
            content: 'export const ThemeToggle = () => null;',
            type: 'registry:ui',
          },
        ],
        meta: {
          uiTheme: {
            schemaVersion: 1,
            revision: 'abc12345',
            component: 'theme-toggle',
            framework: 'react',
            base,
            tailwind: 4,
            language: 'ts',
            webVersion: '^2.0.0',
            cliVersion: '^1.0.0',
          },
        },
      },
    ],
  };

  return {
    manifest: async () => graph.manifest,
    list: async () => graph.items,
    resolve: async () => graph,
  };
}

const runInstall = async () => {};

describe('CLI with a base that has requirements', () => {
  it('refuses init, add and diff before any write when the requirement fails', async () => {
    for (const peer of ['18.3.1', undefined]) {
      const cwd = await app(peer);
      const css = await readFile(join(cwd, 'src/style.css'), 'utf8');

      for (const args of [
        ['init'],
        ['add', 'theme-toggle'],
        ['diff', 'theme-toggle'],
      ]) {
        const out = io();

        expect(
          await runCli([...args, '--cwd', cwd, '--yes'], {
            ...out,
            runInstall,
            registry: registry('fake-kit'),
          })
        ).toBe(1);
        expect(out.output()).toContain(
          message(peer ? `fake-peer ${peer}` : 'no fake-peer')
        );
      }

      expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(css);
      await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
    }
  });

  it('reports the unmet requirement in info without failing', async () => {
    const cwd = await app('18.3.1'),
      out = io();

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(JSON.parse(out.output())).toMatchObject({
      base: 'fake-kit',
      unmetRequirement: message('fake-peer 18.3.1'),
    });
  });

  it('declares the layer once through init and add', async () => {
    const cwd = await app('19.0.0');

    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], { ...io(), runInstall })
    ).toBe(0);

    const css = await readFile(join(cwd, 'src/style.css'), 'utf8');
    expect(css.startsWith('@layer fake-kit;\n@import "tailwindcss";')).toBe(
      true
    );

    await writeFile(
      join(cwd, 'src/style.css'),
      css.replace('@layer fake-kit;\n', '')
    );

    const out = io();
    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--dry-run'], {
        ...out,
        registry: registry('fake-kit'),
      })
    ).toBe(0);
    expect(out.output()).toContain('src/style.css');

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--yes'], {
        ...io(),
        runInstall,
        registry: registry('fake-kit'),
      })
    ).toBe(0);
    expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(css);

    const again = io();
    expect(
      await runCli(['diff', 'theme-toggle', '--cwd', cwd], {
        ...again,
        registry: registry('fake-kit'),
      })
    ).toBe(0);
    expect(again.output()).not.toContain('style.css');
  });

  it('leaves the stylesheet of a base without a layer alone', async () => {
    const cwd = await app();

    expect(
      await runCli(['init', '--cwd', cwd, '--base', 'base-ui', '--yes'], {
        ...io(),
        runInstall,
      })
    ).toBe(0);

    const css = await readFile(join(cwd, 'src/style.css'), 'utf8');
    expect(css).not.toContain('@layer');

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--yes'], {
        ...io(),
        runInstall,
        registry: registry('base-ui'),
      })
    ).toBe(0);
    expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(css);
  });
});

async function reactApp(react: string, dependencies: Record<string, string>) {
  const cwd = await app();

  await mkdir(join(cwd, 'node_modules/react'), { recursive: true });
  await writeFile(
    join(cwd, 'node_modules/react/package.json'),
    JSON.stringify({ name: 'react', version: react })
  );

  const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));
  delete pkg.dependencies['@fake-kit/react'];
  Object.assign(pkg.dependencies, { react: `^${react}` }, dependencies);
  await writeFile(join(cwd, 'package.json'), JSON.stringify(pkg));

  return cwd;
}

describe('the UI SDK base', () => {
  it('is detected from @ui-sdk/react when no other primitive is installed', async () => {
    const cwd = await reactApp('19.1.0', { '@ui-sdk/react': '0.1.0-beta.2' }),
      out = io();

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(JSON.parse(out.output()).base).toBe('ui-sdk');

    const both = await reactApp('19.1.0', {
      '@ui-sdk/react': '0.1.0-beta.2',
      '@base-ui/react': '1.9.0',
    });

    const prompt: string[][] = [];

    await runCli(['init', '--cwd', both], {
      ...io(),
      select: async (_message, choices) => {
        prompt.push(choices);

        throw new Error('stop after the prompt');
      },
    });
    expect(prompt[0]).toContain('ui-sdk');
  });

  it('rejects React 18 before any write, with --base ui-sdk', async () => {
    const cwd = await reactApp('18.3.1', {}),
      out = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--base', 'ui-sdk', '--yes'], {
        ...out,
        runInstall,
      })
    ).toBe(1);
    expect(out.output()).toContain(
      'UI SDK requires react >=19; found react 18.3.1. Upgrade React to 19, or choose another base with --base.'
    );
    expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(
      '@import "tailwindcss";\n'
    );
  });

  it('accepts React 19 and declares @layer ui-sdk once', async () => {
    const cwd = await reactApp('19.1.0', {});

    for (let run = 0; run < 2; run++)
      expect(
        await runCli(['init', '--cwd', cwd, '--base', 'ui-sdk', '--yes'], {
          ...io(),
          runInstall,
        })
      ).toBe(0);

    const css = await readFile(join(cwd, 'src/style.css'), 'utf8');
    expect(css.startsWith('@layer ui-sdk;\n@import "tailwindcss";')).toBe(true);
    expect(css.match(/@layer ui-sdk;/g)).toHaveLength(1);

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--yes'], {
        ...io(),
        runInstall,
        registry: registry('ui-sdk'),
      })
    ).toBe(0);
    expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(css);
    expect(
      JSON.parse(await readFile(join(cwd, 'uitheme.json'), 'utf8')).base
    ).toBe('ui-sdk');
  });
  it('is detected from @ui-sdk/vue and declares @layer ui-sdk once in a Vue app', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-vue-')),
      out = io();

    roots.push(cwd);
    await mkdir(join(cwd, 'src'), { recursive: true });
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        dependencies: {
          vite: '7',
          vue: '^3.5.0',
          tailwindcss: '4.1.0',
          '@ui-sdk/vue': '0.1.0-beta.2',
        },
      })
    );
    await writeFile(join(cwd, 'src/style.css'), '@import "tailwindcss";\n');
    await writeFile(
      join(cwd, 'tsconfig.json'),
      '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}'
    );
    await writeFile(
      join(cwd, 'src/main.ts'),
      "import { createApp } from 'vue';\nimport './style.css';\ncreateApp({}).mount('#app');\n"
    );

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(JSON.parse(out.output()).base).toBe('ui-sdk');

    for (let run = 0; run < 2; run++)
      expect(
        await runCli(['init', '--cwd', cwd, '--base', 'ui-sdk', '--yes'], {
          ...io(),
          runInstall,
        })
      ).toBe(0);

    const css = await readFile(join(cwd, 'src/style.css'), 'utf8');
    expect(css.match(/@layer ui-sdk;/g)).toHaveLength(1);
  });
  it('rejects Solid 1 before any write in a Vite Solid app', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-solid1-')),
      out = io();

    roots.push(cwd);
    await mkdir(join(cwd, 'src'), { recursive: true });
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        dependencies: { vite: '7', 'solid-js': '^1.9.0', tailwindcss: '4.1.0' },
      })
    );
    await writeFile(join(cwd, 'src/index.css'), '@import "tailwindcss";\n');
    // the installed version wins over the repository's own solid-js.
    await mkdir(join(cwd, 'node_modules/solid-js'), { recursive: true });
    await writeFile(
      join(cwd, 'node_modules/solid-js/package.json'),
      '{"name":"solid-js","version":"1.9.5"}'
    );

    expect(
      await runCli(['init', '--cwd', cwd, '--base', 'ui-sdk', '--yes'], {
        ...out,
        runInstall,
      })
    ).toBe(1);
    expect(out.output()).toContain(
      'UI SDK requires solid-js >=2; found solid-js 1.9.5. Upgrade Solid to 2.0 or later.'
    );
    expect(await readFile(join(cwd, 'src/index.css'), 'utf8')).toBe(
      '@import "tailwindcss";\n'
    );
  });

  it('wraps the render() call of a Vite Solid app in the provider once', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-solid-')),
      out = io();

    roots.push(cwd);
    await mkdir(join(cwd, 'src'), { recursive: true });
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        type: 'module',
        dependencies: {
          'solid-js': '^2.0.0',
          '@solidjs/web': '^2.0.0',
          '@ui-sdk/solid': '0.1.0-beta.25',
        },
        devDependencies: { vite: '8', tailwindcss: '4.1.0' },
      })
    );
    await writeFile(join(cwd, 'src/index.css'), '@import "tailwindcss";\n');
    await writeFile(
      join(cwd, 'tsconfig.json'),
      '{"compilerOptions":{"jsx":"preserve","jsxImportSource":"@solidjs/web","paths":{"@/*":["./src/*"]}}}'
    );
    await writeFile(
      join(cwd, 'src/index.tsx'),
      "import { render } from '@solidjs/web';\nimport './index.css';\nimport App from './App';\n\nrender(() => <App />, document.getElementById('root')!);\n"
    );

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(JSON.parse(out.output())).toMatchObject({
      framework: 'vite-solid',
      base: 'ui-sdk',
    });

    const installed: string[] = [];

    for (let run = 0; run < 2; run++)
      expect(
        await runCli(['init', '--cwd', cwd, '--yes'], {
          ...io(),
          runInstall: async (_profile, dependencies) => {
            installed.push(...dependencies);
          },
        })
      ).toBe(0);

    expect(installed).toEqual(
      expect.arrayContaining(['@ui-theme/core', '@ui-theme/solid'])
    );
    expect(installed.some((name) => name.startsWith('uitheme-web'))).toBe(
      false
    );

    const entry = await readFile(join(cwd, 'src/index.tsx'), 'utf8');

    expect(entry).toContain(
      "import { UIThemeProvider } from '@ui-theme/solid';"
    );
    expect(entry).toContain(
      `render(() => <UIThemeProvider defaultTheme="system" defaultColorTheme="default" colorThemes={['default']}><App /></UIThemeProvider>, document.getElementById('root')!);`
    );
    expect(entry.match(/<UIThemeProvider/g)).toHaveLength(1);
    expect(
      (await readFile(join(cwd, 'src/index.css'), 'utf8')).match(
        /@layer ui-sdk;/g
      )
    ).toHaveLength(1);
  });

  it('adds the provider to an Angular app config once and refuses JavaScript', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-angular-')),
      out = io();

    roots.push(cwd);
    await mkdir(join(cwd, 'src/app'), { recursive: true });
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        dependencies: {
          '@angular/core': '^22.0.0',
          '@ui-sdk/angular': '0.1.0-beta.25',
        },
        devDependencies: { tailwindcss: '4.1.0' },
      })
    );
    // the installed version wins over the repository's own angular.
    await mkdir(join(cwd, 'node_modules/@angular/core'), { recursive: true });
    await writeFile(
      join(cwd, 'node_modules/@angular/core/package.json'),
      '{"name":"@angular/core","version":"22.3.0"}'
    );
    await writeFile(join(cwd, 'src/styles.css'), '@import "tailwindcss";\n');
    await writeFile(
      join(cwd, 'tsconfig.json'),
      '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}'
    );
    await writeFile(
      join(cwd, 'src/app/app.config.ts'),
      "import { ApplicationConfig } from '@angular/core';\n\nexport const appConfig: ApplicationConfig = {\n  providers: [],\n};\n"
    );

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(JSON.parse(out.output())).toMatchObject({
      framework: 'angular',
      base: 'ui-sdk',
      language: 'ts',
    });

    const installed: string[] = [];

    for (let run = 0; run < 2; run++)
      expect(
        await runCli(['init', '--cwd', cwd, '--yes'], {
          ...io(),
          runInstall: async (_profile, dependencies) => {
            installed.push(...dependencies);
          },
        })
      ).toBe(0);

    expect(installed).toEqual(
      expect.arrayContaining(['@ui-theme/core', '@ui-theme/angular'])
    );
    expect(installed.some((name) => name.startsWith('uitheme-web'))).toBe(
      false
    );

    const config = await readFile(join(cwd, 'src/app/app.config.ts'), 'utf8');

    expect(config).toContain(
      "import { provideUITheme } from '@ui-theme/angular';"
    );
    expect(config.match(/provideUITheme\(\{/g)).toHaveLength(1);
    expect(
      (await readFile(join(cwd, 'src/styles.css'), 'utf8')).match(
        /@layer ui-sdk;/g
      )
    ).toHaveLength(1);

    const js = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--language', 'js', '--yes'], {
        ...js,
        runInstall,
      })
    ).toBe(1);
    expect(js.output()).toContain(
      'Angular controls are available in TypeScript only.'
    );
  });

  it('rejects Angular 20 before any write', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-angular20-')),
      out = io();

    roots.push(cwd);
    await mkdir(join(cwd, 'node_modules/@angular/core'), { recursive: true });
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        dependencies: { '@angular/core': '^20.0.0', tailwindcss: '4.1.0' },
      })
    );
    await writeFile(
      join(cwd, 'node_modules/@angular/core/package.json'),
      '{"name":"@angular/core","version":"20.3.0"}'
    );
    await mkdir(join(cwd, 'src'), { recursive: true });
    await writeFile(join(cwd, 'src/styles.css'), '@import "tailwindcss";\n');
    await writeFile(join(cwd, 'tsconfig.json'), '{}');

    expect(
      await runCli(['init', '--cwd', cwd, '--base', 'ui-sdk', '--yes'], {
        ...out,
        runInstall,
      })
    ).toBe(1);
    expect(out.output()).toContain(
      'UI SDK requires @angular/core >=21; found @angular/core 20.3.0. Upgrade Angular to 21 or later.'
    );
    expect(await readFile(join(cwd, 'src/styles.css'), 'utf8')).toBe(
      '@import "tailwindcss";\n'
    );
  });

  it('sets up a SvelteKit app with $lib paths, server hooks and a provider layout', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'uitheme-base-sveltekit-')),
      out = io();

    roots.push(cwd);
    await mkdir(join(cwd, 'src/routes'), { recursive: true });
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        type: 'module',
        devDependencies: {
          '@sveltejs/kit': '2.70.4',
          svelte: '^5.33.0',
          vite: '7',
          tailwindcss: '4.1.0',
          '@ui-sdk/svelte': '0.1.0-beta.25',
        },
      })
    );
    await writeFile(join(cwd, 'src/app.css'), '@import "tailwindcss";\n');
    await writeFile(
      join(cwd, 'tsconfig.json'),
      '{"extends":"./.svelte-kit/tsconfig.json"}'
    );
    const before = io();

    expect(await runCli(['info', '--cwd', cwd], before)).toBe(1);
    expect(before.output()).toContain('Run npx svelte-kit sync');

    // svelte-kit sync writes this file when the app installs.
    await mkdir(join(cwd, '.svelte-kit'));
    await writeFile(
      join(cwd, '.svelte-kit/tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          paths: { $lib: ['../src/lib'], '$lib/*': ['../src/lib/*'] },
        },
      })
    );

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(JSON.parse(out.output())).toMatchObject({
      framework: 'sveltekit',
      base: 'ui-sdk',
    });

    const installed: string[] = [];

    for (let run = 0; run < 2; run++)
      expect(
        await runCli(['init', '--cwd', cwd, '--yes'], {
          ...io(),
          runInstall: async (_profile, dependencies) => {
            installed.push(...dependencies);
          },
        })
      ).toBe(0);

    const read = (path: string) => readFile(join(cwd, path), 'utf8');

    expect(installed).toEqual(
      expect.arrayContaining(['@ui-theme/core', '@ui-theme/svelte'])
    );
    expect(installed.some((name) => name.startsWith('uitheme-web'))).toBe(
      false
    );
    expect(await read('src/hooks.server.ts')).toContain(
      "import { uiThemeHandle } from '@ui-theme/svelte/sveltekit';"
    );
    expect(await read('src/hooks.server.ts')).toContain('uiThemeHandle(');
    expect(await read('src/routes/+layout.server.ts')).toContain(
      'readUITheme(cookies'
    );
    expect(await read('src/routes/+layout.svelte')).toContain(
      'provideUITheme(() => ({ ...data.uiTheme, storage: cookieStorage }))'
    );
    expect(await read('src/routes/+layout.svelte')).toContain(
      "import { provideUITheme } from '@ui-theme/svelte';"
    );
    expect(await read('src/routes/+layout.svelte')).not.toContain(
      'svelte-ignore'
    );
    expect(await read('src/lib/utils.ts')).toContain('export function cn');
    expect(JSON.parse(await read('uitheme.json'))).toMatchObject({
      aliasPrefix: '$lib',
      componentsDir: 'src/lib/components/ui',
    });
    expect((await read('src/app.css')).match(/@layer ui-sdk;/g)).toHaveLength(
      1
    );
  });
});
