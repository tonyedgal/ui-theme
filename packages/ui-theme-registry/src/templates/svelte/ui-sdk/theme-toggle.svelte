<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { SunIcon, MoonIcon } from '@lucide/svelte';
  import { Toggle } from '@ui-sdk/svelte/toggle';
  import { useUITheme } from '@ui-theme/svelte';
  import { cn } from '@/lib/utils';

  type Props = ThemeControlTransitionProps &
    Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
      display?: 'text' | 'icon-text';
      disabled?: boolean;
      borderStyle?: 'solid' | 'shadow';
      class?: string;
      classes?: Partial<
        Record<
          'root' | 'trigger' | 'content' | 'item' | 'label' | 'track' | 'thumb',
          string
        >
      >;
      label?: string;
      lightLabel?: string;
      darkLabel?: string;
      children?: Snippet;
    };

  let {
    animationType,
    duration,
    slideDirection,
    display = 'text',
    disabled = false,
    borderStyle = 'solid',
    class: className,
    classes,
    label,
    lightLabel = 'Switch to light theme',
    darkLabel = 'Switch to dark theme',
    children,
    ...rest
  }: Props = $props();

  const theme = useUITheme(() => ({ animationType, duration, slideDirection }));

  const target = $derived(theme.resolvedTheme === 'dark' ? 'light' : 'dark');

  const text = $derived(target === 'light' ? lightLabel : darkLabel);
</script>

<div {...rest} class={cn('inline-flex', className, classes?.root)}>
  <Toggle
    pressed={theme.resolvedTheme === 'dark'}
    data-border-style={borderStyle}
    class={cn(
      'inline-flex h-10 gap-2 items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:hover:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:focus-visible:shadow-[0_0_12px_color-mix(in_oklch,var(--shadow-border-focus)_18%,transparent),0_1px_3px_rgb(0_0_0_/_0.1),inset_0_0_0_2px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
      classes?.trigger
    )}
    aria-label={label ?? (display === 'text' ? 'Toggle theme' : text)}
    disabled={disabled || !theme.mounted}
    onclick={(event) => theme.switchTheme(target, event)}
  >
    {#if children}
      {@render children()}
    {:else}
      {#if display !== 'text'}
        {#if theme.resolvedTheme === 'dark'}
          <MoonIcon aria-hidden="true" focusable="false" class="size-4 shrink-0" />
        {:else}
          <SunIcon aria-hidden="true" focusable="false" class="size-4 shrink-0" />
        {/if}
      {/if}
      <span>{text}</span>
    {/if}
  </Toggle>
</div>
