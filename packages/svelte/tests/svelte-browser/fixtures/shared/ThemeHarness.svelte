<script lang="ts">
  import { ThemeAnimationType, useUITheme } from '@ui-theme/svelte';
  import AppearanceSelect from './AppearanceSelect.svelte';
  import ThemeSelect from './ThemeSelect.svelte';

  let effect = $state<ThemeAnimationType>(ThemeAnimationType.CIRCLE);

  const logo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#34a85a" d="M50 0 100 50 50 100 0 50z"/></svg>')}`;

  const theme = useUITheme(() => ({
    animationType: effect,
    duration: 600,
    logo,
  }));

  const effects = Object.values(ThemeAnimationType);

  const title = (value: string) => value[0]!.toUpperCase() + value.slice(1);
</script>

<main data-ready={theme.mounted}>
  <h1>Theme harness</h1>
  <button
    type="button"
    disabled={!theme.mounted}
    onclick={(event) => theme.toggleTheme(event)}
  >
    Preview transition
  </button>
  <AppearanceSelect />
  <ThemeSelect
    label="Color theme"
    value={theme.colorTheme}
    options={theme.colorThemes}
    disabled={!theme.mounted}
    onselect={(value, element) => theme.switchColorTheme(value, { element })}
  />
  <select bind:value={effect} aria-label="Transition style">
    {#each effects as value (value)}
      <option {value}>{value}</option>
    {/each}
  </select>
  <div>
    {#each theme.colorThemes as palette (palette)}
      <button
        type="button"
        aria-pressed={theme.isColorThemeActive(palette)}
        disabled={!theme.mounted}
        onclick={(event) => theme.createColorThemeToggle(palette)(event)}
      >
        {title(palette)}
      </button>
    {/each}
  </div>
</main>
