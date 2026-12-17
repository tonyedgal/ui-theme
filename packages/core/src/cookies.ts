import { resolveThemeConfig } from './config';
import type { ThemeStorage } from './controller';
import type { Theme, ThemeConfig } from './types';

export type UIThemeServerOptions = ThemeConfig;

export interface ThemeCookies {
  get: (name: string) => string | undefined;
}

const maxAge = 60 * 60 * 24 * 365;

export function readThemeCookies(
  cookies: ThemeCookies,
  options: UIThemeServerOptions = {}
): UIThemeServerOptions & { defaultTheme: Theme; defaultColorTheme: string } {
  const config = resolveThemeConfig(options);
  const theme = cookies.get(config.storageKey);
  const colorTheme = cookies.get(config.colorStorageKey);

  return {
    ...options,
    defaultTheme:
      config.themes.find((item) => item === theme) ?? config.defaultTheme,
    defaultColorTheme:
      config.colorThemes.find((item) => item === colorTheme) ??
      config.defaultColorTheme,
  };
}

// the html classes for the saved choice, as the no-flash script sets them
export function themeClasses(initial: UIThemeServerOptions): string {
  const config = resolveThemeConfig(initial);

  return [
    initial.defaultTheme === 'dark' ? config.globalClassName : '',
    `${config.colorThemePrefix}${config.defaultColorTheme}`,
  ]
    .filter(Boolean)
    .join(' ');
}

export const htmlClass = (tag: string, classes: string) =>
  /\sclass="/i.test(tag)
    ? tag.replace(
        /(\sclass=")([^"]*)"/i,
        (_, start: string, value: string) =>
          `${start}${[value, classes].filter(Boolean).join(' ')}"`
      )
    : tag.replace(/^<html/i, `<html class="${classes}"`);

export const parseCookies = (header: string): ThemeCookies => ({
  get: (name) => {
    const entry = header
      .split(/;\s*/)
      .find((item) => item.startsWith(`${encodeURIComponent(name)}=`));

    return entry === undefined
      ? undefined
      : decodeURIComponent(entry.slice(entry.indexOf('=') + 1));
  },
});

export const cookieStorage: ThemeStorage = {
  getItem: (key) =>
    typeof document === 'undefined'
      ? null
      : (parseCookies(document.cookie).get(key) ?? null),
  setItem: (key, value) => {
    document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax`;
  },
};
