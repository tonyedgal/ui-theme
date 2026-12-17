import {
  htmlClass,
  readThemeCookies,
  resolveThemeConfig,
  themeClasses,
  type ThemeCookies,
  type UIThemeServerOptions,
} from '@ui-theme/core/internal';
import { getThemeScript } from '@ui-theme/core/server';
import type { Theme } from '@ui-theme/core';

export type {
  ThemeCookies,
  UIThemeServerOptions,
} from '@ui-theme/core/internal';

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

// app.html can hold <script nonce="%sveltekit.nonce%">%uitheme.script%</script>
export const themeScriptPlaceholder = '%uitheme.script%';

export function readUITheme(
  cookies: ThemeCookies,
  options: UIThemeServerOptions = {}
): UIThemeServerOptions & { defaultTheme: Theme; defaultColorTheme: string } {
  return readThemeCookies(cookies, options);
}

export function uiThemeHandle(options: UIThemeServerOptions = {}) {
  resolveThemeConfig(options);

  return <Event extends { cookies: ThemeCookies }>({
    event,
    resolve,
  }: UIThemeHandleInput<Event>) => {
    const initial = readUITheme(event.cookies, options);
    const classes = themeClasses(initial);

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

export { cookieStorage } from '@ui-theme/core/internal';

export { getThemeScript } from '@ui-theme/core/server';
