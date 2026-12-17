import type { EnvironmentProviders, Signal } from '@angular/core';
import {
  ThemeAnimationType,
  getThemeScript,
  injectUITheme,
  provideUITheme,
  type Theme,
  type ThemeControlTransitionProps,
  type UIThemeOptions,
} from '@ui-theme/angular';
import { cookieStorage, readUITheme, withUITheme } from '@ui-theme/angular/ssr';

export const options = {
  defaultTheme: 'dark',
  colorThemes: ['default', 'rose'],
  storage: cookieStorage,
  animationType: ThemeAnimationType.CIRCLE,
} satisfies UIThemeOptions;

// @ts-expect-error Themes are light, dark, or system.
export const invalidTheme: UIThemeOptions = { defaultTheme: 'blue' };

export const providers: EnvironmentProviders[] = [
  provideUITheme(options),
  provideUITheme(() => ({ ...readUITheme(null), storage: cookieStorage })),
];

export const initial: { defaultTheme: Theme; defaultColorTheme: string } =
  readUITheme(new Request('http://localhost/'));

export const page: Promise<Response | null> = withUITheme(
  null,
  new Request('http://localhost/')
);

export const script: string = getThemeScript(options);

export function injectControl(settings: ThemeControlTransitionProps) {
  const fixed = injectUITheme(settings);
  const state = injectUITheme(() => settings);
  const theme: Signal<Theme> = state.theme;
  const resolved: Signal<'light' | 'dark'> = state.resolvedTheme;
  const mounted: Signal<boolean> = state.mounted;
  const palettes: Signal<readonly string[]> = fixed.colorThemes;

  return [
    theme,
    resolved,
    mounted,
    palettes,
    state.switchTheme('light', new MouseEvent('click')),
    state.toggleColorTheme(true),
  ];
}
