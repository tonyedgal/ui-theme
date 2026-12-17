import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import solid from '@solidjs/vite-plugin';

export default defineConfig({
  plugins: [
    vue(),
    svelte(),
    // solid compiles only its own JSX; the react fixture keeps esbuild's.
    solid({
      include: [
        /templates\/solid\//,
        /tests\/browser\/solid/,
        /@ui-sdk\/solid/,
        /@lucide\/solid/,
      ],
    }),
  ],
  // a prebundled copy of svelte would not share context with the templates.
  optimizeDeps: { exclude: ['svelte'] },
  resolve: {
    alias: {
      '@/lib/utils': fileURLToPath(
        new URL('../../../../apps/ui-theme-web/lib/utils.ts', import.meta.url)
      ),
    },
  },
  esbuild: { jsx: 'automatic' },
});
