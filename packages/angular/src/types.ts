import type {
  Theme,
  ThemeConfig,
  ThemeStorage,
  ThemeTransitionSettings,
} from '@ui-theme/core';

export type { ThemeStorage } from '@ui-theme/core';

export type ThemeTransitionInput =
  | boolean
  | {
      element?: Element | null;
      origin?: { x: number; y: number };
      animationOff?: boolean;
    };

export type ThemeTrigger = ThemeTransitionInput | MouseEvent;

export type TransitionOptions = ThemeTransitionSettings;

export type UIThemeOptions = Omit<ThemeConfig, 'themes' | 'colorThemes'> &
  TransitionOptions & {
    themes?: readonly Theme[];
    colorThemes?: readonly string[];
    storage?: ThemeStorage | false;
    onThemeChange?: (theme: Theme) => void;
    onColorThemeChange?: (theme: string) => void;
  };

// a getter keeps component props reactive when the transition reads them.
export type TransitionSettings = TransitionOptions | (() => TransitionOptions);
