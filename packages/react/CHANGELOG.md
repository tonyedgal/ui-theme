# @ui-theme/react

## 2.5.0

### Patch Changes

- @ui-theme/core@2.5.0

## 2.4.0

### Minor Changes

- d11966a: UI-Theme now ships one package for each framework. `@ui-theme/core` holds the
  theme state, storage, no-flash script, and transitions. `@ui-theme/react` adds
  the React, Next.js (`./next`, `./next/server`), and TanStack Start (`./tanstack`)
  entry points. `@ui-theme/vue` adds the Vue plugin, `./bootstrap`, and the Nuxt
  module (`./nuxt`). Each framework package has `@ui-theme/core` and its framework
  as peer dependencies, so an app installs only the code for its framework.

  Apps on `uitheme-web` 2.3.0 keep working and need no change. Run
  `npx @ui-theme/cli migrate packages` to move an app to the new packages.

### Patch Changes

- Updated dependencies [d11966a]
  - @ui-theme/core@2.4.0
