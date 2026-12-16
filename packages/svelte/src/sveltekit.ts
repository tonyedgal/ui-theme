import { resolveThemeConfig } from '@ui-theme/core/internal';
import { getThemeScript } from '@ui-theme/core/server';
import type { Theme, ThemeConfig, ThemeStorage } from '@ui-theme/core';

export type UIThemeServerOptions = ThemeConfig;

export interface ThemeCookies {
  get: (name: string) => string | undefined;
}

export interface UIThemeHandleInput<Event extends { cookies: ThemeCookies }> {
  event: Event;
  resolve: (
    event: Event,
    options?: {
      transformPageChunk?: (input: {
        html: string;
        done: boolean;
      }) => string | undefined | Promise<string | undefined>;
    }
  ) => Response | Promise<Response>;
}

const maxAge = 60 * 60 * 24 * 365;

// app.html can hold <script nonce="%sveltekit.nonce%">%uitheme.script%</script>
export const themeScriptPlaceholder = '%uitheme.script%';

export function readUITheme(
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

const htmlClass = (tag: string, classes: string) =>
  /\sclass="/i.test(tag)
    ? tag.replace(
        /(\sclass=")([^"]*)"/i,
        (_, start: string, value: string) =>
          `${start}${[value, classes].filter(Boolean).join(' ')}"`
      )
    : tag.replace(/^<html/i, `<html class="${classes}"`);

export function uiThemeHandle(options: UIThemeServerOptions = {}) {
  resolveThemeConfig(options);

  return <Event extends { cookies: ThemeCookies }>({
    event,
    resolve,
  }: UIThemeHandleInput<Event>) => {
    const initial = readUITheme(event.cookies, options);
    const config = resolveThemeConfig(initial);

    const classes = [
      initial.defaultTheme === 'dark' ? config.globalClassName : '',
      `${config.colorThemePrefix}${initial.defaultColorTheme}`,
    ]
      .filter(Boolean)
      .join(' ');

    const body = getThemeScript({ ...initial, storage: false });
    let html = false;
    let head = false;

    return resolve(event, {
      transformPageChunk: ({ html: chunk }) => {
        let result = chunk;

        if (!html)
          result = result.replace(/<html(\s[^>]*)?>/i, (tag) => {
            html = true;

            return htmlClass(tag, classes);
          });

        if (!head && result.includes(themeScriptPlaceholder)) {
          head = true;
          result = result.replace(themeScriptPlaceholder, body);
        }

        if (!head)
          result = result.replace(/<head(\s[^>]*)?>/i, (tag) => {
            head = true;

            return `${tag}<script>${body}</script>`;
          });

        return result;
      },
    });
  };
}

export const cookieStorage: ThemeStorage = {
  getItem: (key) => {
    if (typeof document === 'undefined') return null;

    const entry = document.cookie
      .split('; ')
      .find((item) => item.startsWith(`${encodeURIComponent(key)}=`));

    return entry === undefined
      ? null
      : decodeURIComponent(entry.slice(entry.indexOf('=') + 1));
  },
  setItem: (key, value) => {
    document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax`;
  },
};

export { getThemeScript } from '@ui-theme/core/server';
