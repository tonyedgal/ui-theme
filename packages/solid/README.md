# @ui-theme/solid

Animated light and dark mode and color themes for Solid 2. Seven transitions
use the View Transitions API. Reduced motion is respected.

## Install

```sh
npm install @ui-theme/core @ui-theme/solid
```

The package supports Solid 2. It does not support Solid 1.

## Use

Wrap the app in `UIThemeProvider`:

```tsx
import { render } from '@solidjs/web';
import { UIThemeProvider } from '@ui-theme/solid';
import App from './App';

render(
  () => (
    <UIThemeProvider
      defaultTheme="system"
      colorThemes={['default', 'caffeine']}
    >
      <App />
    </UIThemeProvider>
  ),
  document.getElementById('root')!
);
```

Then switch themes from a child component:

```tsx
import { useUITheme } from '@ui-theme/solid';

export function DarkModeButton() {
  const theme = useUITheme();

  return (
    <button onClick={(event) => theme.switchTheme('dark', event)}>
      Use dark mode
    </button>
  );
}
```

Do not destructure the values of `useUITheme()`: a destructured value does not
update.

## Entry points

| Import            | Contents                                              |
| ----------------- | ----------------------------------------------------- |
| `@ui-theme/solid` | `UIThemeProvider`, `useUITheme`, and `getThemeScript` |

## Documentation

See the [Solid guide](https://www.ui-theme.dev/docs/guides/solid) and
[ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
