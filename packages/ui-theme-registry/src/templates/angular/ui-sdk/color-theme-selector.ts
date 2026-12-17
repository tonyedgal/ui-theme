import { Component, ElementRef, computed, inject, input } from '@angular/core';
import { LucideCheck, LucideChevronDown } from '@lucide/angular';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/angular/select';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { cn } from '@/lib/utils';

@Component({
  selector: 'color-theme-selector',
  imports: [
    Select,
    SelectContent,
    SelectItem,
    SelectItemIndicator,
    SelectItemText,
    SelectLabel,
    SelectTrigger,
    SelectValue,
    LucideCheck,
    LucideChevronDown,
  ],
  host: { '[class]': 'rootClass()' },
  template: `
    <ng-container
      uiSelect
      [items]="options()"
      [value]="theme.colorTheme()"
      [disabled]="disabled() || !theme.mounted()"
      (valueChange)="select($event)"
    >
      <div uiSelectLabel [class]="labelClass()">{{ label() }}</div>
      <button
        uiSelectTrigger
        type="button"
        [attr.data-border-style]="borderStyle()"
        [class]="triggerClass()"
      >
        <span uiSelectValue class="min-w-0 flex-1 truncate text-left"></span>
        <svg
          lucideChevronDown
          aria-hidden="true"
          class="size-4 shrink-0 text-muted-foreground"
        ></svg>
      </button>
      <div
        *uiSelectContent="{
          alignItemWithTrigger: false,
          side: 'bottom',
          sideOffset: 6,
          align: 'start',
        }"
        [attr.data-border-style]="borderStyle()"
        [class]="contentClass()"
      >
        @for (option of options(); track option.value) {
          <div uiSelectItem [value]="option.value" [class]="itemClass()">
            <span uiSelectItemText>{{ option.label }}</span>
            <span
              *uiSelectItemIndicator
              class="absolute right-3 flex size-4 items-center justify-center"
            >
              <svg lucideCheck aria-hidden="true" class="size-4"></svg>
            </span>
          </div>
        }
      </div>
    </ng-container>
  `,
})
export class ColorThemeSelector {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly borderStyle = input<'solid' | 'shadow'>('solid');
  readonly classes = input<
    Partial<Record<'root' | 'trigger' | 'content' | 'item' | 'label', string>>
  >({});
  readonly disabled = input(false);
  readonly label = input('Color theme');
  readonly custom = input<
    readonly { value: string; label: string }[] | undefined
  >(undefined, { alias: 'options' });

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.duration(),
    slideDirection: this.slideDirection(),
  }));

  protected readonly options = computed(
    () =>
      (this.custom() && [...this.custom()!]) ??
      this.theme.colorThemes().map((value) => ({
        value,
        label: value[0]!.toUpperCase() + value.slice(1),
      }))
  );

  protected readonly rootClass = computed(() =>
    cn('inline-flex flex-col gap-1', this.classes().root)
  );

  protected readonly labelClass = computed(() =>
    cn('text-sm font-medium text-foreground', this.classes().label)
  );

  protected readonly triggerClass = computed(() =>
    cn(
      'flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-[color,box-shadow,border-color] hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
      'data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight] data-[border-style=shadow]:hover:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:focus-visible:shadow-[0_0_12px_color-mix(in_oklch,var(--shadow-border-focus)_18%,transparent),0_1px_3px_rgb(0_0_0_/_0.1),inset_0_0_0_2px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)]',
      this.classes().trigger
    )
  );

  protected readonly contentClass = computed(() =>
    cn(
      'min-w-[var(--anchor-width)] max-h-[min(20rem,var(--available-height,20rem))] overflow-y-auto overscroll-contain rounded-[var(--radius)] border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none [scrollbar-width:thin]',
      'data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
      this.classes().content
    )
  );

  protected readonly itemClass = computed(() =>
    cn(
      'relative flex min-h-9 w-full cursor-default select-none items-center gap-2 rounded-[max(0px,calc(var(--radius)-4px))] py-2 pl-3 pr-9 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[selected]:bg-accent/60 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.classes().item
    )
  );

  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected select(value: string | null) {
    const selected = this.theme
      .colorThemes()
      .find((option) => option === value);

    const element = this.host.querySelector('[data-slot="select-trigger"]');

    if (selected)
      void this.theme.switchColorTheme(selected, {
        element: element instanceof HTMLElement ? element : null,
      });
  }
}
