export const legacyDocsBase = '/docs/v2.3';

export const docsVersions = [
  { value: 'latest', label: 'Latest', base: '/docs' },
  { value: '2.3', label: 'uitheme-web 2.3', base: legacyDocsBase },
] as const;

export type DocsVersion = (typeof docsVersions)[number]['value'];

export function docsVersionFor(pathname: string): DocsVersion {
  return pathname === legacyDocsBase ||
    pathname.startsWith(`${legacyDocsBase}/`)
    ? '2.3'
    : 'latest';
}

/**
 * The same page in the other version, or that version's docs home when the
 * page does not exist there.
 */
export function docsVersionHref(
  pathname: string,
  target: DocsVersion,
  pages: Record<DocsVersion, readonly string[]>
) {
  const current = docsVersionFor(pathname);
  const from = docsVersions.find((item) => item.value === current)!;
  const to = docsVersions.find((item) => item.value === target)!;

  const rest =
    pathname === from.base || pathname.startsWith(`${from.base}/`)
      ? pathname.slice(from.base.length)
      : '';

  const href = `${to.base}${rest}`;

  return pages[target].includes(href) ? href : to.base;
}

/** A link in the 2.3 docs stays in the 2.3 docs when that page exists there. */
export function legacyDocsHref(href: string, pages: readonly string[]) {
  const [path, hash] = href.split('#');

  if (!path.startsWith('/docs/') && path !== '/docs') return href;
  const legacy = `${legacyDocsBase}${path.slice('/docs'.length)}`;

  return pages.includes(legacy) ? `${legacy}${hash ? `#${hash}` : ''}` : href;
}
