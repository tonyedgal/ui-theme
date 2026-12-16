---
'@ui-theme/svelte': minor
---

Add `@ui-theme/svelte` for Svelte 5.33 and later. Call `provideUITheme()` in a root component, then call `useUITheme()` in a child component. `provideUITheme()` accepts the options or a function that returns them, so a component can pass its props without a Svelte warning. The state is reactive, the server render matches hydration, and transitions start at the clicked control. The package is ESM only and has `@ui-theme/core` and `svelte` as peer dependencies.
