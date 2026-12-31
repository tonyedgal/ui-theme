import { Toggle } from '@ui-sdk/solid/toggle';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { cn } from '@/lib/utils';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

export type MoonThemeToggleProps = ThemeControlTransitionProps & {
  label?: string;
  disabled?: boolean;
  class?: string;
  classes?: Partial<Record<'root' | 'area' | 'dot' | 'shadow', string>>;
};

export function MoonThemeToggle(props: MoonThemeToggleProps) {
  let dot: HTMLSpanElement | undefined;
  let area: HTMLSpanElement | undefined;
  let phase: HTMLSpanElement | undefined;
  let shadow: HTMLSpanElement | undefined;

  const duration = () => props.duration ?? 1000;

  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: duration(),
    easing,
    slideDirection: props.slideDirection,
  }));

  const dark = () => theme.resolvedTheme === 'dark';

  function readColors() {
    if (!dot || !area) return;

    for (const animation of area.getAnimations({ subtree: true }))
      animation.cancel();

    return {
      area: getComputedStyle(area).backgroundColor,
      dot: getComputedStyle(dot).backgroundColor,
    };
  }

  function animatePhase(previous: ReturnType<typeof readColors>) {
    if (
      !previous ||
      !dot ||
      !area ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;

    const closing: KeyframeAnimationOptions = {
      delay: duration(),
      duration: duration() * 0.4,
      easing,
      fill: 'backwards',
    };

    shadow?.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, previous.area],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration: duration(), easing: 'ease-in-out' }
    );
    phase?.animate(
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

  return (
    <Toggle
      pressed={dark()}
      aria-label={props.label ?? 'Dark theme'}
      disabled={props.disabled || !theme.mounted}
      class={cn(
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        props.classes?.root,
        props.class
      )}
      onClick={(event) => {
        const previous = readColors();

        void theme
          .switchTheme(dark() ? 'light' : 'dark', event)
          .then(() => animatePhase(previous));
      }}
    >
      <span
        ref={(element) => {
          dot = element;
        }}
        aria-hidden="true"
        class={cn(
          'size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
          props.classes?.dot
        )}
      />
      <span
        ref={(element) => {
          area = element;
        }}
        aria-hidden="true"
        class={cn(
          'invisible absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-background forced-colors:hidden',
          props.classes?.area
        )}
      >
        <span
          ref={(element) => {
            phase = element;
          }}
          class={cn(
            'relative size-2 rounded-full bg-current',
            props.classes?.dot
          )}
        >
          <span
            ref={(element) => {
              shadow = element;
            }}
            class={cn(
              'invisible absolute -inset-px rounded-full bg-background',
              props.classes?.shadow
            )}
          />
        </span>
      </span>
    </Toggle>
  );
}
