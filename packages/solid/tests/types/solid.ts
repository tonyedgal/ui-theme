import { createComponent } from 'solid-js';
import {
  ThemeAnimationType,
  UIThemeProvider,
  getThemeScript,
  useUITheme,
  type Theme,
  type ThemeControlTransitionProps,
  type UIThemeOptions,
  type UIThemeProviderProps,
} from '@ui-theme/solid';

export const options = {
  defaultTheme: 'dark',
  colorThemes: ['default', 'rose'],
  animationType: ThemeAnimationType.CIRCLE,
} satisfies UIThemeOptions;

// @ts-expect-error Themes are light, dark, or system.
export const invalidTheme: UIThemeOptions = { defaultTheme: 'blue' };

export const props: UIThemeProviderProps = { ...options, children: 'child' };

export const provider = createComponent(UIThemeProvider, props);

export const script: string = getThemeScript(options);

export function useControl(settings: ThemeControlTransitionProps) {
  const fixed = useUITheme(settings);
  const state = useUITheme(() => settings);
  const theme: Theme = state.theme;
  const resolved: 'light' | 'dark' = state.resolvedTheme;
  const mounted: boolean = state.mounted;
  const palettes: readonly string[] = fixed.colorThemes;

  return [
    theme,
    resolved,
    mounted,
    palettes,
    state.switchTheme('light', new MouseEvent('click')),
    state.toggleColorTheme(true),
  ];
}
