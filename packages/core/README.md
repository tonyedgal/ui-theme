# @ui-theme/core

The framework-free part of UI-Theme. It holds the theme state, storage, the
no-flash script, and the view transitions. The framework packages use it:

- [`@ui-theme/react`](https://www.npmjs.com/package/@ui-theme/react) for React,
  Next.js, and TanStack Start
- [`@ui-theme/vue`](https://www.npmjs.com/package/@ui-theme/vue) for Vue and
  Nuxt
- [`@ui-theme/svelte`](https://www.npmjs.com/package/@ui-theme/svelte) for
  Svelte and SvelteKit
- [`@ui-theme/solid`](https://www.npmjs.com/package/@ui-theme/solid) for Solid
- [`@ui-theme/angular`](https://www.npmjs.com/package/@ui-theme/angular) for
  Angular and Angular SSR

## Install

Install it with the package for your framework:

```sh
npm install @ui-theme/core @ui-theme/react
```

## Entry points

| Import                  | Contents                                                     |
| ----------------------- | ------------------------------------------------------------ |
| `@ui-theme/core`        | `createThemeController`, transitions, storage, and constants |
| `@ui-theme/core/server` | `getThemeScript` and `resolveThemeForServer` for servers     |
| `@ui-theme/core/vite`   | The `themeScript()` Vite plugin for the no-flash script      |

`@ui-theme/core/internal` is private to the `@ui-theme` framework packages. Do
not import it in an app. It is append-only within a major version: new exports
can come in any release, but exports are never removed or changed incompatibly.
Breaking changes wait for a major release, because the framework packages accept
any newer core of the same major.

## Documentation

See [ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
