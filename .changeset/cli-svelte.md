---
'@ui-theme/cli': minor
---

Add Svelte and SvelteKit apps. The CLI detects a Vite Svelte app and a SvelteKit 2 app, installs `@ui-theme/core` and `@ui-theme/svelte`, and the UI SDK base installs all eight controls for Svelte 5.33 and later. In a SvelteKit app, `init` creates the server hook, the layout `load` function and the provider layout, and uses the `$lib` alias for the controls and the `cn` utility.
