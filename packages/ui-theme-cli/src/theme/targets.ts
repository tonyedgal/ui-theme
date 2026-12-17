import type { Framework } from '../types.ts';

export interface ReactTarget {
  kind: 'react';
  provider: string;
  hook: string;
  module: string;
  accepts: string[];
  directive: boolean;
  stems: string[];
  document: boolean;
  headScript?: string;
  systemThemeMode?: 'js';
}

export interface VueTarget {
  kind: 'vue' | 'nuxt';
}

export interface SvelteTarget {
  kind: 'svelte' | 'sveltekit';
}

export interface SolidTarget {
  kind: 'solid';
}

export interface AngularTarget {
  kind: 'angular';
}

export type ThemeTarget =
  ReactTarget | VueTarget | SvelteTarget | SolidTarget | AngularTarget;

const targets: Record<Framework, ThemeTarget> = {
  next: {
    kind: 'react',
    provider: 'NextUIThemeProvider',
    hook: 'useNextUITheme',
    module: '@ui-theme/react/next',
    accepts: ['NextUIThemeProvider'],
    directive: true,
    stems: ['src/app/layout', 'app/layout'],
    document: true,
  },
  tanstack: {
    kind: 'react',
    provider: 'TanStackUIThemeProvider',
    hook: 'useTanStackUITheme',
    module: '@ui-theme/react',
    accepts: ['TanStackUIThemeProvider'],
    directive: false,
    stems: ['src/routes/__root', 'app/routes/__root'],
    document: true,
    headScript: 'TanStackStartThemeScript',
    systemThemeMode: 'js',
  },
  'vite-react': {
    kind: 'react',
    provider: 'UIThemeProvider',
    hook: 'useUITheme',
    module: '@ui-theme/react',
    accepts: ['UIThemeProvider', 'ViteUIThemeProvider'],
    directive: false,
    stems: ['src/main', 'src/index', 'main'],
    document: false,
  },
  'vite-vue': { kind: 'vue' },
  nuxt: { kind: 'nuxt' },
  'vite-svelte': { kind: 'svelte' },
  sveltekit: { kind: 'sveltekit' },
  'vite-solid': { kind: 'solid' },
  angular: { kind: 'angular' },
};

export function targetFor(framework: Framework): ThemeTarget {
  return targets[framework];
}

// uitheme-web 2.x names of the provider modules, from before the package split
export const legacyModules = new Map([
  ['@ui-theme/react', 'uitheme-web/react'],
  ['@ui-theme/react/next', 'uitheme-web/next'],
  ['@ui-theme/vue', 'uitheme-web/vue'],
  ['@ui-theme/vue/nuxt', 'uitheme-web/nuxt'],
]);

export const reactProviders = [
  'UIThemeProvider',
  'NextUIThemeProvider',
  'TanStackUIThemeProvider',
  'ViteUIThemeProvider',
];
