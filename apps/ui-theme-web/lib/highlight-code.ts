import 'server-only';
import { cache } from 'react';
import { codeToHtml, type ShikiTransformer } from 'shiki';
import { codeThemes } from './code-themes';

const tokenStyles = new Map<string, string>();

// Class names hash the style, so every prerender worker names a style the same way.
function tokenClass(style: string) {
  let hash = 0x811c9dc5;

  for (let index = 0; index < style.length; index++) {
    hash = Math.imul(hash ^ style.charCodeAt(index), 0x01000193);
  }

  const name = `sk-${(hash >>> 0).toString(36)}`;
  const known = tokenStyles.get(name);

  if (known !== undefined && known !== style)
    throw new Error(`Code token classes collide: ${name}.`);

  tokenStyles.set(name, style);

  return name;
}

// Each token carries the colors of every theme, so a shared class is far
// smaller than repeating the inline style on each token.
const tokenClasses: ShikiTransformer = {
  span(node) {
    const { style } = node.properties;

    if (style == null) return;

    delete node.properties.style;
    this.addClassToHast(node, tokenClass(String(style)));
  },
};

export const highlightCode = cache(async (code: string, language = 'tsx') =>
  codeToHtml(code, {
    lang: language,
    themes: codeThemes,
    defaultColor: false,
    transformers: [tokenClasses],
  })
);

export function codeTokenCss(html: Iterable<string>) {
  const names = new Set<string>();

  for (const block of html) {
    for (const [, name] of block.matchAll(/<span class="(sk-[0-9a-z]+)"/g))
      names.add(name);
  }

  return [...names]
    .sort()
    .map((name) => `.${name}{${tokenStyles.get(name)}}`)
    .join('');
}
