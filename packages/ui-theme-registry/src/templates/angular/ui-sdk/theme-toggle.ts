import { Component, computed, input } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { Toggle } from '@ui-sdk/angular/toggle';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { cn } from '@/lib/utils';

@Component({
  selector: 'theme-toggle',
  imports: [Toggle, LucideMoon, LucideSun],
  host: { '[class]': 'rootClass()' },
  template: `
    <button
      uiToggle
      type="button"
      [pressed]="theme.resolvedTheme() === 'dark'"
      [attr.data-border-style]="borderStyle()"
      [class]="triggerClass()"
      [attr.aria-label]="ariaLabel()"
      [disabled]="disabled() || !theme.mounted()"
      (click)="theme.switchTheme(target(), $event)"
    >
      <ng-content>
        @if (display() !== 'text') {
          @if (theme.resolvedTheme() === 'dark') {
            <svg lucideMoon aria-hidden="true" class="size-4 shrink-0"></svg>
          } @else {
            <svg lucideSun aria-hidden="true" class="size-4 shrink-0"></svg>
          }
        }
        <span>{{ text() }}</span>
      </ng-content>
    </button>
  `,
})
export class ThemeToggle {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly display = input<'text' | 'icon-text'>('text');
  readonly disabled = input(false);
  readonly borderStyle = input<'solid' | 'shadow'>('solid');
  readonly classes = input<Partial<Record<'root' | 'trigger', string>>>({});
  readonly label = input<string>();
  readonly lightLabel = input('Switch to light theme');
  readonly darkLabel = input('Switch to dark theme');

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.duration(),
    slideDirection: this.slideDirection(),
  }));

  protected readonly target = computed(() =>
    this.theme.resolvedTheme() === 'dark' ? 'light' : 'dark'
  );

  protected readonly text = computed(() =>
    this.target() === 'light' ? this.lightLabel() : this.darkLabel()
  );

  protected readonly ariaLabel = computed(
    () =>
      this.label() ?? (this.display() === 'text' ? 'Toggle theme' : this.text())
  );

  protected readonly rootClass = computed(() =>
    cn('inline-flex', this.classes().root)
  );

  protected readonly triggerClass = computed(() =>
    cn(
      'inline-flex h-10 gap-2 items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:hover:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:focus-visible:shadow-[0_0_12px_color-mix(in_oklch,var(--shadow-border-focus)_18%,transparent),0_1px_3px_rgb(0_0_0_/_0.1),inset_0_0_0_2px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
      this.classes().trigger
    )
  );
}
