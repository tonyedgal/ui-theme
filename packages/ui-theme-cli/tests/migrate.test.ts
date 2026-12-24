import { mkdtemp, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { afterEach, expect, test } from 'vitest';
import pkg from '../package.json' with { type: 'json' };
import { runMigration } from '../src/commands/migrate.ts';

const nativeRange = `^${pkg.version}`;

const roots: string[] = [];

async function fixture(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), 'uitheme-migrate-'));
  roots.push(root);

  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, name)), { recursive: true });
    await writeFile(join(root, name), content);
  }

  return root;
}

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
  );
});

const hash = (text: string) => createHash('sha256').update(text).digest('hex');

test('preview reports migration without changing files or unrelated string literals', async () => {
  const source = `// '@ui-theme/web/react'\nimport { useTheme } from '@ui-theme/web/react';\nconst example = '@ui-theme/web/react';\n`;

  const root = await fixture({
    'package.json':
      '{"dependencies":{"@ui-theme/web":"^1.0.0","uitheme-vue":"^1.0.0"}}\n',
    'src.ts': source,
  });

  const output: string[] = [];
  expect(
    await runMigration(['--cwd', root, '--dry-run'], {
      stdout: (text) => output.push(text),
    })
  ).toBe(0);
  expect(output.join('\n')).toContain('src.ts');
  expect(output.join('\n')).toContain(
    'Dependencies: @ui-theme/core@^2.4.0 @ui-theme/react@^2.4.0.'
  );
  expect(await readFile(join(root, 'src.ts'), 'utf8')).toBe(source);
  expect(await runMigration(['--cwd', root, '--yes'], {})).toBe(0);
  expect(await readFile(join(root, 'src.ts'), 'utf8')).toBe(
    source.replace("from '@ui-theme/web/react'", "from '@ui-theme/react'")
  );
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({ '@ui-theme/core': '^2.4.0', '@ui-theme/react': '^2.4.0' });
});

test('Vue SFC imports and Nuxt module entries migrate while template text and comments remain exact', async () => {
  const source = `<script setup lang="ts">\n// keep uitheme-vue here\nimport { useTheme } from 'uitheme-vue';\nimport { getThemeScript } from 'uitheme-vue/bootstrap';\n</script>\n<template><p>uitheme-vue</p></template>\n`;

  const root = await fixture({
    'package.json': '{\n  "dependencies": { "uitheme-vue": "^1.0.0" }\n}\n',
    'App.vue': source,
    'nuxt.config.ts': `export default defineNuxtConfig({ modules: ['uitheme-vue/nuxt'] });\n`,
  });

  expect(await runMigration(['--cwd', root, '--yes'], {})).toBe(0);
  expect(await readFile(join(root, 'App.vue'), 'utf8')).toBe(
    source
      .replace("from 'uitheme-vue'", "from '@ui-theme/vue'")
      .replace("from 'uitheme-vue/bootstrap'", "from '@ui-theme/vue/bootstrap'")
  );
  expect(await readFile(join(root, 'nuxt.config.ts'), 'utf8')).toContain(
    "'@ui-theme/vue/nuxt'"
  );
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({ '@ui-theme/core': '^2.4.0', '@ui-theme/vue': '^2.4.0' });
});

test('missing local controls and custom props stop all writes with actionable manual status', async () => {
  const source = `import { UIThemeProvider, UIThemeSwitcher } from 'uitheme-web/react';\nexport const App = () => <UIThemeProvider><UIThemeSwitcher duration={500} /></UIThemeProvider>;\n`;
  const manifest = '{"dependencies":{"uitheme-web":"^1.0.0"}}';
  const root = await fixture({ 'package.json': manifest, 'App.tsx': source });
  const errors: string[] = [];
  expect(
    await runMigration(['--cwd', root, '--yes'], {
      stderr: (text) => errors.push(text),
    })
  ).toBe(2);
  expect(errors.join('\n')).toMatch(/manual-required/);
  expect(errors.join('\n')).toMatch(/UIThemeSwitcher/);
  expect(errors.join('\n')).toMatch(/install @ui-theme\/core/i);
  expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest);
  expect(await readFile(join(root, 'App.tsx'), 'utf8')).toBe(source);
});

test('bare controls use verified installed controls and preserve local identifiers', async () => {
  const local = `export function ThemeSelector() { return null; }\n`;
  const source = `import { UIThemeProvider, UIThemeSwitcher as Switcher } from 'uitheme-web/react';\nexport const App = () => <UIThemeProvider><Switcher /></UIThemeProvider>;\n`;

  const root = await fixture({
    'package.json': '{"dependencies":{"uitheme-web":"^1.0.0"}}',
    'App.tsx': source,
    'components/ui/theme-selector.tsx': local,
    'uitheme.json': JSON.stringify({
      schemaVersion: 1,
      installed: {
        'theme-selector': {
          revision: 'a'.repeat(64),
          files: [
            {
              path: 'components/ui/theme-selector.tsx',
              hash: hash(local),
            },
          ],
        },
      },
    }),
  });

  expect(await runMigration(['--cwd', root, '--yes'], {})).toBe(0);
  const migrated = await readFile(join(root, 'App.tsx'), 'utf8');
  expect(migrated).toContain(
    `import { ThemeSelector as Switcher } from './components/ui/theme-selector';`
  );
  expect(migrated).toContain('<Switcher />');
  expect(migrated).not.toContain('UIThemeSwitcher');
  expect(
    await readFile(join(root, 'components/ui/theme-selector.tsx'), 'utf8')
  ).toBe(local);
});

test('--yes never accepts a modified installed control as a known mapping', async () => {
  const source = `import { UIThemeProvider, UIThemeSwitcher } from 'uitheme-web/react';\nexport const App = () => <UIThemeProvider><UIThemeSwitcher /></UIThemeProvider>;`;

  const root = await fixture({
    'package.json': '{}',
    'App.tsx': source,
    'components/ui/theme-selector.tsx': 'edited',
    'uitheme.json': JSON.stringify({
      schemaVersion: 1,
      installed: {
        'theme-selector': {
          revision: 'a'.repeat(64),
          files: [
            {
              path: 'components/ui/theme-selector.tsx',
              hash: hash('original'),
            },
          ],
        },
      },
    }),
  });

  expect(await runMigration(['--cwd', root, '--yes'], {})).toBe(2);
  expect(await readFile(join(root, 'App.tsx'), 'utf8')).toBe(source);
});

test('@ui-theme/web 2.x is a different package and stays unchanged', async () => {
  const manifest = '{"dependencies":{"@ui-theme/web":"^2.0.0"}}\n';
  const source = `import { register } from '@ui-theme/web';\n`;
  const root = await fixture({ 'package.json': manifest, 'main.ts': source });

  expect(await runMigration(['--cwd', root, '--yes'], {})).toBe(0);
  expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest);
  expect(await readFile(join(root, 'main.ts'), 'utf8')).toBe(source);
});

const nextApp = `import { NextUIThemeProvider } from 'uitheme-web/next';\nimport { getThemeScript } from 'uitheme-web/next/server';\nimport { useUITheme } from 'uitheme-web/react';\nimport { buildServerThemeData } from 'uitheme-web/tanstack';\nimport { createThemeController } from 'uitheme-web';\nimport type { Theme } from 'uitheme-web/core';\nconst lazy = () => import('uitheme-web/react');\n`;

test('migrate packages moves every entry point and is idempotent', async () => {
  const root = await fixture({
    'package.json':
      '{\n  "dependencies": {\n    "next": "^16.0.0",\n    "uitheme-web": "^2.3.0"\n  }\n}\n',
    'app/layout.tsx': nextApp,
    'vite.config.ts': `import { themeScript } from 'uitheme-web/vite';\n`,
  });

  const output: string[] = [];

  expect(
    await runMigration(['packages', root], {
      stdout: (text) => output.push(text),
    })
  ).toBe(0);
  expect(output.join('\n')).toContain('Migration status: preview.');
  expect(await readFile(join(root, 'app/layout.tsx'), 'utf8')).toBe(nextApp);

  expect(await runMigration(['packages', root, '--yes'], {})).toBe(0);
  expect(await readFile(join(root, 'app/layout.tsx'), 'utf8')).toBe(
    `import { NextUIThemeProvider } from '@ui-theme/react/next';\nimport { getThemeScript } from '@ui-theme/react/next/server';\nimport { useUITheme } from '@ui-theme/react';\nimport { buildServerThemeData } from '@ui-theme/react/tanstack';\nimport { createThemeController } from '@ui-theme/core';\nimport type { Theme } from '@ui-theme/core';\nconst lazy = () => import('@ui-theme/react');\n`
  );
  expect(await readFile(join(root, 'vite.config.ts'), 'utf8')).toBe(
    `import { themeScript } from '@ui-theme/core/vite';\n`
  );
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({
    next: '^16.0.0',
    '@ui-theme/core': '^2.4.0',
    '@ui-theme/react': '^2.4.0',
  });

  const again: string[] = [];
  expect(
    await runMigration(['packages', root, '--yes'], {
      stdout: (text) => again.push(text),
    })
  ).toBe(0);
  expect(again.join('\n')).toContain('Nothing to migrate');
});

test('migrate packages moves a Nuxt app to @ui-theme/vue', async () => {
  const root = await fixture({
    'package.json': '{"dependencies":{"nuxt":"^4.0.0","uitheme-web":"^2.5.1"}}',
    'nuxt.config.ts': `export default defineNuxtConfig({ modules: ['uitheme-web/nuxt'] });\n`,
    'app/app.vue': `<script setup lang="ts">\nimport { useUITheme } from 'uitheme-web/vue';\n</script>\n<template><p>uitheme-web/vue</p></template>\n`,
  });

  expect(await runMigration(['packages', '--cwd', root, '--yes'], {})).toBe(0);
  expect(await readFile(join(root, 'nuxt.config.ts'), 'utf8')).toContain(
    "modules: ['@ui-theme/vue/nuxt']"
  );
  expect(await readFile(join(root, 'app/app.vue'), 'utf8')).toBe(
    `<script setup lang="ts">\nimport { useUITheme } from '@ui-theme/vue';\n</script>\n<template><p>uitheme-web/vue</p></template>\n`
  );
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({
    nuxt: '^4.0.0',
    '@ui-theme/core': '^2.5.1',
    '@ui-theme/vue': '^2.5.1',
  });
});

test('migrate packages keeps uitheme-web while a file still imports it', async () => {
  const root = await fixture({
    'package.json':
      '{"dependencies":{"react":"^19.0.0","uitheme-web":"^2.3.0"}}',
    'a.tsx': `import { useUITheme } from 'uitheme-web/react';\n`,
    'b.ts': `import x from 'uitheme-web/package.json';\n`,
  });

  const errors: string[] = [];

  expect(
    await runMigration(['packages', root, '--yes'], {
      stderr: (text) => errors.push(text),
    })
  ).toBe(2);
  expect(errors.join('\n')).toContain('b.ts');
  expect(await readFile(join(root, 'a.tsx'), 'utf8')).toBe(
    `import { useUITheme } from '@ui-theme/react';\n`
  );
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({
    react: '^19.0.0',
    'uitheme-web': '^2.3.0',
    '@ui-theme/core': '^2.4.0',
    '@ui-theme/react': '^2.4.0',
  });
});

test('migrate packages previews and moves every native entry without adding web packages', async () => {
  const manifest =
    '{"dependencies":{"react-native":"^0.88.0","uitheme-rn":"^1.0.4"}}\n';

  const source = `import { UIThemeProvider } from 'uitheme-rn';
export { createThemeStore } from 'uitheme-rn/core';
export * from 'uitheme-rn/expo';
import type { UITheme } from 'uitheme-rn/nativewind';
const lazy = () => import('uitheme-rn/uniwind');
const reanimated = require('uitheme-rn/reanimated');
const transitions = require('uitheme-rn/transitions');
const info = require('uitheme-rn/package.json');
const storageKey = 'uitheme-rn:preferences';
`;

  const root = await fixture({ 'package.json': manifest, 'App.tsx': source });
  const output: string[] = [];

  expect(
    await runMigration(['packages', root, '--json'], {
      stdout: (text) => output.push(text),
    })
  ).toBe(0);
  expect(JSON.parse(output[0])).toMatchObject({
    status: 'preview',
    dependencies: [`@ui-theme/react-native@${nativeRange}`],
    remaining: [],
  });

  const text: string[] = [];
  expect(
    await runMigration(['packages', root], {
      stdout: (line) => text.push(line),
    })
  ).toBe(0);
  expect(text.join('\n')).toContain(
    'Dependencies: @ui-theme/react-native@^2.5.0.'
  );
  expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest);
  expect(await readFile(join(root, 'App.tsx'), 'utf8')).toBe(source);

  expect(await runMigration(['packages', root, '--yes'], {})).toBe(0);
  expect(await readFile(join(root, 'App.tsx'), 'utf8')).toBe(
    source.replaceAll(/'uitheme-rn(?=['/])/g, "'@ui-theme/react-native")
  );
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({
    'react-native': '^0.88.0',
    '@ui-theme/react-native': nativeRange,
  });

  const again: string[] = [];
  expect(
    await runMigration(['packages', root, '--json', '--yes'], {
      stdout: (text) => again.push(text),
    })
  ).toBe(0);
  expect(JSON.parse(again[0])).toMatchObject({
    status: 'nothing-to-do',
    files: [],
    dependencies: [],
  });
});

test('migrate packages keeps each legacy dependency only when its own imports remain', async () => {
  const root = await fixture({
    'package.json':
      '{"dependencies":{"uitheme-web":"^2.3.0","uitheme-rn":"^1.0.4"}}',
    'web.ts': "import { useUITheme } from 'uitheme-web/react';\n",
    'native.ts': "import { UIThemeProvider } from 'uitheme-rn';\n",
    'unknown.ts': "import x from 'uitheme-rn/unknown';\n",
  });

  const errors: string[] = [];
  const output: string[] = [];

  expect(
    await runMigration(['packages', root, '--yes', '--json'], {
      stderr: (text) => errors.push(text),
      stdout: (text) => output.push(text),
    })
  ).toBe(2);
  expect(errors.join('\n')).toContain('unknown.ts');
  expect(errors.join('\n')).toContain('uitheme-rn');
  expect(JSON.parse(output[0])).toMatchObject({
    status: 'manual-required',
    remaining: ['unknown.ts'],
    dependencies: expect.arrayContaining([
      '@ui-theme/core@^2.4.0',
      '@ui-theme/react@^2.4.0',
      `@ui-theme/react-native@${nativeRange}`,
    ]),
  });
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).dependencies
  ).toEqual({
    'uitheme-rn': '^1.0.4',
    '@ui-theme/core': '^2.4.0',
    '@ui-theme/react': '^2.4.0',
    '@ui-theme/react-native': nativeRange,
  });
  expect(await readFile(join(root, 'native.ts'), 'utf8')).toBe(
    "import { UIThemeProvider } from '@ui-theme/react-native';\n"
  );
  expect(await readFile(join(root, 'unknown.ts'), 'utf8')).toBe(
    "import x from 'uitheme-rn/unknown';\n"
  );
});

test('migrate packages preserves native dependency fields and an existing scoped version', async () => {
  const root = await fixture({
    'package.json': JSON.stringify({
      dependencies: { '@ui-theme/react-native': '^2.6.0' },
      devDependencies: { 'uitheme-rn': '^1.0.4' },
      peerDependencies: { 'uitheme-rn': '^1.0.4' },
      optionalDependencies: { 'uitheme-rn': '^1.0.4' },
    }),
    'native.ts': "import { UIThemeProvider } from 'uitheme-rn';\n",
  });

  expect(await runMigration(['packages', root, '--yes'], {})).toBe(0);
  expect(
    JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  ).toEqual({
    dependencies: { '@ui-theme/react-native': '^2.6.0' },
    devDependencies: {},
    peerDependencies: {},
    optionalDependencies: {},
  });

  const peer = await fixture({
    'package.json': '{"peerDependencies":{"uitheme-rn":"^1.0.4"}}',
  });

  expect(await runMigration(['packages', peer, '--yes'], {})).toBe(0);
  expect(
    JSON.parse(await readFile(join(peer, 'package.json'), 'utf8'))
  ).toEqual({
    peerDependencies: { '@ui-theme/react-native': nativeRange },
  });
});

test('migrate packages warns when rewritten native imports have no declared dependency', async () => {
  const source = "import { UIThemeProvider } from 'uitheme-rn';\n";

  const run = async (dependencies: Record<string, string>) => {
    const root = await fixture({
      'package.json': JSON.stringify({ dependencies }),
      'App.tsx': source,
    });

    const errors: string[] = [];

    const code = await runMigration(['packages', root], {
      stdout: () => {},
      stderr: (text) => errors.push(text),
    });

    return { code, errors: errors.join('\n') };
  };

  const undeclared = await run({ 'react-native': '^0.88.0' });
  expect(undeclared.code).toBe(0);
  expect(undeclared.errors).toContain(`@ui-theme/react-native@${nativeRange}`);
  expect((await run({ 'uitheme-rn': '^1.0.4' })).errors).toBe('');
  expect((await run({ '@ui-theme/react-native': '^2.6.0' })).errors).toBe('');
});

test('migrate packages rewrites the module name in test mocks', async () => {
  const mocks = `jest.mock('uitheme-rn', () => ({ ...jest.requireActual('uitheme-rn') }));
vi.mock('uitheme-rn/expo', () => ({}));
`;

  const root = await fixture({
    'package.json': '{"dependencies":{"uitheme-rn":"^1.0.4"}}',
    'App.test.tsx': mocks,
    'other.ts': "analytics.mock('uitheme-rn');\n",
  });

  const errors: string[] = [];
  expect(
    await runMigration(['packages', root, '--yes'], {
      stdout: () => {},
      stderr: (text) => errors.push(text),
    })
  ).toBe(2);
  expect(await readFile(join(root, 'App.test.tsx'), 'utf8')).toBe(
    mocks.replaceAll('uitheme-rn', '@ui-theme/react-native')
  );
  expect(errors.join('\n')).toContain('other.ts');
  expect(errors.join('\n')).not.toContain('App.test.tsx');
});

test('migrate packages skips native project folders but not source folders with the same name', async () => {
  const source = "import { UIThemeProvider } from 'uitheme-rn';\n";

  const skipped = [
    'ios/Pods/bundle.js',
    'android/app/build.js',
    '.expo/types/router.ts',
    'apps/mobile/ios/main.js',
  ];

  const root = await fixture({
    'package.json': '{"dependencies":{"uitheme-rn":"^1.0.4"}}',
    'apps/mobile/package.json': '{}',
    'src/ios/Header.tsx': source,
    'src/android/Header.tsx': source,
    ...Object.fromEntries(skipped.map((file) => [file, source])),
  });

  expect(
    await runMigration(['packages', root, '--yes'], { stdout: () => {} })
  ).toBe(0);

  for (const file of skipped)
    expect(await readFile(join(root, file), 'utf8')).toBe(source);

  for (const file of ['src/ios/Header.tsx', 'src/android/Header.tsx'])
    expect(await readFile(join(root, file), 'utf8')).toContain(
      "'@ui-theme/react-native'"
    );
});
