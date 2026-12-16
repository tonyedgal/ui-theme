---
'@ui-theme/core': minor
'@ui-theme/react': minor
'@ui-theme/vue': minor
'uitheme-web': minor
---

UI-Theme now ships one package for each framework. `@ui-theme/core` holds the
theme state, storage, no-flash script, and transitions. `@ui-theme/react` adds
the React, Next.js (`./next`, `./next/server`), and TanStack Start (`./tanstack`)
entry points. `@ui-theme/vue` adds the Vue plugin, `./bootstrap`, and the Nuxt
module (`./nuxt`). Each framework package has `@ui-theme/core` and its framework
as peer dependencies, so an app installs only the code for its framework.

`uitheme-web` contains the same code with the same entry points, module formats,
and exports as 2.3.0. Existing projects need no change.
