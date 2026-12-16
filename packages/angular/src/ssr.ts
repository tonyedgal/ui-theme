import { getThemeScript } from '@ui-theme/core/server';
import type { Theme } from '@ui-theme/core';
import {
  htmlClass,
  parseCookies,
  readThemeCookies,
  themeClasses,
  type UIThemeServerOptions,
} from '@ui-theme/core/internal';

export { cookieStorage } from '@ui-theme/core/internal';

export type { UIThemeServerOptions } from '@ui-theme/core/internal';

// the server reads the request cookies, and the browser reads document.cookie
export function readUITheme(
  request: Request | null | undefined,
  options: UIThemeServerOptions = {}
): UIThemeServerOptions & { defaultTheme: Theme; defaultColorTheme: string } {
  const header = request
    ? (request.headers.get('cookie') ?? '')
    : typeof document === 'undefined'
      ? ''
      : document.cookie;

  return readThemeCookies(parseCookies(header), options);
}

export async function withUITheme(
  response: Response | null,
  request: Request,
  options: UIThemeServerOptions = {}
): Promise<Response | null> {
  if (!response?.headers.get('content-type')?.includes('text/html'))
    return response;

  const initial = readUITheme(request, options);
  const html = await response.text();

  // angular reads the csp nonce from ngCspNonce on the root element
  const nonce = /\sngCspNonce="([\w+/=-]+)"/i.exec(html)?.[1];

  const script = `<script${nonce ? ` nonce="${nonce}"` : ''}>${getThemeScript({ ...initial, storage: false })}</script>`;

  const body = html
    .replace(/<html(\s[^>]*)?>/i, (tag) =>
      htmlClass(tag, themeClasses(initial))
    )
    .replace(/<head(\s[^>]*)?>/i, (tag) => `${tag}${script}`);

  const headers = new Headers(response.headers);
  headers.delete('content-length');

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
