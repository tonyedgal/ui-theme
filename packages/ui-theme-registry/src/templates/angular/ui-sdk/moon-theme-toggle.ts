import {
  Component,
  computed,
  input,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { Toggle } from '@ui-sdk/angular/toggle';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { cn } from '@/lib/utils';

@Component({
  selector: 'moon-theme-toggle',
  imports: [Toggle],
  template: `
    <button
      uiToggle
      type="button"
      [pressed]="dark()"
      [attr.aria-label]="label()"
      [disabled]="disabled() || !theme.mounted()"
      [class]="rootClass()"
      (click)="change($event)"
    >
      <span aria-hidden="true" [class]="dotClass()">
        <span #shadow [class]="shadowClass()"></span>
      </span>
    </button>
  `,
})
export class MoonThemeToggle {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly label = input('Dark theme');
  readonly disabled = input(false);
  readonly classes = input<Partial<Record<'root' | 'dot' | 'shadow', string>>>(
    {}
  );

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.duration(),
    slideDirection: this.slideDirection(),
  }));

  protected readonly shadow =
    viewChild.required<ElementRef<HTMLElement>>('shadow');

  protected readonly dark = computed(
    () => this.theme.resolvedTheme() === 'dark'
  );

  protected readonly rootClass = computed(() =>
    cn(
      'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-current bg-background text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.classes().root
    )
  );

  protected readonly dotClass = computed(() =>
    cn(
      'relative size-2 overflow-hidden rounded-full bg-current forced-colors:bg-[ButtonText]',
      this.classes().dot
    )
  );

  protected readonly shadowClass = computed(() =>
    cn(
      'invisible absolute inset-0 rounded-full bg-background',
      this.classes().shadow
    )
  );

  protected change(event: MouseEvent) {
    void this.theme
      .switchTheme(this.dark() ? 'light' : 'dark', event)
      .then(() => this.wax());
  }

  private wax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this.shadow().nativeElement.animate(
      {
        visibility: ['visible', 'visible'],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      {
        duration: this.duration() ?? 600,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
      }
    );
  }
}
