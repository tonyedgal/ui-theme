<script lang="ts">
  import { useUITheme } from '@ui-theme/svelte';

  const state = useUITheme();
</script>

<div>
  <output data-theme={state.theme}>{state.theme}</output>
  <button type="button" onclick={() => state.toggleTheme(true)}>Toggle</button>
</div>
