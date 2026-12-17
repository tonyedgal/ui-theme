import type { Routes } from '@angular/router';
import { provideUITheme } from '@ui-theme/angular';
import { Subset } from './subset';
import { ThemeHarness } from './theme-harness';

const singleton = () =>
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('singleton');

export const routes: Routes = [
  { path: '', component: ThemeHarness },
  { path: 'csr', component: ThemeHarness },
  {
    path: 'subset',
    component: Subset,
    // a route provider gives this page its own theme state
    providers: [
      provideUITheme(() => ({
        themes: singleton() ? ['light'] : ['light', 'system'],
        defaultTheme: 'light',
        storage: false,
      })),
    ],
  },
];
