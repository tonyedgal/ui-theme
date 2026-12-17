export { createUITheme, useUITheme, useTheme } from './context';

export { UIThemeProvider } from './provider';

export { getThemeScript } from './bootstrap';

export {
  ThemeAnimationType,
  TRANSITION_DIRECTIONS,
  preloadThemeLogo,
} from '@ui-theme/core';

export type {
  Theme,
  ThemeConfig,
  ColorTheme,
  SlideDirection,
  TransitionDirection,
  AnimationPosition,
  ThemeAnimationOptions,
  ThemeControlTransitionProps,
  ThemeLogoOptions,
} from '@ui-theme/core';

export type {
  UIThemeOptions,
  ThemeStorage,
  TransitionOptions,
  ReactiveTransitionOptions,
  ThemeTransitionInput,
  ThemeTrigger,
} from './types';
