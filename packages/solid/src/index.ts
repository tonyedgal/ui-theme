export {
  UIThemeProvider,
  useUITheme,
  useTheme,
  type UIThemeProviderProps,
} from './context';

export { getThemeScript } from '@ui-theme/core/server';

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
  TransitionSettings,
  ThemeTransitionInput,
  ThemeTrigger,
} from './types';
