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

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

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
      <span #dot aria-hidden="true" [class]="dotClass()"></span>
      <span #area aria-hidden="true" [class]="areaClass()">
        <span #phase [class]="phaseClass()">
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
  readonly disabled = input(false);
  readonly classes = input<
    Partial<Record<'root' | 'area' | 'dot' | 'shadow', string>>
  >({});

  protected readonly time = computed(() => this.duration() ?? 1000);

  protected readonly theme = injectUITheme(() => ({
    animationType: this.animationType(),
    duration: this.time(),
    easing,
    slideDirection: this.slideDirection(),
  }));

  protected readonly dot = viewChild.required<ElementRef<HTMLElement>>('dot');
  protected readonly area = viewChild.required<ElementRef<HTMLElement>>('area');
  protected readonly phase =
    viewChild.required<ElementRef<HTMLElement>>('phase');
  protected readonly shadow =
    viewChild.required<ElementRef<HTMLElement>>('shadow');

  protected readonly dark = computed(
    () => this.theme.resolvedTheme() === 'dark'
  );

  protected readonly rootClass = computed(() =>
    cn(
      'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.classes().root
    )
  );

  protected readonly dotClass = computed(() =>
    cn(
      'size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
      this.classes().dot
    )
  );

  protected readonly areaClass = computed(() =>
    cn(
      'invisible absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-background forced-colors:hidden',
      this.classes().area
    )
  );

  protected readonly phaseClass = computed(() =>
    cn('relative size-2 rounded-full bg-current', this.classes().dot)
  );

  protected readonly shadowClass = computed(() =>
    cn(
      'invisible absolute -inset-px rounded-full bg-background',
      this.classes().shadow
    )
  );

  protected change(event: MouseEvent) {
    const previous = this.readColors();

    void this.theme
      .switchTheme(this.dark() ? 'light' : 'dark', event)
      .then(() => this.animatePhase(previous));
  }

  private readColors() {
    const dot = this.dot().nativeElement;
    const area = this.area().nativeElement;

    for (const animation of area.getAnimations({ subtree: true }))
      animation.cancel();

    return {
      area: getComputedStyle(area).backgroundColor,
      dot: getComputedStyle(dot).backgroundColor,
    };
  }

  private animatePhase(previous: ReturnType<MoonThemeToggle['readColors']>) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dot = this.dot().nativeElement;
    const area = this.area().nativeElement;
    const duration = this.time();

    const closing: KeyframeAnimationOptions = {
      delay: duration,
      duration: duration * 0.4,
      easing,
      fill: 'backwards',
    };

    this.shadow().nativeElement.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, previous.area],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration, easing: 'ease-in-out' }
    );
    this.phase().nativeElement.animate(
      {
        backgroundColor: [previous.dot, previous.dot],
        transform: ['scale(1)', 'scale(0)'],
      },
      closing
    );
    area.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, getComputedStyle(dot).backgroundColor],
        transform: ['scale(1)', `scale(${dot.offsetWidth / area.offsetWidth})`],
      },
      closing
    );
  }
}
