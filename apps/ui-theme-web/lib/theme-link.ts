import { z } from 'zod';
import {
  ThemeImportError,
  cleanVariables,
  type ThemeSource,
} from './theme-import';

const itemSchema = z.object({
  name: z.string().optional(),
  cssVars: z.object({
    light: z.record(z.string(), z.string()).default({}),
    dark: z.record(z.string(), z.string()).default({}),
  }),
});

export function findThemeLink(text: string) {
  if (text.includes('{')) return null;

  const link = text.match(
    /https?:\/\/\S+|(?:www\.)?(?:tweakcn\.com|ui\.shadcn\.com)\/\S*/
  )?.[0];

  if (!link) return null;

  return URL.parse(link.startsWith('http') ? link : `https://${link}`);
}

function themeRequest(link: URL) {
  const host = link.hostname.replace(/^www\./, '');

  if (host === 'tweakcn.com') {
    const id =
      link.searchParams.get('theme') ??
      link.pathname.match(
        /^\/(?:r\/themes|themes|editor\/theme)\/([\w-]+)(?:\.json)?\/?$/
      )?.[1];

    if (!id || !/^[\w-]+$/.test(id))
      throw new ThemeImportError(
        'This tweakcn link has no theme. Open the theme, select Share, and copy its link.'
      );

    return {
      site: 'tweakcn',
      url: `https://tweakcn.com/r/themes/${id}`,
    };
  }

  if (host === 'ui.shadcn.com') {
    const preset = link.searchParams.get('preset');

    if (!preset)
      throw new ThemeImportError(
        'This shadcn link has no preset code. Copy the link from shadcn create after you change a setting.'
      );

    return {
      site: 'shadcn',
      url: `/api/shadcn-theme?${new URLSearchParams({ preset })}`,
    };
  }

  throw new ThemeImportError(
    'Use a theme link from tweakcn.com or ui.shadcn.com, or paste the CSS.'
  );
}

export async function fetchTheme(
  link: URL
): Promise<ThemeSource & { label?: string }> {
  const { site, url } = themeRequest(link);

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });

    if (!response.ok) throw new Error(`Status ${response.status}`);

    const { name, cssVars } = itemSchema.parse(await response.json());

    return {
      label: site === 'tweakcn' ? name : undefined,
      light: cleanVariables(cssVars.light),
      dark: cleanVariables(cssVars.dark),
    };
  } catch {
    throw new ThemeImportError(
      `The theme did not load from ${site}. Check the link, then try again.`
    );
  }
}
