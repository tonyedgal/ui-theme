import type { ReactNode } from 'react';
import {
  UIThemeProvider,
  defaultPalettes,
  useThemeColors,
  useUITheme,
} from '@ui-theme/react-native';
import type {
  CSSThemePalette,
  ResolvedTheme,
  Theme,
  ThemeColors,
  ThemePalette,
  ThemeStorage,
  UIThemeProviderProps,
} from '@ui-theme/react-native';
import { createThemeStore } from '@ui-theme/react-native/core';
import { UIThemeSelector } from '@ui-theme/react-native/expo';
import { NativeWindTheme } from '@ui-theme/react-native/nativewind';
import { useThemeTransition } from '@ui-theme/react-native/reanimated';
import {
  UIThemeTransitionProvider,
  useAnimatedUITheme,
} from '@ui-theme/react-native/transitions';
import type { ScreenTransitionOptions } from '@ui-theme/react-native/transitions';
import { UniwindTheme } from '@ui-theme/react-native/uniwind';
import type { ThemeStyleScopes } from '@ui-theme/react-native/uniwind';

export const syncStorage = {
  getItem: () => null,
  setItem: () => {},
} satisfies ThemeStorage;

export const asyncStorage = {
  getItem: async () => null,
  setItem: async () => {},
} satisfies ThemeStorage;

export const cssPalette = { label: 'Brand' } satisfies CSSThemePalette;

// @ts-expect-error A native palette needs both appearances.
export const lightOnly: ThemePalette = {
  label: 'Light only',
  light: defaultPalettes.default.light,
};

export const invalidDefault: Omit<UIThemeProviderProps, 'children'> = {
  // @ts-expect-error The default appearance is light, dark, or system.
  defaultTheme: 'sepia',
};

export const paletteKeys: Omit<UIThemeProviderProps, 'children'> = {
  // @ts-expect-error The provider reads the palette keys from palettes.
  colorThemes: ['default'],
};

export const scopes = {
  brand: { light: 'brand-light', dark: 'brand-dark' },
} satisfies ThemeStyleScopes;

// @ts-expect-error Each CSS theme needs both appearances.
export const partialScopes: ThemeStyleScopes = { brand: { light: 'a' } };

export const point: ScreenTransitionOptions = { origin: { x: 0, y: 0 } };

export const invalidTransition: ScreenTransitionOptions = {
  // @ts-expect-error The effect is not in the list of screen transitions.
  transition: 'spin',
};

export function useContract() {
  const theme = useUITheme();
  const animated = useAnimatedUITheme();

  // @ts-expect-error The resolved appearance is never system.
  const resolved: 'system' = theme.resolvedTheme;

  // @ts-expect-error The appearance and the palette are separate settings.
  theme.setTheme('brand');

  return {
    resolved,
    preference: theme.theme satisfies Theme,
    appearance: theme.resolvedTheme satisfies ResolvedTheme,
    palette: theme.colorTheme satisfies string,
    colors: useThemeColors() satisfies ThemeColors,
    changed: animated.setTheme('dark') satisfies Promise<boolean>,
    transition: useThemeTransition().view,
  };
}

export const store = createThemeStore({ colorThemes: ['default'] });

export const App = ({ children }: { children: ReactNode }) => (
  <UIThemeProvider palettes={{ brand: cssPalette }} storage={asyncStorage}>
    <UIThemeTransitionProvider defaults={point}>
      <NativeWindTheme themes={scopes}>
        <UniwindTheme themes={scopes}>
          <UIThemeSelector onValueChange={(value: Theme) => void value} />
          {children}
        </UniwindTheme>
      </NativeWindTheme>
    </UIThemeTransitionProvider>
  </UIThemeProvider>
);
