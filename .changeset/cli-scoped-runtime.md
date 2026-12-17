---
'@ui-theme/cli': minor
---

`init` and `add` now install the runtime packages that the registry items list,
`@ui-theme/core` and `@ui-theme/react` or `@ui-theme/vue`, and the new controls
import these packages. In an app on `uitheme-web`, `init` and `add` change
nothing and print the migration command. The new `uitheme migrate packages`
command moves the imports and `package.json` from `uitheme-web` to the
`@ui-theme` packages. An older registry revision, selected with `--revision`,
still installs `uitheme-web`, and the CLI refuses it in an app on the `@ui-theme`
packages.

`UITHEME_PACKAGES` replaces `UITHEME_WEB_VERSION`. It selects a dist-tag, a
version, or a packed `.tgz` file for each runtime package, for example
`UITHEME_PACKAGES=@ui-theme/core@next,@ui-theme/react@next`.
