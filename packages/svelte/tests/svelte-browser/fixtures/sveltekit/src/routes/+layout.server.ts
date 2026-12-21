import { readUITheme } from '@ui-theme/svelte/sveltekit';
import type { ThemeCookies } from '@ui-theme/svelte/sveltekit';
import { themeOptions } from '../theme';

export const load = ({ cookies }: { cookies: ThemeCookies }) => ({
  uiTheme: readUITheme(cookies, themeOptions),
});
