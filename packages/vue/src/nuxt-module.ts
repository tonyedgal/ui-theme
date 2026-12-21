import {
  addComponent,
  addImports,
  addPluginTemplate,
  defineNuxtModule,
} from 'nuxt/kit';
import type { NuxtModule } from 'nuxt/schema';
import type { ThemeLogoOptions } from '@ui-theme/core';
import { normalizeConfig } from './config';
import type { UIThemeOptions } from './types';

export type ModuleOptions = Omit<
  UIThemeOptions,
  | 'storage'
  | 'onThemeChange'
  | 'onColorThemeChange'
  | 'logo'
  | 'logoLight'
  | 'logoDark'
> &
  ThemeLogoOptions;

// the compatibility package builds this module with its own package name
export const createThemeModule = (
  name: string,
  vue: string
): NuxtModule<ModuleOptions> =>
  defineNuxtModule<ModuleOptions>({
    meta: {
      name,
      configKey: 'uiTheme',
      compatibility: { nuxt: '^4.0.0' },
    },
    defaults: { defaultTheme: 'system' },
    setup(options) {
      normalizeConfig(options);
      const serialized = JSON.stringify(options).replace(/</g, '\\u003c');
      addImports([
        { name: 'useUITheme', from: vue },
        { name: 'useTheme', as: 'useVueTheme', from: vue },
      ]);

      addComponent({
        name: 'UIThemeProvider',
        export: 'UIThemeProvider',
        filePath: vue,
      });

      addPluginTemplate({
        filename: `${name.replace('@', '').replace('/', '-')}.plugin.mjs`,
        getContents: () => `
import { defineNuxtPlugin, useCookie, useHead } from '#imports';
import { createUITheme } from '${vue}';
import { getThemeScript } from '${vue}/bootstrap';

export default defineNuxtPlugin({
  name: '${name}',
  setup(nuxtApp) {
    const options = ${serialized};
    const themes = options.themes ?? ['light', 'dark', 'system'];
    const palettes = options.colorThemes ?? ['default'];
    const themeKey = options.storageKey ?? 'theme';
    const paletteKey = options.colorStorageKey ?? 'color-theme';
    const cookieOptions = { path: '/', sameSite: 'lax', maxAge: 31536000 };
    const theme = useCookie(themeKey, cookieOptions);
    const palette = useCookie(paletteKey, cookieOptions);
    const initialTheme = themes.includes(theme.value) ? theme.value : options.defaultTheme ?? 'system';
    const initialPalette = palettes.includes(palette.value) ? palette.value : options.defaultColorTheme ?? palettes[0];
    const initial = { ...options, defaultTheme: initialTheme, defaultColorTheme: initialPalette, storage: false };
    if (import.meta.server) {
      useHead({
        htmlAttrs: { class: [initialTheme === 'dark' ? options.globalClassName ?? 'dark' : '', (options.colorThemePrefix ?? 'theme-') + initialPalette].filter(Boolean).join(' ') },
        script: [{ key: '${name}', innerHTML: getThemeScript(initial), tagPosition: 'head', tagPriority: 'critical' }],
      });
    }
    nuxtApp.vueApp.use(createUITheme({
      ...initial,
      storage: {
        getItem: key => key === themeKey ? theme.value ?? null : palette.value ?? null,
        setItem: (key, value) => { if (key === themeKey) theme.value = value; else palette.value = value; },
      },
    }));
  },
});`,
      });
    },
  });
