import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import solid from '@solidjs/vite-plugin';

const app = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/solid-preview/',
  plugins: [solid()],
  resolve: {
    alias: [{ find: /^@\//, replacement: `${app}` }],
    dedupe: ['solid-js', '@solidjs/web'],
  },
  build: {
    outDir: fileURLToPath(new URL('../public/solid-preview', import.meta.url)),
    emptyOutDir: true,
  },
});
