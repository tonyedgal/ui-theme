import { Component } from '@angular/core';
import { injectUITheme } from '@ui-theme/angular';
import { ThemeSelect } from './theme-select';

@Component({
  selector: 'theme-subset',
  imports: [ThemeSelect],
  template: `
    <theme-select
      label="Theme"
      [value]="theme.theme()"
      [options]="theme.themes()"
      [disabled]="!theme.mounted()"
      (selected)="switchTheme($event.value, $event.element)"
    />
    <output [attr.data-theme]="theme.theme()">{{ theme.theme() }}</output>
    <button type="button" (click)="theme.toggleTheme(true)">Toggle</button>
  `,
})
export class Subset {
  readonly theme = injectUITheme();

  switchTheme(value: string, element: HTMLElement) {
    const selected = this.theme.themes().find((option) => option === value);

    if (selected) void this.theme.switchTheme(selected, { element });
  }
}
