import {
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  LucideChevronDown,
  LucideMonitor,
  LucideMoon,
  LucideSun,
} from '@lucide/angular';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/angular/collapsible';
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/angular/radio';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { cn } from '@/lib/utils';

let next = 0;

@Component({
  selector: 'theme-disclosure',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    Radio,
    RadioGroup,
    RadioIndicator,
    LucideChevronDown,
    LucideMonitor,
    LucideMoon,
    LucideSun,
    NgTemplateOutlet,
  ],
  host: {
    '[attr.data-direction]': 'direction()',
    '[class]': 'rootClass()',
  },
  template: `
    <span [id]="id" [class]="labelClass()">{{ label() }}</span>
    <div
      uiCollapsible
      [open]="open()"
      [defaultOpen]="defaultOpen()"
      [disabled]="disabled() || !theme.mounted()"
      [attr.data-direction]="direction()"
      class="flex flex-col data-[direction=up]:flex-col-reverse min-w-0 [--disclosure-padding:var(--spacing,0.25rem)] rounded-[calc(var(--radius)+var(--disclosure-padding))] bg-muted p-[var(--disclosure-padding)] ring-1 ring-inset ring-border"
      (openChange)="openChange.emit($event)"
    >
      <button
        uiCollapsibleTrigger
        type="button"
        [id]="id + '-trigger'"
        [disabled]="disabled() || !theme.mounted()"
        [class]="triggerClass()"
      >
        <span class="flex min-w-0 items-center gap-2">
          <span class="sr-only">{{ label() }}: </span>
          @if (icons()) {
            <ng-container
              [ngTemplateOutlet]="icon"
              [ngTemplateOutletContext]="{ $implicit: theme.theme() }"
            />
          }
          <span class="truncate">{{ selected()?.label ?? theme.theme() }}</span>
        </span>
        <svg
          lucideChevronDown
          aria-hidden="true"
          [class]="chevronClass()"
        ></svg>
      </button>
      <div
        uiCollapsiblePanel
        keepMounted
        role="region"
        tabindex="0"
        [attr.data-direction]="direction()"
        [attr.aria-labelledby]="id + '-trigger'"
        [style.--disclosure-max-height.px]="maxHeight()"
        [class]="contentClass()"
      >
        <div
          uiRadioGroup
          [attr.aria-labelledby]="id"
          [value]="theme.theme()"
          [disabled]="disabled() || !theme.mounted()"
          (valueChange)="select($event)"
        >
          @for (option of options(); track option.value) {
            <label [class]="itemClass()">
              <button
                uiRadio
                type="button"
                [value]="option.value"
                class="flex size-3.5 shrink-0 items-center justify-center rounded-full border border-muted-foreground bg-background outline-none data-[checked]:border-primary data-[checked]:bg-primary"
              >
                <span
                  uiRadioIndicator
                  class="size-1.5 rounded-full bg-primary-foreground"
                ></span>
              </button>
              @if (icons()) {
                <ng-container
                  [ngTemplateOutlet]="icon"
                  [ngTemplateOutletContext]="{ $implicit: option.value }"
                />
              }
              {{ option.label }}
            </label>
          }
        </div>
      </div>
    </div>
    <ng-template #icon let-value>
      @switch (value) {
        @case ('system') {
          <svg lucideMonitor aria-hidden="true" class="size-4 shrink-0"></svg>
        }
        @case ('dark') {
          <svg lucideMoon aria-hidden="true" class="size-4 shrink-0"></svg>
        }
        @default {
          <svg lucideSun aria-hidden="true" class="size-4 shrink-0"></svg>
        }
      }
    </ng-template>
  `,
})
export class ThemeDisclosure {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly label = input('Theme');
  readonly disabled = input(false);
  readonly open = input<boolean>();
  readonly defaultOpen = input(false);
  readonly openChange = output<boolean>();
  readonly maxHeight = input(240);
  readonly direction = input<'up' | 'down'>('down');
  readonly display = input<'text' | 'icon-text'>('text');
  readonly classes = input<
    Partial<Record<'root' | 'trigger' | 'content' | 'item' | 'label', string>>
  >({});

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.duration(),
    slideDirection: this.slideDirection(),
  }));

  protected readonly id = `theme-disclosure-${next++}`;
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly icons = computed(() => this.display() === 'icon-text');

  protected readonly options = computed(() =>
    this.theme.themes().map((value) => ({
      value,
      label: value
        .replaceAll('-', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    }))
  );

  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.theme.theme())
  );

  protected readonly rootClass = computed(() =>
    cn(
      'flex min-w-0 flex-col gap-2 data-[direction=up]:flex-col-reverse',
      this.classes().root
    )
  );

  protected readonly labelClass = computed(() =>
    cn('text-sm font-medium text-foreground', this.classes().label)
  );

  protected readonly triggerClass = computed(() =>
    cn(
      'group flex min-h-10 w-full items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-card px-3 py-2 text-left text-sm font-medium text-card-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
      this.classes().trigger
    )
  );

  protected readonly chevronClass = computed(() =>
    cn(
      'size-4 shrink-0',
      this.direction() === 'up'
        ? 'rotate-180 group-data-[open]:rotate-0'
        : 'group-data-[open]:rotate-180'
    )
  );

  protected readonly contentClass = computed(() =>
    cn(
      'max-h-[min(var(--disclosure-max-height),60svh)] overflow-auto overscroll-contain rounded-b-[var(--radius)] data-[direction=up]:rounded-t-[var(--radius)] data-[direction=up]:rounded-b-none p-1 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent]',
      this.classes().content
    )
  );

  protected readonly itemClass = computed(() =>
    cn(
      'flex cursor-pointer items-center gap-3 rounded-[max(0px,calc(var(--radius)-2px))] px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring has-[[data-checked]]:bg-accent has-[[data-checked]]:text-accent-foreground has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-50',
      this.classes().item
    )
  );

  protected select(value: string | null) {
    const nextValue = this.theme.themes().find((option) => option === value);

    if (nextValue)
      void this.theme.switchTheme(nextValue, {
        element:
          this.host
            .querySelectorAll('[data-slot="radio"]')
            .item(
              this.options().findIndex((option) => option.value === nextValue)
            )
            ?.closest('label') ?? null,
      });
  }
}
