// Re-export core types and utilities for convenience
export { preloadThemeLogo } from '@ui-theme/core';

export {
  ThemeAnimationType,
  TRANSITION_DIRECTIONS,
  type TransitionDirection,
  type AnimationPosition,
  type ThemeAnimationOptions,
  type ThemeControlTransitionProps,
  type ThemeLogoOptions,
  type Theme,
  type ColorTheme,
  type SlideDirection,
  type AnimationConfig,
  type ThemeConfig,
  type ThemeState,
} from '@ui-theme/core';

export {
  injectBaseStyles,
  getSystemTheme,
  resolveTheme,
  supportsViewTransitions,
  prefersReducedMotion,
} from '@ui-theme/core';

export { resolveThemeForServer } from '@ui-theme/core/server';

export {
  STORAGE_KEY,
  COLOR_STORAGE_KEY,
  GLOBAL_CLASS_NAME,
  COLOR_THEME_PREFIX,
  DEFAULT_DURATION,
  DEFAULT_EASING,
  DEFAULT_BLUR_AMOUNT,
  DEFAULT_STYLE_ID,
} from '@ui-theme/core';

// React hook
export { useTheme } from './hooks/use-theme';

// React providers - Next.js
export {
  NextUIThemeProvider,
  useNextUITheme,
  type NextUIThemeProviderProps,
  type NextUIThemeContextType,
} from './components/NextUIThemeProvider';

// React providers - TanStack Start
export {
  TanStackUIThemeProvider,
  TanStackStartThemeScript,
  useTanStackUITheme,
  type TanStackUIThemeProviderProps,
  type TanStackUIThemeContextType,
  type TanStackStartThemeScriptProps,
} from './components/TanStackUIThemeProvider';

// React providers - Vite
export {
  ViteUIThemeProvider,
  useViteUITheme,
  type ViteUIThemeProviderProps,
  type ViteUIThemeContextType,
} from './components/ViteUIThemeProvider';

// React providers - client-rendered React
export {
  UIThemeProvider,
  useUITheme,
  type UIThemeProviderProps,
  type UIThemeContextType,
} from './components/UIThemeProvider';

// Types
export type {
  UseThemeProps,
  UseThemeReturn,
  SystemThemeMode,
  ThemeTransitionOptions,
  ThemeTransitionInput,
  ColorThemeToggle,
} from './types';

export { useHydrated } from './hooks/use-hydrated';
