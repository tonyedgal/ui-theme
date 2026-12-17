---
'@ui-theme/cli': minor
---

Add Angular apps. The CLI detects an Angular 21 or 22 app, installs `@ui-theme/core` and `@ui-theme/angular`, and the UI SDK base installs all eight controls as standalone components. `init` adds `provideUITheme()` from `@ui-theme/angular` to the providers in `src/app/app.config.ts`, and prints the server step for an app with server rendering. Angular controls are TypeScript only, so the CLI refuses `--language js` for Angular. The CLI refuses the UI SDK base for Angular 20 and earlier before it writes a file.
