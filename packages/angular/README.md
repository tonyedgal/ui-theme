# @ui-theme/angular

Animated light and dark mode and color themes for Angular 21 and 22, with
server rendering. Seven transitions use the View Transitions API. Reduced
motion is respected.

## Install

```sh
npm install @ui-theme/core @ui-theme/angular
```

## Use

Add `provideUITheme()` to the application providers:

```ts
import type { ApplicationConfig } from '@angular/core';
import { provideUITheme } from '@ui-theme/angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideUITheme({
      defaultTheme: 'system',
      colorThemes: ['default', 'caffeine'],
    }),
  ],
};
```

Then switch themes from a component:

```ts
import { Component } from '@angular/core';
import { injectUITheme } from '@ui-theme/angular';

@Component({
  selector: 'app-dark-mode-button',
  template: `
    <button type="button" (click)="theme.switchTheme('dark', $event)">
      Use dark mode
    </button>
  `,
})
export class DarkModeButton {
  protected readonly theme = injectUITheme();
}
```

`theme`, `resolvedTheme`, `colorTheme`, and `mounted` are signals.

## Entry points

| Import                  | Contents                                                  |
| ----------------------- | --------------------------------------------------------- |
| `@ui-theme/angular`     | `provideUITheme`, `injectUITheme`, and `getThemeScript`   |
| `@ui-theme/angular/ssr` | `withUITheme`, `readUITheme`, and `cookieStorage` for SSR |

## Documentation

See the [Angular guide](https://www.ui-theme.dev/docs/guides/angular) and
[ui-theme.dev/docs](https://www.ui-theme.dev/docs).

## License

MIT
