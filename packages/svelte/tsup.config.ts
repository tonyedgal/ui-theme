import { defineConfig } from 'tsup';

// svelte 5 and sveltekit are esm-only, so these entries have no cjs build
export default defineConfig({
  entry: { index: 'src/index.ts', sveltekit: 'src/sveltekit.ts' },
  format: ['esm'],
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  minify: true,
  external: ['svelte', 'svelte/reactivity', /^@ui-theme\/core/],
});
