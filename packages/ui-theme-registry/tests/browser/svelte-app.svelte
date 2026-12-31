<script lang="ts">
  import { provideUITheme, useUITheme } from '@ui-theme/svelte';
  import ThemeToggle from '../../src/templates/svelte/ui-sdk/theme-toggle.svelte';
  import ThemeSelector from '../../src/templates/svelte/ui-sdk/theme-selector.svelte';
  import ColorThemeSelector from '../../src/templates/svelte/ui-sdk/color-theme-selector.svelte';
  import ThemeSwitcher from '../../src/templates/svelte/ui-sdk/theme-switcher.svelte';
  import IconThemeToggle from '../../src/templates/svelte/ui-sdk/icon-theme-toggle.svelte';
  import TactileThemeToggle from '../../src/templates/svelte/ui-sdk/tactile-theme-toggle.svelte';
  import MoonThemeToggle from '../../src/templates/svelte/ui-sdk/moon-theme-toggle.svelte';
  import ThemeDisclosure from '../../src/templates/svelte/ui-sdk/theme-disclosure.svelte';
  import ColorThemeDisclosure from '../../src/templates/svelte/ui-sdk/color-theme-disclosure.svelte';

  provideUITheme({
    defaultTheme: 'light',
    colorThemes: ['default', 'ocean'],
    duration: 0,
  });

  const theme = useUITheme();
</script>

<ThemeToggle />
<ThemeSelector />
<ColorThemeSelector />
<IconThemeToggle /><ThemeSwitcher />
<TactileThemeToggle />
<MoonThemeToggle />
<MoonThemeToggle variant="icon" label="Icon moon" />
<MoonThemeToggle variant="icon" label="Letter moon">A</MoonThemeToggle>
<ThemeDisclosure label="Inline theme" direction="up" />
<ColorThemeDisclosure label="Inline color theme" />
<output id="state">{theme.theme}/{theme.colorTheme}</output>
