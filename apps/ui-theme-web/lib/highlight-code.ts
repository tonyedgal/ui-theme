import 'server-only';
import { cache } from 'react';
import { codeToHtml, type ShikiTransformer } from 'shiki';
import { codeThemes } from './code-themes';
import { tokenClass, tokenCss } from './token-classes';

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

  return tokenCss(names);
}
