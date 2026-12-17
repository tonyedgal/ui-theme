import { defineConfig } from 'tsup';

// angular packages are esm-only, so these entries have no cjs build
export default defineConfig({
  entry: { index: 'src/index.ts', ssr: 'src/ssr.ts' },
  format: ['esm'],
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  minify: true,
  external: ['@angular/core', /^@ui-theme\/core/],
});
