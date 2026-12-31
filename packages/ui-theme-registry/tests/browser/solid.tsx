import { render } from '@solidjs/web';
import { UIThemeProvider, useUITheme } from '@ui-theme/solid';
import { ThemeToggle } from '../../src/templates/solid/ui-sdk/theme-toggle';
import { ThemeSelector } from '../../src/templates/solid/ui-sdk/theme-selector';
import { ColorThemeSelector } from '../../src/templates/solid/ui-sdk/color-theme-selector';
import { ThemeSwitcher } from '../../src/templates/solid/ui-sdk/theme-switcher';
import { IconThemeToggle } from '../../src/templates/solid/ui-sdk/icon-theme-toggle';
import { TactileThemeToggle } from '../../src/templates/solid/ui-sdk/tactile-theme-toggle';
import { MoonThemeToggle } from '../../src/templates/solid/ui-sdk/moon-theme-toggle';
import { ThemeDisclosure } from '../../src/templates/solid/ui-sdk/theme-disclosure';
import { ColorThemeDisclosure } from '../../src/templates/solid/ui-sdk/color-theme-disclosure';

function State() {
  const theme = useUITheme();

  return (
    <output id="state">
      {theme.theme}/{theme.colorTheme}
    </output>
  );
}

render(
  () => (
    <UIThemeProvider
      defaultTheme="light"
      colorThemes={['default', 'ocean']}
      duration={0}
    >
      <ThemeToggle />
      <ThemeSelector />
      <ColorThemeSelector />
      <IconThemeToggle />
      <ThemeSwitcher />
      <TactileThemeToggle />
      <MoonThemeToggle />
      <MoonThemeToggle variant="icon" label="Icon moon" />
      <MoonThemeToggle variant="icon" label="Letter moon">
        A
      </MoonThemeToggle>
      <ThemeDisclosure label="Inline theme" direction="up" />
      <ColorThemeDisclosure label="Inline color theme" />
      <State />
    </UIThemeProvider>
  ),
  document.getElementById('root')!
);
