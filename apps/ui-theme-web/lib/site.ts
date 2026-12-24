export const siteUrl = 'https://www.ui-theme.dev';

export const siteName = 'UI-Theme';

export const siteTitle =
  'UI-Theme — Dark mode and view transitions for React and Vue';

export const siteDescription =
  'Open-source theming library, shadcn registry, and CLI. Add dark mode, color themes, and view transitions to React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Solid, Angular, and React Native.';

export const siteKeywords = [
  'UI-Theme',
  'uitheme',
  'ui theme',
  'uitheme-web',
  '@ui-theme/core',
  '@ui-theme/react',
  '@ui-theme/vue',
  '@ui-theme/svelte',
  '@ui-theme/solid',
  '@ui-theme/angular',
  '@ui-theme/react-native',
  'theming library',
  'theme library',
  'theme switcher',
  'theme toggle',
  'dark mode',
  'light mode',
  'dark mode toggle',
  'light dark mode',
  'system theme',
  'prefers-color-scheme',
  'theme transition',
  'animated theme transition',
  'view transitions API',
  'dark mode animation',
  'color themes',
  'color palette switcher',
  'CSS variables theme',
  'design tokens',
  'shadcn',
  'shadcn/ui',
  'shadcn dark mode',
  'shadcn theme',
  'shadcn registry',
  'shadcn theme toggle',
  'next-themes alternative',
  'React dark mode',
  'React theme provider',
  'Next.js dark mode',
  'Next.js theme',
  'TanStack Start dark mode',
  'Vue dark mode',
  'Vue theme',
  'Nuxt dark mode',
  'Nuxt color mode',
  'Svelte dark mode',
  'Svelte theme',
  'SvelteKit dark mode',
  'Solid dark mode',
  'SolidJS theme',
  'Angular dark mode',
  'Angular theme',
  'React Native dark mode',
  'Expo dark mode',
  'NativeWind dark mode',
  'Tailwind CSS dark mode',
  'Radix UI',
  'Base UI',
  'Reka UI',
];

export const siteAuthor = {
  name: 'Spaceman',
  url: 'https://spaceman.sh',
  twitter: '@TonyEdgal',
  github: 'https://github.com/tonyedgal',
};

export const siteRepository = 'https://github.com/tonyedgal/ui-theme';

export function absoluteUrl(path = '/') {
  return new URL(path, siteUrl).toString();
}
