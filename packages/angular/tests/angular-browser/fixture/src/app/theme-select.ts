import { Component, computed, input, output, signal } from '@angular/core';

export const title = (value: string) =>
  value[0]!.toUpperCase() + value.slice(1);

@Component({
  selector: 'theme-select',
  host: { '(document:keydown.escape)': 'open.set(false)' },
  template: `
    <div class="select">
      <button
        #trigger
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        [attr.aria-label]="label()"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="id()"
        [disabled]="disabled()"
        (click)="open.set(!open())"
      >
        {{ title(value()) }}
      </button>
      @if (open()) {
        <ul [id]="id()" role="listbox">
          @for (option of options(); track option) {
            <li
              role="option"
              [attr.aria-selected]="option === value()"
              (click)="choose(option, trigger)"
            >
              {{ title(option) }}
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class ThemeSelect {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly options = input.required<readonly string[]>();
  readonly disabled = input(false);
  readonly selected = output<{ value: string; element: HTMLElement }>();
  readonly open = signal(false);
  readonly id = computed(
    () => `select-${this.label().toLowerCase().replaceAll(' ', '-')}`
  );
  readonly title = title;

  choose(value: string, element: HTMLElement) {
    this.open.set(false);
    this.selected.emit({ value, element });
  }
}
