import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { injectUITheme, provideUITheme } from '@ui-theme/angular';
import { ColorThemeDisclosure } from '../../../src/templates/angular/ui-sdk/color-theme-disclosure';
import { ColorThemeSelector } from '../../../src/templates/angular/ui-sdk/color-theme-selector';
import { IconThemeToggle } from '../../../src/templates/angular/ui-sdk/icon-theme-toggle';
import { MoonThemeToggle } from '../../../src/templates/angular/ui-sdk/moon-theme-toggle';
import { TactileThemeToggle } from '../../../src/templates/angular/ui-sdk/tactile-theme-toggle';
import { ThemeDisclosure } from '../../../src/templates/angular/ui-sdk/theme-disclosure';
import { ThemeSelector } from '../../../src/templates/angular/ui-sdk/theme-selector';
import { ThemeSwitcher } from '../../../src/templates/angular/ui-sdk/theme-switcher';
import { ThemeToggle } from '../../../src/templates/angular/ui-sdk/theme-toggle';

@Component({
  selector: 'app-root',
  imports: [
    ColorThemeDisclosure,
    ColorThemeSelector,
    IconThemeToggle,
    MoonThemeToggle,
    TactileThemeToggle,
    ThemeDisclosure,
    ThemeSelector,
    ThemeSwitcher,
    ThemeToggle,
  ],
  template: `
    <theme-toggle />
    <theme-selector />
    <color-theme-selector />
    <icon-theme-toggle />
    <theme-switcher />
    <tactile-theme-toggle />
    <moon-theme-toggle />
    <moon-theme-toggle variant="icon" label="Icon moon" />
    <moon-theme-toggle variant="icon" label="Letter moon">A</moon-theme-toggle>
    <theme-disclosure label="Inline theme" direction="up" />
    <color-theme-disclosure label="Inline color theme" />
    <output id="state">{{ theme.theme() }}/{{ theme.colorTheme() }}</output>
  `,
})
class App {
  protected readonly theme = injectUITheme();
}

bootstrapApplication(App, {
  providers: [
    provideUITheme({
      defaultTheme: 'light',
      colorThemes: ['default', 'ocean'],
      duration: 0,
    }),
  ],
}).catch(console.error);
