import { render } from '@solidjs/web';
import { UIThemeProvider } from '@ui-theme/solid';
import { ThemeHarness } from '../shared/ThemeHarness';
import { COLOR_THEMES } from '../shared/themes';
import '../shared/styles.css';

render(
  () => (
    <UIThemeProvider colorThemes={COLOR_THEMES}>
      <ThemeHarness />
    </UIThemeProvider>
  ),
  document.getElementById('app')!
);
