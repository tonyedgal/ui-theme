<script lang="ts">
  import { provideUITheme } from '@ui-theme/svelte';
  import ThemeHarness from '../shared/ThemeHarness.svelte';
  import { COLOR_THEMES } from '../shared/themes';

  provideUITheme({ colorThemes: COLOR_THEMES });
</script>

<ThemeHarness />
