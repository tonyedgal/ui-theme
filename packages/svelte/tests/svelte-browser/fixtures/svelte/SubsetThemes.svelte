<script lang="ts">
  import { provideUITheme } from '@ui-theme/svelte';
  import AppearanceSelect from '../shared/AppearanceSelect.svelte';
  import Commands from './Commands.svelte';

  const singleton = new URLSearchParams(location.search).has('singleton');

  provideUITheme({
    themes: singleton ? ['light'] : ['light', 'system'],
    defaultTheme: 'light',
    storage: false,
  });
</script>

<AppearanceSelect />
<Commands />
