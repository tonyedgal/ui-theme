---
'@ui-theme/cli': patch
---

`init` and `migrate` treat `@ui-theme/web` as UI-Theme 1 only when
`package.json` declares a 1.x range or an import uses a 1.x entry point. From
version 2, `@ui-theme/web` is a different package, and the CLI leaves it
unchanged.
