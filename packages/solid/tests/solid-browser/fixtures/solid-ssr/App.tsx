import { UIThemeProvider } from '@ui-theme/solid';
import { ThemeHarness } from '../shared/ThemeHarness';
import { COLOR_THEMES } from '../shared/themes';

export function App() {
  return (
    <UIThemeProvider colorThemes={COLOR_THEMES}>
      <ThemeHarness />
    </UIThemeProvider>
  );
}
