import { defineConfig } from 'tsup';

// solid 2 is esm-only, so this entry has no cjs build
export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm'],
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  minify: true,
  external: ['solid-js', /^@ui-theme\/core/],
});
