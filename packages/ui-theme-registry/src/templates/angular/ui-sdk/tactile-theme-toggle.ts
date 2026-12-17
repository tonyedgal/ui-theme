import { Component, computed, input } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { Switch, SwitchThumb } from '@ui-sdk/angular/switch';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { cn } from '@/lib/utils';

const icon =
  'col-start-1 row-start-1 size-[0.875em] transition-[transform,opacity,rotate,scale] duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:!transform-none motion-reduce:!rotate-0 motion-reduce:!scale-100 motion-reduce:duration-[120ms]';

@Component({
  selector: 'tactile-theme-toggle',
  imports: [Switch, SwitchThumb, LucideMoon, LucideSun],
  template: `
    <button
      uiSwitch
      type="button"
      [checked]="dark()"
      [attr.aria-label]="label()"
      [disabled]="disabled() || !theme.mounted()"
      [class]="rootClass()"
      (keydown.enter)="press($event)"
      (beforeCheckedChange)="change($event)"
    >
      <span aria-hidden="true" [class]="trackClass()">
        <span uiSwitchThumb [class]="thumbClass()">
          <span class="grid">
            <svg lucideSun [strokeWidth]="2.25" [class]="sunClass()"></svg>
            <svg lucideMoon [strokeWidth]="2.25" [class]="moonClass()"></svg>
          </span>
        </span>
      </span>
    </button>
  `,
})
export class TactileThemeToggle {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly label = input('Dark theme');
  readonly disabled = input(false);
  readonly classes = input<Partial<Record<'root' | 'track' | 'thumb', string>>>(
    {}
  );

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.duration(),
    slideDirection: this.slideDirection(),
  }));

  protected readonly dark = computed(
    () => this.theme.resolvedTheme() === 'dark'
  );

  protected readonly rootClass = computed(() =>
    cn(
      'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[0.5em] border border-border bg-muted p-[0.125em] text-[1.5em] shadow-sm outline-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 forced-colors:border-[ButtonText]',
      this.classes().root
    )
  );

  protected readonly trackClass = computed(() =>
    cn(
      'relative flex h-[1.5em] w-[3em] items-center rounded-[0.375em] shadow-inner transition-colors duration-200 ease-out motion-reduce:duration-[120ms]',
      this.dark() ? 'bg-primary' : 'bg-input',
      this.classes().track
    )
  );

  protected readonly thumbClass = computed(() =>
    cn(
      'absolute left-[0.0625em] flex size-[1.375em] items-center justify-center rounded-[0.3125em] bg-background text-muted-foreground shadow-sm transition-[transform,translate] duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform motion-reduce:duration-[120ms]',
      this.dark() ? 'translate-x-[1.5em]' : 'translate-x-0',
      this.classes().thumb
    )
  );

  protected readonly sunClass = computed(() =>
    cn(icon, this.dark() ? '-rotate-90 scale-50 opacity-0' : 'opacity-100')
  );

  protected readonly moonClass = computed(() =>
    cn(icon, this.dark() ? 'opacity-100' : 'rotate-90 scale-50 opacity-0')
  );

  // the switch toggles on Space only; Enter toggles it too, as before.
  protected press(event: Event) {
    event.preventDefault();

    if (
      event instanceof KeyboardEvent &&
      !event.repeat &&
      event.currentTarget instanceof HTMLElement
    )
      event.currentTarget.click();
  }

  // the theme owns the checked state, so the switch keeps no local change.
  protected change(details: {
    value: boolean;
    cancel: () => void;
    event?: Event;
  }) {
    details.cancel();

    const event = details.event;

    void this.theme.switchTheme(details.value ? 'dark' : 'light', {
      element:
        event?.currentTarget instanceof Element ? event.currentTarget : null,
      animationOff: !(event instanceof MouseEvent) || event.detail === 0,
    });
  }
}
