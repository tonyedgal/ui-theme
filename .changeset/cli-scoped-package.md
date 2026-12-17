---
'@ui-theme/cli': minor
---

The CLI is now `@ui-theme/cli` and releases with the same version as the
`@ui-theme` packages. Run it with `npx @ui-theme/cli`. The command is still
`uitheme`. `uitheme-cli` 1.4.0 stays on npm for apps on `uitheme-web` 2.3.0.

`@ui-theme/cli` reads the registry from `/r/v2/manifest.json`. A registry
revision from before the `@ui-theme` packages needs `uitheme-cli` 1.4.0, so
`--revision` with such a revision prints the command to use.

`migrate` now moves a UI-Theme 1 app straight to `@ui-theme/core` and the
package for its framework. You do not need to run `migrate packages` after it.
