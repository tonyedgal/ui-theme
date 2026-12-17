import { Component, signal } from '@angular/core';
import { ThemeAnimationType, injectUITheme } from '@ui-theme/angular';
import { ThemeSelect, title } from './theme-select';

const logo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#34a85a" d="M50 0 100 50 50 100 0 50z"/></svg>')}`;

@Component({
  selector: 'theme-harness',
  imports: [ThemeSelect],
  template: `
    <main [attr.data-ready]="theme.mounted()">
      <h1>Theme harness</h1>
      <button
        type="button"
        [disabled]="!theme.mounted()"
        (click)="theme.toggleTheme($event)"
      >
        Preview transition
      </button>
      <theme-select
        label="Theme"
        [value]="theme.theme()"
        [options]="theme.themes()"
        [disabled]="!theme.mounted()"
        (selected)="switchTheme($event.value, $event.element)"
      />
      <theme-select
        label="Color theme"
        [value]="theme.colorTheme()"
        [options]="theme.colorThemes()"
        [disabled]="!theme.mounted()"
        (selected)="
          theme.switchColorTheme($event.value, { element: $event.element })
        "
      />
      <select
        aria-label="Transition style"
        [value]="effect()"
        (change)="setEffect($event)"
      >
        @for (value of effects; track value) {
          <option [value]="value">{{ value }}</option>
        }
      </select>
      <div>
        @for (palette of theme.colorThemes(); track palette) {
          <button
            type="button"
            [attr.aria-pressed]="theme.isColorThemeActive(palette)"
            [disabled]="!theme.mounted()"
            (click)="theme.createColorThemeToggle(palette)($event)"
          >
            {{ title(palette) }}
          </button>
        }
      </div>
    </main>
  `,
})
export class ThemeHarness {
  readonly effect = signal<ThemeAnimationType>(ThemeAnimationType.CIRCLE);
  readonly effects = Object.values(ThemeAnimationType);
  readonly title = title;

  readonly theme = injectUITheme(() => ({
    animationType: this.effect(),
    duration: 600,
    logo,
  }));

  switchTheme(value: string, element: HTMLElement) {
    const selected = this.theme.themes().find((option) => option === value);

    if (selected) void this.theme.switchTheme(selected, { element });
  }

  setEffect(event: Event) {
    const value =
      event.target instanceof HTMLSelectElement ? event.target.value : '';

    const selected = this.effects.find((option) => option === value);

    if (selected) this.effect.set(selected);
  }
}
