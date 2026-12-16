# @ui-theme/core

The framework-free part of UI-Theme. It holds the theme state, storage, the
no-flash script, and the view transitions. The framework packages use it:

- [`@ui-theme/react`](https://www.npmjs.com/package/@ui-theme/react) for React,
  Next.js, and TanStack Start
- [`@ui-theme/vue`](https://www.npmjs.com/package/@ui-theme/vue) for Vue and
  Nuxt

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

`@ui-theme/core/internal` is for the UI-Theme framework packages. It is not a
public API and can change in any release.

## Documentation

See [ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
