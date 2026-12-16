<script lang="ts">
  import type { ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { SunIcon, MoonIcon } from '@lucide/svelte';
  import { useUITheme } from '@ui-theme/svelte';
  import ThemeToggle from './theme-toggle.svelte';
  import { cn } from '@/lib/utils';

  type Props = ThemeControlTransitionProps & {
    effect?: 'rotate' | 'slide' | 'blur';
    label?: string;
    disabled?: boolean;
    borderStyle?: 'solid' | 'shadow';
    class?: string;
    classes?: Partial<
      Record<
        'root' | 'trigger' | 'content' | 'item' | 'label' | 'track' | 'thumb',
        string
      >
    >;
  };

  let {
    effect = 'rotate',
    label,
    classes,
    class: className,
    ...props
  }: Props = $props();

  const theme = useUITheme();

  let keyboard = $state(false);

  const layer =
    'col-start-1 row-start-1 inline-flex size-4 items-center justify-center motion-reduce:!transform-none motion-reduce:!translate-x-0 motion-reduce:!rotate-0 motion-reduce:!scale-100 motion-reduce:!blur-none';

  function hidden(side: 'sun' | 'moon') {
    return effect === 'slide'
      ? side === 'sun'
        ? '-translate-x-2'
        : 'translate-x-2'
      : effect === 'blur'
        ? 'scale-75 blur-[4px]'
        : side === 'sun'
          ? '-rotate-90 scale-75'
          : 'rotate-90 scale-75';
  }

  const motion = $derived(
    keyboard
      ? 'transition-none motion-reduce:transition-none'
      : 'transition-[transform,translate,rotate,scale,opacity,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:duration-100'
  );
</script>

<ThemeToggle
  {...props}
  class={className}
  label={label ??
    `Switch to ${theme.resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
  classes={{
    ...classes,
    trigger: cn(
      'w-10 px-0 active:scale-[0.96] motion-reduce:active:scale-100',
      classes?.trigger
    ),
  }}
  onkeydowncapture={() => (keyboard = true)}
  onpointerdowncapture={() => (keyboard = false)}
>
  <span aria-hidden="true" data-effect={effect} class="grid size-4 overflow-hidden">
    <span
      class={cn(
        layer,
        motion,
        theme.resolvedTheme === 'dark' ? ['opacity-0', hidden('sun')] : 'opacity-100'
      )}><SunIcon class="size-4" /></span
    >
    <span
      class={cn(
        layer,
        motion,
        theme.resolvedTheme === 'dark' ? 'opacity-100' : ['opacity-0', hidden('moon')]
      )}><MoonIcon class="size-4" /></span
    >
  </span>
</ThemeToggle>
