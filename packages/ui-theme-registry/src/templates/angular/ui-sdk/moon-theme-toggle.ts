import {
  Component,
  computed,
  input,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { Toggle } from '@ui-sdk/angular/toggle';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { cn } from '@/lib/utils';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

@Component({
  selector: 'moon-theme-toggle',
  imports: [Toggle, LucideMoon, LucideSun],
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
      <span aria-hidden="true" [class]="areaClass()">
        <span [class]="contentClass()">
          @if (variant() === 'icon') {
            <ng-content>
              @if (dark()) {
                <svg lucideMoon></svg>
              } @else {
                <svg lucideSun></svg>
              }
            </ng-content>
          }
          <span #shadow [class]="shadowClass()"></span>
        </span>
      </span>
    </button>
  `,
})
export class MoonThemeToggle {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly label = input('Dark theme');
  readonly variant = input<'dot' | 'icon'>('dot');
  readonly disabled = input(false);
  readonly classes = input<
    Partial<Record<'root' | 'area' | 'dot' | 'icon' | 'shadow', string>>
  >({});

  protected readonly time = computed(() => this.duration() ?? 1000);

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.time(),
    easing,
    slideDirection: this.slideDirection(),
  }));

  protected readonly shadow =
    viewChild.required<ElementRef<HTMLElement>>('shadow');

  protected readonly dark = computed(
    () => this.theme.resolvedTheme() === 'dark'
  );

  protected readonly rootClass = computed(() =>
    cn(
      'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.classes().root
    )
  );

  protected readonly areaClass = computed(() =>
    cn(
      'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-foreground text-background',
      this.classes().area
    )
  );

  protected readonly contentClass = computed(() =>
    this.variant() === 'icon'
      ? cn(
          'relative flex size-3.5 items-center justify-center text-[11px] leading-none font-semibold [&_svg]:size-3.5',
          this.classes().icon
        )
      : cn(
          'relative size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
          this.classes().dot
        )
  );

  protected readonly shadowClass = computed(() =>
    cn(
      'invisible absolute rounded-full bg-foreground',
      this.variant() === 'icon' ? '-inset-[3px]' : '-inset-px',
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
      { duration: this.time(), easing: 'ease-in-out' }
    );
  }
}
