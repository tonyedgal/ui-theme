<script lang="ts">
  import { useUITheme } from '@ui-theme/svelte';
  import ThemeSelect from './ThemeSelect.svelte';

  const theme = useUITheme();

  function select(value: string, element: HTMLElement) {
    const selected = theme.themes.find((option) => option === value);

    if (selected) void theme.switchTheme(selected, { element });
  }
</script>

<ThemeSelect
  label="Theme"
  value={theme.theme}
  options={theme.themes}
  disabled={!theme.mounted}
  onselect={select}
/>
