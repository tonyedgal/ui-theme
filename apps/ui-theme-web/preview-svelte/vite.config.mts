import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const app = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/svelte-preview/',
  plugins: [svelte()],
  resolve: {
    alias: [{ find: /^@\//, replacement: `${app}` }],
    dedupe: ['svelte'],
  },
  build: {
    outDir: fileURLToPath(new URL('../public/svelte-preview', import.meta.url)),
    emptyOutDir: true,
  },
});
