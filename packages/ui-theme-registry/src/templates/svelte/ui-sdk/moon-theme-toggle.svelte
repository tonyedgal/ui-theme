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

  let shadow = $state<HTMLSpanElement>();

  function wax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    shadow?.animate(
      {
        visibility: ['visible', 'visible'],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration, easing: 'ease-in-out' }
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
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    classes?.root,
    className
  )}
  onPressedChange={change}
>
  <span
    aria-hidden="true"
    class={cn(
      'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-foreground text-background',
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
          'invisible absolute rounded-full bg-foreground',
          variant === 'icon' ? '-inset-[3px]' : '-inset-px',
          classes?.shadow
        )}
      ></span>
    </span>
  </span>
</Toggle>
