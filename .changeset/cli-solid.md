---
'@ui-theme/cli': minor
---

Add Solid apps. The CLI detects a Vite Solid app, installs `@ui-theme/core` and `@ui-theme/solid`, and the UI SDK base installs all eight controls for Solid 2. `init` wraps the element in the `render()` call of `src/index.tsx` or `src/main.tsx` in `<UIThemeProvider>` from `@ui-theme/solid`. The CLI refuses the UI SDK base for Solid 1 before it writes a file.
