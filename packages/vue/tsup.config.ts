import { defineConfig } from 'tsup';

const shared = {
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  minify: true,
  external: ['vue', 'nuxt/kit', 'nuxt/schema', /^@ui-theme\/core/],
};

export default defineConfig([
  {
    ...shared,
    entry: {
      index: 'src/index.ts',
      bootstrap: 'src/bootstrap.ts',
      nuxt: 'src/nuxt.ts',
    },
    format: ['esm'],
  },
  {
    // nuxt 4 is esm-only, so ./nuxt has no cjs build
    ...shared,
    entry: {
      index: 'src/index.ts',
      bootstrap: 'src/bootstrap.ts',
    },
    format: ['cjs'],
  },
]);
