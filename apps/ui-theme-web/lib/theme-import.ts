import type { ImportedTheme, ThemeVariables } from './imported-themes';

export class ThemeImportError extends Error {}

export interface ThemeSource {
  light: ThemeVariables;
  dark: ThemeVariables;
}

const pairs = [
  'card',
  'popover',
  'primary',
  'secondary',
  'muted',
  'accent',
  'destructive',
  'sidebar',
  'sidebar-primary',
  'sidebar-accent',
];

const colorNames = [
  'background',
  'foreground',
  ...pairs.flatMap((name) => [name, `${name}-foreground`]),
  'border',
  'input',
  'ring',
  'sidebar-border',
  'sidebar-ring',
  ...[1, 2, 3, 4, 5].map((index) => `chart-${index}`),
];

const shadowNames = [
  'shadow',
  ...['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'].map(
    (size) => `shadow-${size}`
  ),
];

const siteProperties = new Map([
  ...colorNames.map((name) => [name, 'color'] as const),
  ...shadowNames.map((name) => [name, 'box-shadow'] as const),
  ['radius', 'border-radius'] as const,
]);

const siteTokens = {
  surface: 'var(--card)',
  canvas: 'var(--muted)',
  inset: 'var(--background)',
  'muted-strong': 'var(--muted)',
  'border-strong': 'var(--border)',
  'primary-ink': 'var(--primary)',
  tag: 'var(--accent)',
  'tag-foreground': 'var(--accent-foreground)',
  'shadow-lift': 'var(--shadow-lg)',
  'card-shadow': '0 0 0 1px var(--border), var(--shadow-sm)',
  'card-shadow-raised': '0 0 0 1px var(--border), var(--shadow-lg)',
};

const hslChannels =
  /^-?[\d.]+(?:deg)?[\s,]+[\d.]+%[\s,]+[\d.]+%(?:\s*[/,]\s*[\d.]+%?)?$/;

const lightSelector =
  /^(?:(?::root|html)?(?:\.light|\[data-theme="light"\])?|\.theme-[\w-]+)$/;

const darkSelector =
  /^(?::root|html)?(?:\.theme-[\w-]+)?(?:\.dark|\[data-theme="dark"\])(?:\.theme-[\w-]+)?$/;

function collectRules(
  rules: CSSRuleList,
  source: ThemeSource,
  names: Set<string>,
  prefersDark = false
) {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) {
      for (const part of rule.selectorText.split(',')) {
        const selector = part.trim();
        const dark = darkSelector.test(selector);

        if (!dark && !lightSelector.test(selector)) continue;

        const name = selector.match(/\.theme-[\w-]+/)?.[0];

        if (name) names.add(name);

        const target = dark || prefersDark ? source.dark : source.light;

        for (const property of rule.style) {
          if (property.startsWith('--'))
            target[property.slice(2)] = rule.style
              .getPropertyValue(property)
              .trim();
        }
      }
    } else if ('cssRules' in rule && rule.cssRules instanceof CSSRuleList) {
      collectRules(
        rule.cssRules,
        source,
        names,
        prefersDark ||
          (rule instanceof CSSMediaRule &&
            /prefers-color-scheme:\s*dark/.test(rule.conditionText))
      );
    }
  }
}

export function readThemeCss(css: string): ThemeSource {
  const sheet = new CSSStyleSheet();
  const source: ThemeSource = { light: {}, dark: {} };
  const names = new Set<string>();
  sheet.replaceSync(css);
  collectRules(sheet.cssRules, source, names);

  if (names.size > 1)
    throw new ThemeImportError(
      'This CSS has more than one theme. Paste one theme at a time.'
    );

  return source;
}

// the browser rejects a value that could end the declaration, so remote text cannot add rules
export function cleanVariables(variables: ThemeVariables): ThemeVariables {
  const { style } = document.createElement('div');

  return Object.fromEntries(
    Object.entries(variables).flatMap(([key, value]) => {
      const name = key.replace(/^--/, '');

      if (!/^[\w-]+$/.test(name)) return [];
      style.setProperty(`--${name}`, value);
      const clean = style.getPropertyValue(`--${name}`).trim();

      return clean ? [[name, clean]] : [];
    })
  );
}

function resolveValue(value: string, variables: ThemeVariables, depth = 0) {
  const resolved: string = value.replace(
    /var\(\s*--([\w-]+)\s*\)/g,
    (reference, name: string) =>
      depth < 10 && variables[name] !== undefined
        ? resolveValue(variables[name], variables, depth + 1)
        : reference
  );

  return resolved;
}

function siteVariables(variables: ThemeVariables, unreadable: Set<string>) {
  const site: ThemeVariables = {};

  for (const [name, property] of siteProperties) {
    const source =
      name === 'sidebar' && variables.sidebar === undefined
        ? 'sidebar-background'
        : name;

    if (variables[source] === undefined) continue;

    const raw = resolveValue(variables[source], variables);
    const value = hslChannels.test(raw) ? `hsl(${raw})` : raw;

    if (value.includes('var(') || !CSS.supports(property, value))
      unreadable.add(`--${source}`);
    else site[name] = value;
  }

  return site;
}

function cssBlock(selector: string, variables: ThemeVariables) {
  const lines = Object.entries(variables).map(
    ([name, value]) => `  --${name}: ${value};`
  );

  return `${selector} {\n${lines.join('\n')}\n}`;
}

export function themeCss(theme: ImportedTheme) {
  return [
    cssBlock(`.theme-${theme.name}`, theme.light),
    cssBlock(`.theme-${theme.name}.dark`, theme.dark),
  ].join('\n\n');
}

export function themeKey(label: string) {
  return label
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function createTheme(source: ThemeSource, label: string) {
  const { light } = source;
  const hasDark = Object.keys(source.dark).length > 0;
  const dark = { ...light, ...source.dark };

  if (!colorNames.some((name) => name in dark))
    throw new ThemeImportError(
      'This CSS has no theme colors. Add variables such as --background and --primary to a :root block.'
    );

  if (!colorNames.some((name) => name in light))
    throw new ThemeImportError(
      'This CSS has no light colors. Add a :root block.'
    );

  const name = themeKey(label);
  const unreadable = new Set<string>();
  const siteLight = siteVariables(light, unreadable);
  const siteDark = siteVariables(dark, unreadable);

  if (!Object.keys(siteLight).length)
    throw new ThemeImportError(
      `The browser cannot read these colors: ${[...unreadable].join(', ')}.`
    );

  // :root raises the specificity above the default .dark block, whatever the sheet order
  const css = [
    cssBlock(`:root.theme-${name}`, { ...siteTokens, ...siteLight }),
    cssBlock(`:root.theme-${name}.dark`, { ...siteTokens, ...siteDark }),
  ].join('\n');

  const theme: ImportedTheme = { name, label, light, dark, css };

  return { theme, hasDark, unreadable: [...unreadable] };
}

export function usesHslChannels(theme: ImportedTheme) {
  return colorNames.some((name) => hslChannels.test(theme.light[name] ?? ''));
}

const systemFont =
  /^(?:var\(|-|ui-|system-ui|sans-serif|serif|monospace|inherit|georgia|arial|helvetica|menlo|monaco|consolas|courier|times)/i;

export function themeFonts(theme: ImportedTheme) {
  const families = ['font-sans', 'font-serif', 'font-mono'].flatMap((name) => {
    const family = theme.light[name]
      ?.split(',')[0]
      ?.trim()
      .replace(/^["']|["']$/g, '');

    return family && !systemFont.test(family) ? [family] : [];
  });

  return [...new Set(families)];
}
