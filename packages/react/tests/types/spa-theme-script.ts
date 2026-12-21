import { getThemeScript, type ThemeBootstrapOptions } from '@ui-theme/core';
import { getThemeScript as rootThemeScript } from '@ui-theme/core';
import { themeScript } from '@ui-theme/core/vite';
import type { UIThemeProviderProps } from '@ui-theme/react';
import type { PluginOption } from 'vite';

const shared = {
  storageKey: 'app-mode',
  colorStorageKey: 'app-palette',
  defaultTheme: 'dark',
  defaultColorTheme: 'ocean',
  themes: ['light', 'dark'],
  colorThemes: ['default', 'ocean'],
  globalClassName: 'is-dark',
  colorThemePrefix: 'palette-',
} as const;

export const script: string = getThemeScript(shared);

export const rootScript: string = rootThemeScript();

export const providerProps = {
  ...shared,
  children: null,
} satisfies UIThemeProviderProps;

export const scriptOptions = shared satisfies ThemeBootstrapOptions;

export const plugins: PluginOption[] = [
  themeScript({ ...shared, nonce: 'abc123' }),
];

// @ts-expect-error themes only accepts light, dark, and system.
getThemeScript({ themes: ['sepia'] });

// @ts-expect-error nonce belongs to the plugin, not the script.
getThemeScript({ nonce: 'abc123' });
