import type { Handle } from '@sveltejs/kit';
import {
  ThemeAnimationType,
  provideUITheme,
  useUITheme,
  type Theme,
  type ThemeControlTransitionProps,
  type UIThemeOptions,
} from '@ui-theme/svelte';
import {
  cookieStorage,
  readUITheme,
  uiThemeHandle,
} from '@ui-theme/svelte/sveltekit';

export const options = {
  defaultTheme: 'dark',
  colorThemes: ['default', 'rose'],
  storage: cookieStorage,
  animationType: ThemeAnimationType.CIRCLE,
} satisfies UIThemeOptions;

// @ts-expect-error Themes are light, dark, or system.
export const invalidTheme: UIThemeOptions = { defaultTheme: 'blue' };

export const handle: Handle = uiThemeHandle({ colorThemes: ['default'] });

export const initial: { defaultTheme: Theme; defaultColorTheme: string } =
  readUITheme({ get: () => undefined });

export function useControl(props: ThemeControlTransitionProps) {
  provideUITheme(options);
  provideUITheme(() => ({ ...options, defaultTheme: 'light' }));

  const state = useUITheme(() => props);
  const theme: Theme = state.theme;
  const resolved: 'light' | 'dark' = state.resolvedTheme;
  const mounted: boolean = state.mounted;

  return [
    theme,
    resolved,
    mounted,
    state.switchTheme('light', new MouseEvent('click')),
    state.toggleColorTheme(true),
  ];
}
