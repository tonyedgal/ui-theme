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
} from './types';

export {
  injectBaseStyles,
  getSystemTheme,
  resolveTheme,
  supportsViewTransitions,
  prefersReducedMotion,
  createCircleAnimation,
  createBlurCircleAnimation,
  createSlideAnimation,
  createClipPathAnimation,
  createPolygonGradientAnimation,
  createTriangleAnimation,
  createSvgLogoAnimation,
  getAnimationPosition,
  createBlurCircleMask,
  getSlideFromCoords,
} from './animations';

export { runThemeTransition } from './transitions';

export { getThemeScript, type ThemeBootstrapOptions } from './get-theme-script';

export {
  createThemeController,
  type ThemeController,
  type ThemeControllerOptions,
  type ThemeControllerSnapshot,
  type ThemeControllerAdapter,
  type ThemeTransitionSettings,
  type ThemeStorage,
  type SystemThemeMode,
  type ThemeTransitionOptions,
  type ThemeTransitionInput,
  type ColorThemeToggleInput,
  type ColorThemeToggle,
} from './controller';

export { preloadThemeLogo } from './logo';

export {
  STORAGE_KEY,
  COLOR_STORAGE_KEY,
  GLOBAL_CLASS_NAME,
  COLOR_THEME_PREFIX,
  DEFAULT_DURATION,
  DEFAULT_EASING,
  DEFAULT_BLUR_AMOUNT,
  DEFAULT_STYLE_ID,
} from './constants';

export {
  getStoredTheme,
  setStoredTheme,
  getStoredColorTheme,
  setStoredColorTheme,
} from './storage';
