<script lang="ts">
  import type { Snippet } from 'svelte';
  import { SunIcon, MoonIcon } from '@lucide/svelte';
  import type { ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { useUITheme } from '@ui-theme/svelte';
  import { cn } from '@/lib/utils';
  import { Toggle } from '@ui-sdk/svelte/toggle';

  const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

  type Props = ThemeControlTransitionProps & {
    label?: string;
    variant?: 'dot' | 'icon';
    children?: Snippet;
    disabled?: boolean;
    class?: string;
    classes?: Partial<Record<'root' | 'area' | 'dot' | 'icon' | 'shadow', string>>;
  };

  let {
    animationType,
    duration = 1000,
    slideDirection,
    label = 'Dark theme',
    variant = 'dot',
    children,
    disabled = false,
    class: className,
    classes,
  }: Props = $props();

  const theme = useUITheme(() => ({ animationType, duration, easing, slideDirection }));

  const dark = $derived(theme.resolvedTheme === 'dark');

  let area = $state<HTMLSpanElement>();
  let shadow = $state<HTMLSpanElement>();

  function readColors() {
    if (!area || !shadow) return;

    for (const animation of area.getAnimations({ subtree: true }))
      animation.cancel();

    return {
      area: getComputedStyle(shadow).backgroundColor,
      content: getComputedStyle(area).color,
    };
  }

  function wax(previous: ReturnType<typeof readColors>) {
    if (
      !previous ||
      !area ||
      !shadow ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;

    const release: KeyframeAnimationOptions = {
      delay: duration,
      duration: duration * 0.4,
      fill: 'backwards',
    };

    area.animate(
      {
        backgroundColor: [
          previous.area,
          getComputedStyle(shadow).backgroundColor,
        ],
      },
      release
    );
    // the content changes color halfway, so it never matches the area.
    area.animate(
      { color: [previous.content, getComputedStyle(area).color] },
      { ...release, easing: 'steps(2, jump-none)' }
    );
    shadow.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, previous.area],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration, easing: 'ease-in-out' }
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
      .then(() => wax(previous));
  }
</script>

<Toggle
  pressed={dark}
  aria-label={label}
  disabled={disabled || !theme.mounted}
  class={cn(
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    classes?.root,
    className
  )}
  onPressedChange={change}
>
  <span
    bind:this={area}
    aria-hidden="true"
    class={cn(
      'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full text-foreground',
      classes?.area
    )}
  >
    <span
      class={variant === 'icon'
        ? cn(
            'relative flex size-3.5 items-center justify-center text-[11px] leading-none font-semibold [&_svg]:size-3.5',
            classes?.icon
          )
        : cn(
            'relative size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
            classes?.dot
          )}
    >
      {#if variant === 'icon'}
        {#if children}
          {@render children()}
        {:else if dark}
          <MoonIcon />
        {:else}
          <SunIcon />
        {/if}
      {/if}
      <span
        bind:this={shadow}
        class={cn(
          'invisible absolute rounded-full bg-background',
          variant === 'icon' ? '-inset-[3px]' : '-inset-px',
          classes?.shadow
        )}
      ></span>
    </span>
  </span>
</Toggle>
