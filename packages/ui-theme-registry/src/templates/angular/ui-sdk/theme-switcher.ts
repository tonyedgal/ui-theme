import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { LucideMonitor, LucideMoon, LucideSun } from '@lucide/angular';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/angular/segmented-control';
import {
  injectUITheme,
  type Theme,
  type TransitionOptions,
} from '@ui-theme/angular';
import { cn } from '@/lib/utils';

const choices: readonly Theme[] = ['system', 'light', 'dark'];

@Component({
  selector: 'theme-switcher',
  imports: [
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
    LucideMonitor,
    LucideMoon,
    LucideSun,
  ],
  host: { class: 'contents' },
  template: `
    <div
      uiSegmentedControl
      [attr.aria-label]="label()"
      [value]="theme.theme()"
      [disabled]="disabled() || !theme.mounted()"
      [attr.data-border-style]="borderStyle()"
      [class]="rootClass()"
      (valueChange)="change($event)"
    >
      <span
        uiSegmentedControlIndicator
        aria-hidden="true"
        [class]="indicatorClass()"
      ></span>
      @for (value of choices; track value) {
        <button
          uiSegmentedControlItem
          type="button"
          [value]="value"
          [disabled]="!theme.themes().includes(value)"
          [class]="itemClass()"
        >
          @switch (value) {
            @case ('system') {
              <svg
                lucideMonitor
                aria-hidden="true"
                class="size-4 shrink-0"
              ></svg>
            }
            @case ('light') {
              <svg lucideSun aria-hidden="true" class="size-4 shrink-0"></svg>
            }
            @case ('dark') {
              <svg lucideMoon aria-hidden="true" class="size-4 shrink-0"></svg>
            }
          }
          <span class="sr-only">{{ title(value) }} theme</span>
        </button>
      }
    </div>
  `,
})
export class ThemeSwitcher {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly label = input('Theme');
  readonly disabled = input(false);
  readonly borderStyle = input<'solid' | 'shadow'>('solid');
  readonly classes = input<{
    root?: string;
    item?: string;
    indicator?: string;
  }>({});

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.duration(),
    slideDirection: this.slideDirection(),
  }));

  protected readonly choices = choices;
  protected readonly keyboard = signal(false);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // capture listeners run before the control changes its value on a key
    afterNextRender(() => {
      this.host.addEventListener(
        'keydown',
        () => this.keyboard.set(true),
        true
      );
      this.host.addEventListener(
        'pointerdown',
        () => this.keyboard.set(false),
        true
      );
    });
  }

  protected readonly rootClass = computed(() =>
    cn(
      'relative isolate inline-grid h-8 shrink-0 grid-cols-3 items-stretch rounded-[var(--radius)] border border-border bg-muted p-[var(--switcher-pad)] [--switcher-pad:calc(var(--spacing,0.25rem)/2)] [--switcher-inner-radius:max(0px,calc(var(--radius)-var(--switcher-pad)-1px))] [@media(pointer:coarse)]:h-11',
      'data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
      this.classes().root
    )
  );

  protected readonly indicatorClass = computed(() =>
    cn(
      'pointer-events-none absolute bottom-[var(--switcher-pad)] left-[var(--segmented-control-indicator-left)] top-[var(--switcher-pad)] -z-10 w-[var(--segmented-control-indicator-width)] rounded-[var(--switcher-inner-radius)] bg-card border border-border motion-reduce:transition-none',
      this.keyboard()
        ? 'transition-none'
        : 'transition-[left,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
      this.classes().indicator
    )
  );

  protected readonly itemClass = computed(() =>
    cn(
      'relative flex min-w-8 cursor-pointer items-center justify-center rounded-[var(--switcher-inner-radius)] px-2 text-muted-foreground outline-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[checked]:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground [@media(pointer:coarse)]:min-w-11',
      this.keyboard()
        ? 'transition-none'
        : 'transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
      this.classes().item
    )
  );

  protected title(value: string) {
    return value[0]!.toUpperCase() + value.slice(1);
  }

  protected change(value: string | null) {
    const next = choices.find((choice) => choice === value);

    if (next)
      void this.theme.switchTheme(next, {
        animationOff: this.keyboard(),
        element:
          this.host.querySelectorAll('[data-slot="segmented-control-item"]')[
            choices.indexOf(next)
          ] ?? null,
      });
  }
}
