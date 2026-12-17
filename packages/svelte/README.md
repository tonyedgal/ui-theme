# @ui-theme/svelte

Animated light and dark mode and color themes for Svelte 5 and SvelteKit. Seven
transitions use the View Transitions API. Reduced motion is respected.

## Install

```sh
npm install @ui-theme/core @ui-theme/svelte
```

## Use

Call `provideUITheme()` in a root component:

```svelte
<script lang="ts">
  import { provideUITheme } from '@ui-theme/svelte';

  let { children } = $props();

  provideUITheme({ animationType: 'slide' });
</script>

{@render children()}
```

Then switch themes from a child component:

```svelte
<script lang="ts">
  import { useUITheme } from '@ui-theme/svelte';

  const theme = useUITheme();
</script>

<button
  onclick={(event) =>
    theme.switchTheme(theme.resolvedTheme === 'dark' ? 'light' : 'dark', event)}
>
  Toggle theme
</button>
```

## Entry points

| Import                       | Contents                                                    |
| ---------------------------- | ----------------------------------------------------------- |
| `@ui-theme/svelte`           | `provideUITheme`, `useUITheme`, and `getThemeScript`        |
| `@ui-theme/svelte/sveltekit` | `uiThemeHandle`, `readUITheme`, and `cookieStorage` for SSR |

## Documentation

See the [Svelte](https://www.ui-theme.dev/docs/guides/svelte) and
[SvelteKit](https://www.ui-theme.dev/docs/guides/sveltekit) guides, and
[ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
