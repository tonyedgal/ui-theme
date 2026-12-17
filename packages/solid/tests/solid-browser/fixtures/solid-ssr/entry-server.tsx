import { generateHydrationScript, renderToString } from '@solidjs/web';
import { getThemeScript } from '@ui-theme/solid';
import { App } from './App';
import { COLOR_THEMES } from '../shared/themes';

export function render() {
  return {
    head: `<script>${getThemeScript({ colorThemes: [...COLOR_THEMES] })}</script>${generateHydrationScript()}`,
    html: renderToString(() => <App />),
  };
}
