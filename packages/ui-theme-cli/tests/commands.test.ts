import {
  chmod,
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  writeFile,
  rm,
} from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { baseFlagHint } from '../src/bases';
import { runCli } from '../src/commands/index';
import type { InstallRunner } from '../src/install/index';
import type { RegistryGraph } from '../src/types';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
  );
});

async function fixture(framework = 'vite-react') {
  const cwd = await mkdtemp(join(tmpdir(), 'uitheme-command-'));
  roots.push(cwd);

  const deps =
    framework === 'next'
      ? { next: '16.0.0', react: '19' }
      : framework === 'nuxt'
        ? { nuxt: '4.0.0', vue: '3' }
        : framework === 'tanstack'
          ? { '@tanstack/react-start': '1.0.0', react: '19' }
          : framework === 'vite-vue'
            ? { vite: '7', vue: '3' }
            : { vite: '7', react: '19' };

  await mkdir(join(cwd, 'src'), { recursive: true });
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({
      name: 'consumer',
      dependencies: { ...deps, tailwindcss: '4.1.0' },
    })
  );
  await writeFile(join(cwd, 'src/style.css'), '@import "tailwindcss";\n');
  await writeFile(
    join(cwd, 'tsconfig.json'),
    '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}'
  );

  if (framework === 'next') {
    await mkdir(join(cwd, 'src/app'), { recursive: true });
    await writeFile(
      join(cwd, 'src/app/layout.tsx'),
      `export default function RootLayout({children}: {children:React.ReactNode}) { return <html lang="en"><body className="keep">{children}</body></html>; }`
    );
  } else if (framework === 'tanstack') {
    await mkdir(join(cwd, 'src/routes'), { recursive: true });
    await writeFile(
      join(cwd, 'src/routes/__root.tsx'),
      `import { HeadContent, Scripts } from '@tanstack/react-router';\nfunction RootDocument({children}) { return <html><head><HeadContent /></head><body>{children}<Scripts /></body></html>; }`
    );
  } else if (framework === 'nuxt')
    await writeFile(
      join(cwd, 'nuxt.config.ts'),
      `export default defineNuxtConfig({modules:['existing'],css:['~/src/style.css']});`
    );
  else if (framework === 'vite-vue')
    await writeFile(
      join(cwd, 'src/main.ts'),
      `import {createApp} from 'vue';\nimport App from './App.vue';\ncreateApp(App).mount('#app');`
    );
  else
    await writeFile(
      join(cwd, 'src/main.tsx'),
      `import {createRoot} from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<App />);`
    );

  return cwd;
}

function io() {
  let output = '';

  return {
    stdout: (text: string) => {
      output += text + '\n';
    },
    stderr: (text: string) => {
      output += text + '\n';
    },
    output: () => output,
  };
}

describe('CLI commands in existing applications', () => {
  it('reports the actual package version', async () => {
    const out = io();

    const pkg = JSON.parse(
      await readFile(new URL('../package.json', import.meta.url), 'utf8')
    );

    expect(await runCli(['--version'], out)).toBe(0);
    expect(out.output()).toContain(pkg.version);
  });
  it.each(['init', 'add'])(
    '%s sends Expo and React Native apps to the Expo guide',
    async (command) => {
      for (const name of ['expo', 'react-native']) {
        const cwd = await mkdtemp(join(tmpdir(), 'uitheme-native-'));
        roots.push(cwd);
        await writeFile(
          join(cwd, 'package.json'),
          JSON.stringify({ dependencies: { [name]: '*', react: '19' } })
        );
        const out = io();
        expect(await runCli([command, '--cwd', cwd, '--yes'], out)).toBe(1);
        expect(out.output()).toContain(
          'https://www.ui-theme.dev/docs/guides/expo'
        );
        expect(await readdir(cwd)).toEqual(['package.json']);
      }
    }
  );
  it('rejects an installed v1 web runtime before contacting the registry', async () => {
    const cwd = await appWithRuntime('1.4.0'),
      out = io();

    const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));
    pkg.dependencies['uitheme-web'] = '^1.4.0';
    await writeFile(join(cwd, 'package.json'), JSON.stringify(pkg));
    let contacted = false;

    const registry = {
      manifest: async () => {
        contacted = true;
        throw Error('unexpected network');
      },
      list: async () => {
        contacted = true;
        throw Error('unexpected network');
      },
      resolve: async () => {
        contacted = true;
        throw Error('unexpected network');
      },
    };

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--yes'], {
        ...out,
        registry,
      })
    ).toBe(1);
    expect(contacted).toBe(false);
    expect(out.output()).toMatch(/migration|incompatible/i);
  });
  it('shows info without project mutation', async () => {
    const cwd = await fixture(),
      out = io();

    expect(await runCli(['info', '--cwd', cwd], out)).toBe(0);
    expect(out.output()).toContain('vite-react');
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it.each(['vite-react', 'vite-vue', 'next', 'tanstack', 'nuxt'])(
    'initializes %s with provider wiring and preserves existing sources',
    async (framework) => {
      const cwd = await fixture(framework),
        out = io();

      expect(
        await runCli(['init', '--cwd', cwd, '--yes'], {
          ...out,
          runInstall: async () => {},
        })
      ).toBe(0);
      expect(out.output()).toContain('complete');

      const saved = JSON.parse(
        await readFile(join(cwd, 'uitheme.json'), 'utf8')
      );

      expect(saved.framework).toBe(framework);
      expect(saved.cssFile).toBe('src/style.css');
      const css = await readFile(join(cwd, 'src/style.css'), 'utf8');
      expect(css).toContain('--color-background: var(--background)');

      const source = await readFile(
        join(
          cwd,
          framework === 'next'
            ? 'src/app/layout.tsx'
            : framework === 'tanstack'
              ? 'src/routes/__root.tsx'
              : framework === 'nuxt'
                ? 'nuxt.config.ts'
                : framework === 'vite-vue'
                  ? 'src/main.ts'
                  : 'src/main.tsx'
        ),
        'utf8'
      );

      expect(source).toContain(
        framework === 'nuxt'
          ? '@ui-theme/vue/nuxt'
          : framework === 'vite-vue'
            ? 'createUITheme'
            : '<ThemeProvider>'
      );

      if (framework === 'next') expect(source).toContain('className="keep"');

      if (framework === 'tanstack') expect(source).toContain('<Scripts />');
      const second = io();
      expect(
        await runCli(['init', '--cwd', cwd, '--yes'], {
          ...second,
          runInstall: async () => {},
        })
      ).toBe(0);
      expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(css);
      expect(
        await readFile(
          join(
            cwd,
            framework === 'next'
              ? 'src/app/layout.tsx'
              : framework === 'tanstack'
                ? 'src/routes/__root.tsx'
                : framework === 'nuxt'
                  ? 'nuxt.config.ts'
                  : framework === 'vite-vue'
                    ? 'src/main.ts'
                    : 'src/main.tsx'
          ),
          'utf8'
        )
      ).toBe(source);
    }
  );
  it('wires the TanStack Start head script and provider', async () => {
    const cwd = await fixture('tanstack');

    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...io(),
        runInstall: async () => {},
      })
    ).toBe(0);

    const root = await readFile(join(cwd, 'src/routes/__root.tsx'), 'utf8'),
      wrapper = await readFile(
        join(cwd, 'src/components/theme-provider.tsx'),
        'utf8'
      );

    expect(root).toContain(
      "import { ThemeProvider, ThemeScript } from '../components/theme-provider';"
    );
    expect(root).toContain(
      '<html suppressHydrationWarning><head><ThemeScript /><HeadContent /></head><body><ThemeProvider>{children}<Scripts /></ThemeProvider></body>'
    );
    expect(wrapper).toContain(
      "import { TanStackStartThemeScript, TanStackUIThemeProvider } from '@ui-theme/react';"
    );
    expect(wrapper).toContain('systemThemeMode="js"');
    expect(wrapper).toContain('export function ThemeScript()');
  });
  it.each([
    ['upgrades', ''],
    ['keeps an edited', ' animationType="fade"'],
  ])('%s older TanStack wrapper from an earlier init', async (_name, extra) => {
    const cwd = await fixture('tanstack'),
      old = `import { UIThemeProvider } from 'uitheme-web/react';\nimport type { ReactNode } from 'react';\n\nexport function ThemeProvider({ children }: { children: ReactNode }) {\n  return <UIThemeProvider defaultTheme="system" defaultColorTheme="default" colorThemes={['default']}${extra}>{children}</UIThemeProvider>;\n}\n`,
      rootPath = join(cwd, 'src/routes/__root.tsx'),
      wrapperPath = join(cwd, 'src/components/theme-provider.tsx');

    const wired = `import { ThemeProvider } from '../components/theme-provider';\nimport { HeadContent, Scripts } from '@tanstack/react-router';\nfunction RootDocument({children}) { return <html><head><HeadContent /></head><body><ThemeProvider>{children}<Scripts /></ThemeProvider></body></html>; }`;

    await mkdir(join(cwd, 'src/components'), { recursive: true });
    await writeFile(wrapperPath, old);
    await writeFile(rootPath, wired);
    const out = io();

    const code = await runCli(['init', '--cwd', cwd, '--yes'], {
      ...out,
      runInstall: async () => {},
    });

    const root = await readFile(rootPath, 'utf8');

    if (extra) {
      expect(code).toBe(2);
      expect(await readFile(wrapperPath, 'utf8')).toBe(old);
      expect(out.output()).toContain('does not export ThemeScript');
      expect(root).not.toContain('ThemeScript');
    } else {
      expect(code).toBe(0);
      expect(await readFile(wrapperPath, 'utf8')).toContain(
        'TanStackUIThemeProvider'
      );
      expect(root).toContain(
        "import { ThemeProvider, ThemeScript } from '../components/theme-provider';"
      );
      expect(root).toContain(
        '<html suppressHydrationWarning><head><ThemeScript /><HeadContent /></head>'
      );
      expect(root.match(/<ThemeProvider>/g)).toHaveLength(1);
    }
  });
  it('keeps UIThemeProvider for Vite React', async () => {
    const cwd = await fixture();

    await runCli(['init', '--cwd', cwd, '--yes'], {
      ...io(),
      runInstall: async () => {},
    });

    const wrapper = await readFile(
      join(cwd, 'src/components/theme-provider.tsx'),
      'utf8'
    );

    expect(wrapper).toContain(
      "import { UIThemeProvider } from '@ui-theme/react';"
    );
    expect(wrapper).not.toContain('ThemeScript');
  });
  it('places the provider inside StrictMode and around other providers', async () => {
    const cwd = await fixture(),
      out = io();

    await writeFile(
      join(cwd, 'src/main.tsx'),
      `import React from 'react';\nimport {createRoot} from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(\n  <React.StrictMode>\n    <Store>\n      <App />\n    </Store>\n  </React.StrictMode>\n);`
    );
    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...out,
        runInstall: async () => {},
      })
    ).toBe(0);

    const source = await readFile(join(cwd, 'src/main.tsx'), 'utf8');

    expect(source).toContain(
      "import { ThemeProvider } from './components/theme-provider';"
    );
    expect(source).toContain(
      '  <React.StrictMode>\n    <ThemeProvider>\n      <Store>\n        <App />\n      </Store>\n    </ThemeProvider>\n  </React.StrictMode>'
    );
  });
  it('repairs a deleted generated provider on a later init', async () => {
    const cwd = await fixture(),
      out = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...out,
        runInstall: async () => {},
      })
    ).toBe(0);
    const wrapper = join(cwd, 'src/components/theme-provider.tsx');
    await rm(wrapper);
    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...out,
        runInstall: async () => {},
      })
    ).toBe(0);
    expect(await readFile(wrapper, 'utf8')).toContain("from '@ui-theme/react'");
  });
  it('does not report setup complete for an unused provider or a custom renderer', async () => {
    const cwd = await fixture(),
      out = io();

    await writeFile(
      join(cwd, 'src/main.tsx'),
      `import { UIThemeProvider } from 'uitheme-web/react';
export const Demo = () => <UIThemeProvider />;
customBootstrap();`
    );
    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...out,
        runInstall: async () => {},
      })
    ).toBe(2);
    await writeFile(
      join(cwd, 'src/main.tsx'),
      `const sketch = customRenderer(); sketch.render(<App />);`
    );
    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...out,
        runInstall: async () => {},
      })
    ).toBe(2);
  });
  it('previews init without modifying package, CSS, provider, or config', async () => {
    const cwd = await fixture(),
      out = io(),
      before = await readFile(join(cwd, 'src/style.css'), 'utf8');

    expect(await runCli(['init', '--cwd', cwd, '--dry-run'], out)).toBe(0);
    expect(out.output()).toContain('@ui-theme/core');
    expect(out.output()).toContain('src/style.css');
    expect(await readFile(join(cwd, 'src/style.css'), 'utf8')).toBe(before);
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('reports manual-required for complex provider code without claiming complete', async () => {
    const cwd = await fixture(),
      out = io();

    await writeFile(
      join(cwd, 'src/main.tsx'),
      `export const customBootstrap = () => startApplication();`
    );
    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], {
        ...out,
        runInstall: async () => {},
      })
    ).toBe(2);
    expect(out.output()).toContain('manual-required');
    expect(out.output()).not.toContain('Setup complete');
  });
  it('uses preview and diff without prompting, and reports errors for unknown flags', async () => {
    const cwd = await fixture(),
      out = io();

    expect(await runCli(['info', '--cwd', cwd, '--unknown'], out)).toBe(1);
    expect(out.output()).toContain('Unknown option');
  });
  it('asks for an explicit framework when detection is ambiguous', async () => {
    const cwd = await fixture(),
      out = io();

    const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));
    pkg.dependencies.vue = '3';
    await writeFile(join(cwd, 'package.json'), JSON.stringify(pkg));
    let asked = '';

    const result = await runCli(['info', '--cwd', cwd], {
      ...out,
      select: async (message, choices) => {
        asked = message;
        expect(choices).toEqual(['vite-react', 'vite-vue']);

        return 'vite-vue';
      },
    });

    expect(result).toBe(0);
    expect(asked).toContain('framework');
    expect(out.output()).toContain('vite-vue');
  });
  it('offers the installed primitive as the default React base', async () => {
    const cwd = await fixture(),
      out = io();

    const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));
    pkg.dependencies['radix-ui'] = '^1.4.3';
    await writeFile(join(cwd, 'package.json'), JSON.stringify(pkg));
    let offered: string | undefined;

    const result = await runCli(['init', '--cwd', cwd, '--dry-run'], {
      ...out,
      select: async (_message, _choices, defaultChoice) => {
        offered = defaultChoice;

        return defaultChoice;
      },
    });

    expect(result).toBe(0);
    expect(offered).toBe('radix');
  });
  it('refuses apply without confirmation when no input is available', async () => {
    const cwd = await fixture(),
      out = io();

    expect(await runCli(['init', '--cwd', cwd], out)).toBe(1);
    expect(out.output()).toContain('--yes');
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('uses the --registry flag over UITHEME_REGISTRY_URL and names the registry', async () => {
    const cwd = await fixture(),
      out = io();

    const registry = {
      manifest: async () => {
        throw Error('unexpected manifest request');
      },
      list: async () => {
        throw Error('unexpected list request');
      },
      resolve: async () => {
        throw Error('unexpected resolve request');
      },
    };

    const env = { UITHEME_REGISTRY_URL: 'https://registry.example.com/r' };

    expect(
      await runCli(
        [
          'init',
          '--cwd',
          cwd,
          '--dry-run',
          '--registry',
          'http://localhost:4000/r/',
        ],
        { ...out, env, registry }
      )
    ).toBe(0);
    expect(out.output()).toContain('Registry: http://localhost:4000/r\n');

    const fromEnv = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--dry-run'], {
        ...fromEnv,
        env,
        registry,
      })
    ).toBe(0);
    expect(fromEnv.output()).toContain(
      'Registry: https://registry.example.com/r\n'
    );

    const unsafe = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--dry-run'], {
        ...unsafe,
        env: { UITHEME_REGISTRY_URL: 'http://registry.example.com/r' },
        registry,
      })
    ).toBe(1);
    expect(unsafe.output()).toContain('Invalid UITHEME_REGISTRY_URL');
  });
});

const source = 'export const ThemeToggle = () => null;';

// A registry with one theme-toggle item for the Base UI variant.
const runtime = ['@ui-theme/core@^2.4.0', '@ui-theme/react@^2.4.0'];

function registryWith(
  content = source,
  dependencies: string[] = [],
  packages = runtime
) {
  const graph: RegistryGraph = {
    manifest: {
      schemaVersion: 1,
      stable: {
        revision: 'abc12345',
        index: '/r/v1/abc12345/registry.json',
        webVersion: '^2.0.0',
        cliVersion: '^2.4.0',
      },
    },
    items: [
      {
        name: 'theme-toggle',
        type: 'registry:ui',
        title: 'Theme toggle',
        description: '',
        dependencies: [...packages, ...dependencies],
        registryDependencies: [],
        files: [{ path: 'theme-toggle.tsx', content, type: 'registry:ui' }],
        meta: {
          uiTheme: {
            schemaVersion: 1,
            revision: 'abc12345',
            component: 'theme-toggle',
            framework: 'react',
            base: 'base-ui',
            tailwind: 4,
            language: 'ts',
            webVersion: '^2.0.0',
            cliVersion: '^2.4.0',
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

// Answer each prompt from the list, and record the questions.
function answers(...replies: (string | undefined)[]) {
  const asked: string[] = [];

  return {
    asked,
    select: async (message: string) => {
      asked.push(message);

      return replies.shift();
    },
  };
}

const runInstall = async () => {};

// pnpm puts its store on NODE_PATH, so pin the runtime that the app resolves.
async function appWithRuntime(version = '2.0.0') {
  const cwd = await fixture(),
    runtime = join(cwd, 'node_modules/uitheme-web');

  await mkdir(runtime, { recursive: true });
  await writeFile(
    join(runtime, 'package.json'),
    JSON.stringify({ name: 'uitheme-web', version })
  );

  return cwd;
}

async function installedApp() {
  const cwd = await appWithRuntime();
  await runCli(['init', '--cwd', cwd, '--yes'], { ...io(), runInstall });
  await runCli(['add', 'theme-toggle', '--cwd', cwd, '--yes'], {
    ...io(),
    runInstall,
    registry: registryWith(),
  });

  const toggle = join(cwd, 'src/components/ui/theme-toggle.tsx');
  await writeFile(toggle, 'my edit');

  return { cwd, toggle };
}

describe('files that differ from the uitheme version', () => {
  it('keeps an edited control when the user keeps it, with its old hash', async () => {
    const { cwd, toggle } = await installedApp(),
      out = io(),
      prompt = answers('Keep my file');

    const before = await readFile(join(cwd, 'uitheme.json'), 'utf8');

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd], {
        ...out,
        ...prompt,
        runInstall,
        confirm: async () => true,
        registry: registryWith('new source'),
      })
    ).toBe(0);
    expect(prompt.asked[0]).toContain(
      'src/components/ui/theme-toggle.tsx has changes since uitheme installed it'
    );
    expect(out.output()).toContain('keep src/components/ui/theme-toggle.tsx');
    expect(await readFile(toggle, 'utf8')).toBe('my edit');
    expect(
      JSON.parse(await readFile(join(cwd, 'uitheme.json'), 'utf8')).installed
    ).toEqual(JSON.parse(before).installed);
  });
  it('replaces an edited control after the user reads the diff', async () => {
    const { cwd, toggle } = await installedApp(),
      out = io(),
      prompt = answers('Show the diff', 'Overwrite');

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd], {
        ...out,
        ...prompt,
        runInstall,
        confirm: async () => true,
        registry: registryWith('new source'),
      })
    ).toBe(0);
    expect(prompt.asked).toHaveLength(2);
    expect(out.output()).toContain('-my edit\n+new source');
    expect(await readFile(toggle, 'utf8')).toBe('new source');
  });
  it('keeps edited files without an answer and exits with 2', async () => {
    for (const [args, select] of [
      [['--yes'], undefined],
      [['--yes'], answers('Overwrite').select],
      [[], async () => undefined],
    ] as const) {
      const { cwd, toggle } = await installedApp(),
        out = io();

      expect(
        await runCli(['add', 'theme-toggle', '--cwd', cwd, ...args], {
          ...out,
          select,
          runInstall,
          confirm: async () => true,
          registry: registryWith('new source'),
        })
      ).toBe(2);
      expect(await readFile(toggle, 'utf8')).toBe('my edit');
      expect(out.output()).toContain(
        'Kept these files, because they differ from the uitheme version:\n  src/components/ui/theme-toggle.tsx'
      );
    }
  });
  it('replaces edited files with --overwrite, and marks them in a preview', async () => {
    const { cwd, toggle } = await installedApp(),
      preview = io();

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--dry-run'], {
        ...preview,
        select: async () => {
          throw Error('a preview must not ask');
        },
        registry: registryWith('new source'),
      })
    ).toBe(0);
    expect(preview.output()).toContain(
      'keep src/components/ui/theme-toggle.tsx (edited since installation; --overwrite replaces it)'
    );

    expect(
      await runCli(
        ['add', 'theme-toggle', '--cwd', cwd, '--yes', '--overwrite'],
        { ...io(), runInstall, registry: registryWith('new source') }
      )
    ).toBe(0);
    expect(await readFile(toggle, 'utf8')).toBe('new source');
  });
  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'reports a file that another program holds as one line and writes nothing',
    async () => {
      const { cwd, toggle } = await installedApp(),
        out = io();

      await chmod(toggle, 0o000);

      try {
        expect(
          await runCli(
            ['add', 'theme-toggle', '--cwd', cwd, '--yes', '--overwrite'],
            { ...out, runInstall, registry: registryWith('new source') }
          )
        ).toBe(1);
      } finally {
        await chmod(toggle, 0o644);
      }

      expect(out.output()).toBe(
        'Cannot read src/components/ui/theme-toggle.tsx: another program has the file open. Close it and run the command again.\n'
      );
      expect(await readFile(toggle, 'utf8')).toBe('my edit');
    }
  );
  it('treats a uitheme.json that differs only by a byte order mark as unchanged', async () => {
    const { cwd } = await installedApp(),
      file = join(cwd, 'uitheme.json'),
      out = io();

    await writeFile(file, '\uFEFF' + (await readFile(file, 'utf8')));
    expect(
      await runCli(['diff', 'theme-toggle', '--cwd', cwd], {
        ...out,
        registry: registryWith(),
      })
    ).toBe(0);
    expect(out.output()).not.toContain('uitheme.json');
  });
  it('asks about an existing provider file during init', async () => {
    const cwd = await fixture(),
      wrapper = join(cwd, 'src/components/theme-provider.tsx');

    await mkdir(join(cwd, 'src/components'), { recursive: true });
    await writeFile(wrapper, 'export const Mine = 1;');

    const kept = io();

    expect(
      await runCli(['init', '--cwd', cwd], {
        ...kept,
        ...answers('base-ui', 'Keep my file'),
        runInstall,
        confirm: async () => true,
      })
    ).toBe(2);
    expect(await readFile(wrapper, 'utf8')).toBe('export const Mine = 1;');
    expect(kept.output()).toContain(
      'Kept your src/components/theme-provider.tsx'
    );
    expect(kept.output()).toContain(
      'See https://www.ui-theme.dev/docs/migration/existing-theme-setup#manual-setup'
    );
    expect(kept.output()).not.toContain('import { UIThemeProvider }');

    expect(
      await runCli(['init', '--cwd', cwd], {
        ...io(),
        // uitheme.json saves the base now, so only the file question comes.
        ...answers('Overwrite'),
        runInstall,
        confirm: async () => true,
      })
    ).toBe(0);
    expect(await readFile(wrapper, 'utf8')).toContain('UIThemeProvider');
    expect(await readFile(join(cwd, 'src/main.tsx'), 'utf8')).toContain(
      '<ThemeProvider>'
    );
  });
});

describe('guided next steps', () => {
  it('reports a declined confirmation as a cancel, not an error', async () => {
    const cwd = await fixture(),
      out = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--base', 'base-ui'], {
        ...out,
        confirm: async () => false,
      })
    ).toBe(0);
    expect(out.output()).toContain('Cancelled. Nothing changed.');
    expect(out.output()).not.toContain('--yes');
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('offers init when add runs in an app that is not set up', async () => {
    const cwd = await appWithRuntime(),
      out = io(),
      prompt = answers('Run init first', 'base-ui');

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd], {
        ...out,
        ...prompt,
        runInstall,
        confirm: async () => true,
        registry: registryWith(),
      })
    ).toBe(0);
    expect(prompt.asked[0]).toContain("UI-Theme isn't set up in this app yet");
    expect(out.output()).toContain('Setup complete.');
    expect(await readFile(join(cwd, 'src/main.tsx'), 'utf8')).toContain(
      '<ThemeProvider>'
    );
    expect(
      await readFile(join(cwd, 'src/components/ui/theme-toggle.tsx'), 'utf8')
    ).toBe(source);
  });
  it('adds only the controls when the user says so, and stops without a terminal', async () => {
    const cwd = await appWithRuntime();

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd], {
        ...io(),
        ...answers('Add the controls only'),
        runInstall,
        confirm: async () => true,
        registry: registryWith(),
      })
    ).toBe(0);
    expect(await readFile(join(cwd, 'src/main.tsx'), 'utf8')).not.toContain(
      'ThemeProvider'
    );

    const fresh = await appWithRuntime(),
      out = io();

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', fresh, '--yes'], {
        ...out,
        runInstall,
        registry: registryWith(),
      })
    ).toBe(1);
    expect(out.output()).toContain('Run `uitheme init` first');
  });
  it('offers to switch a saved base that does not fit the framework', async () => {
    const cwd = await fixture();

    await writeFile(
      join(cwd, 'uitheme.json'),
      JSON.stringify({ schemaVersion: 1, base: 'reka' })
    );

    const stuck = io();
    expect(await runCli(['info', '--cwd', cwd], stuck)).toBe(1);
    expect(stuck.output()).toContain(
      `uitheme.json saves the reka base, which does not work with vite-react. Run again with ${baseFlagHint('react')} to switch.`
    );

    const out = io(),
      prompt = answers('radix');

    expect(await runCli(['info', '--cwd', cwd], { ...out, ...prompt })).toBe(0);
    expect(prompt.asked[0]).toContain('Select the base to save instead');
    expect(JSON.parse(out.output()).base).toBe('radix');
  });
  it('prints a docs link instead of provider code for a manual provider step', async () => {
    const cwd = await fixture(),
      out = io();

    await writeFile(
      join(cwd, 'src/main.tsx'),
      `const sketch = customRenderer(); sketch.render(<App />);`
    );
    expect(
      await runCli(['init', '--cwd', cwd, '--yes'], { ...out, runInstall })
    ).toBe(2);
    expect(out.output()).toContain(
      'manual-required: Add the provider yourself. See https://www.ui-theme.dev/docs/migration/existing-theme-setup#manual-setup'
    );
    expect(out.output()).not.toContain('import { UIThemeProvider }');
  });
});

describe('installing without the uitheme runtime or uitheme.json', () => {
  const runtimeSource =
    "import { useUITheme } from '@ui-theme/react';\nexport const ThemeToggle = () => useUITheme().theme;";

  function recordInstalls() {
    const installed: string[] = [];

    const runInstall: InstallRunner = async (_profile, dependencies) => {
      installed.push(...dependencies);
    };

    return { installed, runInstall };
  }

  it('adds a control to an app with no setup, without the runtime or uitheme.json', async () => {
    const cwd = await fixture(),
      out = io(),
      prompt = answers(),
      deps = recordInstalls();

    const main = await readFile(join(cwd, 'src/main.tsx'), 'utf8');

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--no-runtime'], {
        ...out,
        ...prompt,
        runInstall: deps.runInstall,
        confirm: async () => true,
        registry: registryWith(runtimeSource, ['@base-ui/react']),
      })
    ).toBe(0);
    expect(prompt.asked).toEqual([]);
    expect(
      await readFile(join(cwd, 'src/components/ui/theme-toggle.tsx'), 'utf8')
    ).toBe(runtimeSource);
    expect(deps.installed.some((dep) => dep.startsWith('@base-ui/react'))).toBe(
      true
    );
    expect(deps.installed.some((dep) => dep.startsWith('@ui-theme/'))).toBe(
      false
    );
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
    expect(await readFile(join(cwd, 'src/main.tsx'), 'utf8')).toBe(main);
    expect(out.output()).toContain('/docs/guides/other-theme-library');
  });
  it('leaves the runtime out of a --no-runtime preview', async () => {
    const cwd = await fixture(),
      out = io();

    expect(
      await runCli(
        [
          'add',
          'theme-toggle',
          '--cwd',
          cwd,
          '--no-runtime',
          '--dry-run',
          '--json',
        ],
        { ...out, registry: registryWith(runtimeSource) }
      )
    ).toBe(0);
    expect(out.output()).not.toContain('@ui-theme/');
    expect(out.output()).not.toContain('uitheme.json');
  });
  it('accepts --no-runtime on add only', async () => {
    const cwd = await fixture(),
      out = io();

    expect(
      await runCli(['init', '--cwd', cwd, '--yes', '--no-runtime'], {
        ...out,
        runInstall,
      })
    ).toBe(1);
    expect(out.output()).toContain('--no-runtime');
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('sets up the provider and runtime without uitheme.json', async () => {
    const cwd = await fixture(),
      deps = recordInstalls();

    expect(
      await runCli(['init', '--cwd', cwd, '--yes', '--no-config'], {
        ...io(),
        runInstall: deps.runInstall,
      })
    ).toBe(0);
    expect(await readFile(join(cwd, 'src/main.tsx'), 'utf8')).toContain(
      '<ThemeProvider>'
    );
    expect(deps.installed.some((dep) => dep.startsWith('@ui-theme/'))).toBe(
      true
    );
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('adds a control after init --no-config without asking for init', async () => {
    const cwd = await fixture(),
      prompt = answers();

    await runCli(['init', '--cwd', cwd, '--yes', '--no-config'], {
      ...io(),
      runInstall,
    });

    expect(
      await runCli(['add', 'theme-toggle', '--cwd', cwd, '--no-config'], {
        ...io(),
        ...prompt,
        runInstall,
        confirm: async () => true,
        registry: registryWith(),
      })
    ).toBe(0);
    expect(prompt.asked).toEqual([]);
    expect(
      await readFile(join(cwd, 'src/components/ui/theme-toggle.tsx'), 'utf8')
    ).toBe(source);
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('keeps an existing uitheme.json unchanged with --no-config', async () => {
    const cwd = await fixture();

    await runCli(['init', '--cwd', cwd, '--yes'], { ...io(), runInstall });
    const before = await readFile(join(cwd, 'uitheme.json'), 'utf8');

    expect(
      await runCli(
        ['add', 'theme-toggle', '--cwd', cwd, '--yes', '--no-config'],
        {
          ...io(),
          runInstall,
          registry: registryWith(),
        }
      )
    ).toBe(0);
    expect(
      await readFile(join(cwd, 'src/components/ui/theme-toggle.tsx'), 'utf8')
    ).toBe(source);
    expect(await readFile(join(cwd, 'uitheme.json'), 'utf8')).toBe(before);
  });
});

describe('apps on uitheme-web', () => {
  const provider = `import { createRoot } from 'react-dom/client';\nimport { UIThemeProvider } from 'uitheme-web/react';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<UIThemeProvider><App /></UIThemeProvider>);\n`;

  async function webApp(
    main = provider,
    declared: Record<string, string> = { 'uitheme-web': '^2.3.0' }
  ) {
    const cwd = await fixture();
    const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));
    Object.assign(pkg.dependencies, declared);
    await writeFile(join(cwd, 'package.json'), JSON.stringify(pkg));
    await writeFile(join(cwd, 'src/main.tsx'), main);

    return cwd;
  }

  function recorder() {
    const installed: string[] = [],
      removed: string[] = [];

    const runInstall: InstallRunner = async (_profile, dependencies) => {
      installed.push(...dependencies);
    };

    const runRemoval: InstallRunner = async (_profile, names) => {
      removed.push(...names);
    };

    return { installed, removed, runInstall, runRemoval };
  }

  it.each([
    ['add', ['add', 'theme-toggle', '--no-config', '--yes']],
    ['a preview of add', ['add', 'theme-toggle', '--no-config', '--dry-run']],
    ['init', ['init', '--yes']],
  ])('stops %s and prints the migrate command', async (_name, args) => {
    const cwd = await webApp(),
      out = io(),
      record = recorder();

    expect(
      await runCli([...args, '--cwd', cwd], {
        ...out,
        ...record,
        registry: registryWith(),
      })
    ).toBe(2);
    expect(out.output()).toContain(`npx @ui-theme/cli migrate packages ${cwd}`);
    expect(out.output()).toContain('Nothing changed.');
    expect(await readFile(join(cwd, 'src/main.tsx'), 'utf8')).toBe(provider);
    expect(record.installed).toEqual([]);
    await expect(readFile(join(cwd, 'uitheme.json'))).rejects.toThrow();
  });
  it('refuses a revision for uitheme-web in an app on the @ui-theme packages', async () => {
    const cwd = await webApp(
        provider.replace('uitheme-web/react', '@ui-theme/react'),
        {
          '@ui-theme/core': '^2.4.0',
          '@ui-theme/react': '^2.4.0',
        }
      ),
      out = io();

    expect(
      await runCli(
        ['add', 'theme-toggle', '--cwd', cwd, '--no-config', '--yes'],
        {
          ...out,
          runInstall,
          registry: registryWith(source, [], []),
        }
      )
    ).toBe(1);
    expect(out.output()).toContain(
      'uses uitheme-web, but this app uses the @ui-theme packages'
    );
  });
  it('installs the @ui-theme packages that UITHEME_PACKAGES selects', async () => {
    const cwd = await fixture(),
      record = recorder(),
      out = io();

    expect(
      await runCli(
        ['add', 'theme-toggle', '--cwd', cwd, '--no-config', '--yes'],
        {
          ...out,
          ...record,
          env: { UITHEME_PACKAGES: '@ui-theme/core@next,@ui-theme/react@next' },
          registry: registryWith(),
        }
      )
    ).toBe(0);
    expect(record.installed).toEqual(
      expect.arrayContaining(['@ui-theme/core@next', '@ui-theme/react@next'])
    );
    expect(
      await runCli(
        ['add', 'theme-toggle', '--cwd', cwd, '--no-config', '--yes'],
        {
          ...out,
          runInstall,
          env: { UITHEME_PACKAGES: '@ui-theme/core@./missing.tgz' },
          registry: registryWith(),
        }
      )
    ).toBe(1);
    expect(out.output()).toContain('UITHEME_PACKAGES file does not exist');
  });
});
