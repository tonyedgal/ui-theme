<script lang="ts">
  import type { ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { useUITheme } from '@ui-theme/svelte';
  import { cn } from '@/lib/utils';
  import { Toggle } from '@ui-sdk/svelte/toggle';

  const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

  type Props = ThemeControlTransitionProps & {
    label?: string;
    disabled?: boolean;
    class?: string;
    classes?: Partial<Record<'root' | 'area' | 'dot' | 'shadow', string>>;
  };

  let {
    animationType,
    duration = 1000,
    slideDirection,
    label = 'Dark theme',
    disabled = false,
    class: className,
    classes,
  }: Props = $props();

  const theme = useUITheme(() => ({ animationType, duration, easing, slideDirection }));

  const dark = $derived(theme.resolvedTheme === 'dark');

  let dot = $state<HTMLSpanElement>();
  let area = $state<HTMLSpanElement>();
  let phase = $state<HTMLSpanElement>();
  let shadow = $state<HTMLSpanElement>();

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
      delay: duration,
      duration: duration * 0.4,
      easing,
      fill: 'backwards',
    };

    shadow?.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, previous.area],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration, easing: 'ease-in-out' }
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
        backgroundColor: [
          previous.area,
          getComputedStyle(dot).backgroundColor,
        ],
        transform: [
          'scale(1)',
          `scale(${dot.offsetWidth / area.offsetWidth})`,
        ],
      },
      closing
    );
  }

  // the theme owns the pressed state, so the toggle keeps no local change.
  function change(next: boolean, details: { cancel: () => void; event?: Event }) {
    details.cancel();

    const event = details.event;
    const previous = readColors();

    void theme
      .switchTheme(next ? 'dark' : 'light', {
        element: event?.currentTarget instanceof Element ? event.currentTarget : null,
        animationOff: !(event instanceof MouseEvent) || event.detail === 0,
      })
      .then(() => animatePhase(previous));
  }
</script>

<Toggle
  pressed={dark}
  aria-label={label}
  disabled={disabled || !theme.mounted}
  class={cn(
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    classes?.root,
    className
  )}
  onPressedChange={change}
>
  <span
    bind:this={dot}
    aria-hidden="true"
    class={cn(
      'size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
      classes?.dot
    )}
  ></span>
  <span
    bind:this={area}
    aria-hidden="true"
    class={cn(
      'invisible absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-background forced-colors:hidden',
      classes?.area
    )}
  >
    <span
      bind:this={phase}
      class={cn(
        'relative size-2 rounded-full bg-current',
        classes?.dot
      )}
    >
      <span
        bind:this={shadow}
        class={cn(
          'invisible absolute -inset-px rounded-full bg-background',
          classes?.shadow
        )}
      ></span>
    </span>
  </span>
</Toggle>
