<script lang="ts">
  import type { ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { useUITheme } from '@ui-theme/svelte';
  import { cn } from '@/lib/utils';
  import { Toggle } from '@ui-sdk/svelte/toggle';

  type Props = ThemeControlTransitionProps & {
    label?: string;
    disabled?: boolean;
    class?: string;
    classes?: Partial<Record<'root' | 'dot' | 'shadow', string>>;
  };

  let {
    animationType,
    duration,
    slideDirection,
    label = 'Dark theme',
    disabled = false,
    class: className,
    classes,
  }: Props = $props();

  const theme = useUITheme(() => ({ animationType, duration, slideDirection }));

  const dark = $derived(theme.resolvedTheme === 'dark');

  let shadow = $state<HTMLSpanElement>();

  function wax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    shadow?.animate(
      {
        visibility: ['visible', 'visible'],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration: duration ?? 600, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }
    );
  }

  // the theme owns the pressed state, so the toggle keeps no local change.
  function change(next: boolean, details: { cancel: () => void; event?: Event }) {
    details.cancel();

    const event = details.event;

    void theme
      .switchTheme(next ? 'dark' : 'light', {
        element: event?.currentTarget instanceof Element ? event.currentTarget : null,
        animationOff: !(event instanceof MouseEvent) || event.detail === 0,
      })
      .then(wax);
  }
</script>

<Toggle
  pressed={dark}
  aria-label={label}
  disabled={disabled || !theme.mounted}
  class={cn(
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-current bg-background text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    classes?.root,
    className
  )}
  onPressedChange={change}
>
  <span
    aria-hidden="true"
    class={cn(
      'relative size-2 overflow-hidden rounded-full bg-current forced-colors:bg-[ButtonText]',
      classes?.dot
    )}
  >
    <span
      bind:this={shadow}
      class={cn(
        'invisible absolute inset-0 rounded-full bg-background',
        classes?.shadow
      )}
    ></span>
  </span>
</Toggle>
