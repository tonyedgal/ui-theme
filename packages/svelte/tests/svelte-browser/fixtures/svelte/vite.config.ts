import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { getThemeScript } from '@ui-theme/core';
import { COLOR_THEMES } from '../shared/themes';

export default defineConfig({
  plugins: [
    svelte(),
    {
      name: 'uitheme-before-paint',
      transformIndexHtml: (html) =>
        html.replace(
          '<!--uitheme-script-->',
          `<script>${getThemeScript({ colorThemes: [...COLOR_THEMES] })}</script>`
        ),
    },
  ],
});
