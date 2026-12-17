---
'@ui-theme/angular': minor
---

Add the `@ui-theme/angular/ssr` entry point for Angular server rendering. `withUITheme()` adds the theme classes and the no-flash script to the HTML response of `AngularNodeAppEngine` or `AngularAppEngine`, and uses the nonce from `ngCspNonce`. `readUITheme()` reads the theme cookies from `REQUEST` on the server and from `document.cookie` in the browser, so hydration matches. `cookieStorage` keeps the choices in cookies.
