# @ui-theme/vue

Animated light and dark mode and color themes for Vue and Nuxt. Seven
transitions use the View Transitions API. Reduced motion is respected.

## Install

```sh
npm install @ui-theme/core @ui-theme/vue
```

## Use

Install the plugin:

```ts
import { createApp } from 'vue';
import { createUITheme } from '@ui-theme/vue';
import App from './App.vue';

createApp(App)
  .use(createUITheme({ animationType: 'slide' }))
  .mount('#app');
```

Then switch themes from a component:

```vue
<script setup lang="ts">
import { useUITheme } from '@ui-theme/vue';

const { resolvedTheme, switchTheme } = useUITheme();
</script>

<template>
  <button
    @click="switchTheme(resolvedTheme === 'dark' ? 'light' : 'dark', $event)"
  >
    Toggle theme
  </button>
</template>
```

For Nuxt, add the module:

```ts
export default defineNuxtConfig({
  modules: ['@ui-theme/vue/nuxt'],
});
```

## Entry points

| Import                    | Contents                                         |
| ------------------------- | ------------------------------------------------ |
| `@ui-theme/vue`           | `createUITheme`, `UIThemeProvider`, `useUITheme` |
| `@ui-theme/vue/bootstrap` | `getThemeScript` for the no-flash script         |
| `@ui-theme/vue/nuxt`      | The Nuxt 4 module                                |

## Documentation

See the [Vue](https://www.ui-theme.dev/docs/guides/vue) and
[Nuxt](https://www.ui-theme.dev/docs/guides/nuxt) guides, and
[ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
