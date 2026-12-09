---
'uitheme-web': minor
---

Add the theme script for React single-page apps. `getThemeScript()` is now exported from `uitheme-web/core`, which does not load React, so build config files can import it. The new `uitheme-web/vite` entry adds `themeScript()`, a plugin that puts the script first in `<head>`. Farm accepts the same plugin in `vitePlugins`.
