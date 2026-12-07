'use client';

import { SharedThemeContext } from './shared-theme-context';
import { useHydrated } from '../hooks/use-hydrated';
import { getThemeLogoOptions } from '../../core/logo';

import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { useTheme } from '../hooks/use-theme';
import { useTransitionFreeze } from '../hooks/use-transition-freeze';
import type { UseThemeReturn } from '../types';
import {
  Theme,
  ColorTheme,
  ThemeAnimationType,
  ThemeAnimationOptions,
} from '../../core/types';
import { DEFAULT_DURATION } from '../../core/constants';

/**
 * Context type for the UI Theme Provider
 */
export interface UIThemeContextType extends UseThemeReturn {
  /** Legacy convenience wrapper; does not mutate the shared ref. */
  switchThemeFromElement: (theme: Theme, element: Element) => Promise<void>;
}

const UIThemeContext = createContext<UIThemeContextType | undefined>(undefined);

/**
 * Props for the UI Theme Provider
 */
export type UIThemeProviderProps = ThemeAnimationOptions & {
  /** React children to wrap with theme context */
  children: ReactNode;
  /** Available theme options */
  themes?: readonly Theme[];
  /** Available color theme options */
  colorThemes?: readonly ColorTheme[];
  /** Default theme to use */
  defaultTheme?: Theme;
  /** Default color theme to use */
  defaultColorTheme?: ColorTheme;
  /** Animation type for theme transitions */
  animationType?: ThemeAnimationType | `${ThemeAnimationType}`;
  /** Animation duration in milliseconds */
  duration?: number;
  /** Storage key for theme */
  storageKey?: string;
  /** Storage key for color theme */
  colorStorageKey?: string;
  /** Class name for dark mode */
  globalClassName?: string;
  /** Prefix for color theme classes */
  colorThemePrefix?: string;
  /** CSP nonce for the `<style>` elements injected for transitions */
  nonce?: string;
  disableTransitionOnChange?: boolean;
};

/**
 * UI Theme Provider - Provides centralized theme state management
 *
 * This provider creates a single source of truth for theme state using the useTheme hook.
 * All theme-related components should consume from this context to ensure synchronization.
 *
 * @param props - Provider configuration options
 */
export const UIThemeProvider: React.FC<UIThemeProviderProps> = ({
  children,
  themes = ['light', 'dark', 'system'],
  colorThemes = ['default'],
  defaultTheme = 'system',
  defaultColorTheme = colorThemes[0] ?? 'default',
  animationType = ThemeAnimationType.CIRCLE,
  clipPathDirection,
  animationPosition,
  logo,
  logoLight,
  logoDark,
  logoWidth,
  logoHeight,
  gradientWidth,
  duration = DEFAULT_DURATION,
  storageKey,
  colorStorageKey,
  globalClassName,
  colorThemePrefix,
  nonce,
  disableTransitionOnChange = false,
}) => {
  const mounted = useHydrated();
  const freeze = useTransitionFreeze(disableTransitionOnChange, nonce);

  const themeState = useTheme({
    themes,
    colorThemes,
    defaultTheme,
    defaultColorTheme,
    animationType,
    clipPathDirection,
    animationPosition,
    ...getThemeLogoOptions({ logo, logoLight, logoDark }),
    logoWidth,
    logoHeight,
    gradientWidth,
    duration,
    storageKey,
    colorStorageKey,
    globalClassName,
    colorThemePrefix,
    nonce,
  });

  const contextValue = useMemo<UIThemeContextType>(
    () => ({
      ...themeState,
      setTheme: freeze(themeState.setTheme),
      setColorTheme: freeze(themeState.setColorTheme),
      switchThemeFromElement: (theme: Theme, element: Element) =>
        themeState.switchTheme(theme, { element }),
    }),
    [themeState, freeze]
  );

  if (!mounted) {
    const loadingContextValue: UIThemeContextType = {
      themes,
      colorThemes,
      mounted: false,
      systemTheme: 'light',
      ref: { current: null },
      theme: defaultTheme,
      colorTheme: defaultColorTheme,
      resolvedTheme: defaultTheme === 'dark' ? 'dark' : 'light',
      setTheme: () => {},
      setColorTheme: () => {},
      switchTheme: async () => {},
      switchThemeFromElement: async () => {},
      switchColorTheme: async () => {},
      toggleTheme: async () => {},
      toggleLightTheme: async () => {},
      toggleDarkTheme: async () => {},
      toggleColorTheme: async () => {},
      createColorThemeToggle: () => async () => {},
      isColorThemeActive: () => false,
    };

    return (
      <UIThemeContext.Provider value={loadingContextValue}>
        <SharedThemeContext.Provider value={loadingContextValue}>
          {children}
        </SharedThemeContext.Provider>
      </UIThemeContext.Provider>
    );
  }

  return (
    <UIThemeContext.Provider value={contextValue}>
      <SharedThemeContext.Provider value={contextValue}>
        {children}
      </SharedThemeContext.Provider>
    </UIThemeContext.Provider>
  );
};

/**
 * Hook to consume the UI Theme context
 *
 * @returns Theme context value with all theme state and methods
 * @throws Error if used outside of UIThemeProvider
 */
export const useUITheme = (): UIThemeContextType => {
  const context = useContext(SharedThemeContext);

  if (context === null) {
    throw new Error('useUITheme must be used within a UIThemeProvider');
  }

  return {
    ...context,
    switchThemeFromElement: (theme, element) =>
      context.switchTheme(theme, { element }),
  };
};
