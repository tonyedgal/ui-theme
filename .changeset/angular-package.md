---
'@ui-theme/angular': minor
---

Add `@ui-theme/angular` for Angular 21 and 22. Add `provideUITheme()` to the application providers, then call `injectUITheme()` in a component. `injectUITheme()` returns signals and the theme actions, and accepts the transition settings or a function that returns them. The package uses no decorators. The server render matches hydration, and transitions start at the clicked control. The package is ESM only and has `@ui-theme/core` and `@angular/core` as peer dependencies.
