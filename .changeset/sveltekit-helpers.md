---
'@ui-theme/svelte': minor
---

Add the `@ui-theme/svelte/sveltekit` entry point. `uiThemeHandle()` adds the no-flash script and the theme classes to each server response. With a Content Security Policy, put `<script nonce="%sveltekit.nonce%">%uitheme.script%</script>` in `app.html`, and the handle fills the script into that tag. `readUITheme()` reads the saved choices from cookies in a server `load` function, and `cookieStorage` keeps the choices in cookies in the browser.
