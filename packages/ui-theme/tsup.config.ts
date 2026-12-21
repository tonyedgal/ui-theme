import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'tsup';
import type { Plugin } from 'esbuild';

// uitheme-web bundles the @ui-theme/* sources, so its consumers install no new packages
const packages = resolve(import.meta.dirname, '..');

const core = new Map([
  ['@ui-theme/core', 'core/src/index.ts'],
  ['@ui-theme/core/internal', 'core/src/internal.ts'],
  ['@ui-theme/core/server', 'core/src/server.ts'],
]);

// 2.3.0 marked these sources free of side effects through its own package.json
const sources = (external: string[] = []): Plugin => ({
  name: 'uitheme-sources',
  setup(build) {
    build.onResolve({ filter: /^@ui-theme\/core(\/|$)/ }, ({ path }) => {
      const file = core.get(path);

      return file && !external.includes(path)
        ? { path: resolve(packages, file), sideEffects: false }
        : undefined;
    });
    build.onResolve({ filter: /^\.\.?\// }, ({ path, importer }) => {
      if (!/\/packages\/(core|react|vue)\/src\//.test(importer)) return;
      const base = resolve(dirname(importer), path);

      const file = ['.ts', '.tsx', '/index.ts']
        .map((suffix) => base + suffix)
        .find(existsSync);

      return file ? { path: file, sideEffects: false } : undefined;
    });
  },
});

const shared = {
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  minify: true,
};

export default defineConfig([
  {
    ...shared,
    entry: {
      'core/index': '../core/src/index.ts',
      'react/index': '../react/src/index.ts',
      'next/index': '../react/src/next.ts',
      'server/index': '../react/src/next-server.ts',
      'tanstack/index': '../react/src/tanstack.ts',
      'vite/index': '../core/src/vite.ts',
    },
    format: ['cjs', 'esm'],
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    esbuildPlugins: [sources()],
  },
  {
    ...shared,
    entry: {
      'vue/index': '../vue/src/index.ts',
      'vue/bootstrap': '../vue/src/bootstrap.ts',
      nuxt: 'src/nuxt.ts',
    },
    format: ['esm'],
    external: ['vue', 'nuxt/kit', 'nuxt/schema', /^@ui-theme\/core$/],
    esbuildPlugins: [sources(['@ui-theme/core'])],
  },
  {
    // nuxt 4 is esm-only, so ./nuxt has no cjs build
    ...shared,
    entry: {
      'vue/index': '../vue/src/index.ts',
      'vue/bootstrap': '../vue/src/bootstrap.ts',
    },
    format: ['cjs'],
    external: ['vue', /^@ui-theme\/core$/],
    esbuildPlugins: [sources(['@ui-theme/core'])],
  },
]);
