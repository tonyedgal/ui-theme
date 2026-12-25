# @ui-theme/angular

## 2.5.0

### Patch Changes

- @ui-theme/core@2.5.0

## 2.4.0

### Minor Changes

- 3a62ebe: Add `@ui-theme/angular` for Angular 21 and 22. Add `provideUITheme()` to the application providers, then call `injectUITheme()` in a component. `injectUITheme()` returns signals and the theme actions, and accepts the transition settings or a function that returns them. The package uses no decorators. The server render matches hydration, and transitions start at the clicked control. The package is ESM only and has `@ui-theme/core` and `@angular/core` as peer dependencies.
- 3a62ebe: Add the `@ui-theme/angular/ssr` entry point for Angular server rendering. `withUITheme()` adds the theme classes and the no-flash script to the HTML response of `AngularNodeAppEngine` or `AngularAppEngine`, and uses the nonce from `ngCspNonce`. `readUITheme()` reads the theme cookies from `REQUEST` on the server and from `document.cookie` in the browser, so hydration matches. `cookieStorage` keeps the choices in cookies.

### Patch Changes

- Updated dependencies [d11966a]
  - @ui-theme/core@2.4.0
