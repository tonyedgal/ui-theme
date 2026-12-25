# @ui-theme/svelte

## 2.5.0

### Patch Changes

- @ui-theme/core@2.5.0

## 2.4.0

### Minor Changes

- 9d247a3: Add `@ui-theme/svelte` for Svelte 5.33 and later. Call `provideUITheme()` in a root component, then call `useUITheme()` in a child component. `provideUITheme()` accepts the options or a function that returns them, so a component can pass its props without a Svelte warning. The state is reactive, the server render matches hydration, and transitions start at the clicked control. The package is ESM only and has `@ui-theme/core` and `svelte` as peer dependencies.
- 9d247a3: Add the `@ui-theme/svelte/sveltekit` entry point. `uiThemeHandle()` adds the no-flash script and the theme classes to each server response. With a Content Security Policy, put `<script nonce="%sveltekit.nonce%">%uitheme.script%</script>` in `app.html`, and the handle fills the script into that tag. `readUITheme()` reads the saved choices from cookies in a server `load` function, and `cookieStorage` keeps the choices in cookies in the browser.

### Patch Changes

- Updated dependencies [d11966a]
  - @ui-theme/core@2.4.0
