import { defineConfig } from 'vite';
import solid from '@solidjs/vite-plugin';
import { getThemeScript } from '@ui-theme/core';
import { COLOR_THEMES } from '../shared/themes';

export default defineConfig({
  plugins: [
    solid(),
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
