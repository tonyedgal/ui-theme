---
'uitheme-web': patch
---

Deprecate `ViteUIThemeProvider` and `useViteUITheme`. Use `UIThemeProvider` and `useUITheme` from `uitheme-web/react`. They work with every build tool. For the script that prevents a flash on load, use `themeScript()` from `uitheme-web/vite` or `getThemeScript()` from `uitheme-web/core`.

`disableTransitionOnChange` works differently in the two providers. `ViteUIThemeProvider` turns off CSS transitions for `setTheme`, `setColorTheme`, and `switchTheme`. `UIThemeProvider` turns them off for `setTheme` and `setColorTheme` only.
