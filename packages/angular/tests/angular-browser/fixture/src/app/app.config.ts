import { REQUEST, inject, type ApplicationConfig } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideUITheme } from '@ui-theme/angular';
import { cookieStorage, readUITheme } from '@ui-theme/angular/ssr';
import { routes } from './app.routes';
import { COLOR_THEMES } from './themes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideClientHydration(withEventReplay()),
    provideUITheme(() => ({
      ...readUITheme(inject(REQUEST, { optional: true }), {
        colorThemes: COLOR_THEMES,
      }),
      storage: cookieStorage,
    })),
  ],
};
