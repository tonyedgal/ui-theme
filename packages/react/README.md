# @ui-theme/react

Animated light and dark mode and color themes for React, Next.js, and TanStack
Start. Seven transitions use the View Transitions API. Reduced motion is
respected.

## Install

```sh
npm install @ui-theme/core @ui-theme/react
```

## Use

Wrap your app in the provider:

```tsx
import { UIThemeProvider } from '@ui-theme/react';

export function App() {
  return (
    <UIThemeProvider animationType="slide">
      <YourApp />
    </UIThemeProvider>
  );
}
```

Then switch themes from a component:

```tsx
import { useUITheme } from '@ui-theme/react';

function ThemeToggle() {
  const { resolvedTheme, switchTheme } = useUITheme();

  return (
    <button
      onClick={() => switchTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      Toggle theme
    </button>
  );
}
```

## Entry points

| Import                        | Contents                                         |
| ----------------------------- | ------------------------------------------------ |
| `@ui-theme/react`             | `UIThemeProvider`, `useUITheme`, and the hooks   |
| `@ui-theme/react/next`        | `NextUIThemeProvider` for the Next.js App Router |
| `@ui-theme/react/next/server` | `getThemeScript` for server components           |
| `@ui-theme/react/tanstack`    | Server helpers for TanStack Start                |

## Documentation

See the [Next.js](https://www.ui-theme.dev/docs/guides/nextjs) and
[TanStack Start](https://www.ui-theme.dev/docs/guides/tanstack-start) guides, and
[ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
