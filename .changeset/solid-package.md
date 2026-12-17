---
'@ui-theme/solid': minor
---

Add `@ui-theme/solid` for Solid 2. Wrap the app in `<UIThemeProvider>`, then call `useUITheme()` in a child component. `useUITheme()` accepts the transition settings or a function that returns them. The state is reactive, the server render matches hydration, and transitions start at the clicked control. The package is ESM only and has `@ui-theme/core` and `solid-js` as peer dependencies.
