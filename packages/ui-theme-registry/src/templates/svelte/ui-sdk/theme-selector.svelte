<script lang="ts">
  import type { ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { SunIcon, MoonIcon, MonitorIcon } from '@lucide/svelte';
  import { CheckIcon, ChevronDownIcon } from '@lucide/svelte';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectItemIndicator,
    SelectItemText,
    SelectLabel,
    SelectTrigger,
    SelectValue,
  } from '@ui-sdk/svelte/select';
  import { useUITheme } from '@ui-theme/svelte';
  import { cn } from '@/lib/utils';

  type Props = ThemeControlTransitionProps & {
    display?: 'text' | 'icon-text';
    borderStyle?: 'solid' | 'shadow';
    class?: string;
    classes?: Partial<
      Record<
        'root' | 'trigger' | 'content' | 'item' | 'label' | 'track' | 'thumb',
        string
      >
    >;
    disabled?: boolean;
    label?: string;
  };

  let {
    animationType,
    duration,
    slideDirection,
    display = 'text',
    borderStyle = 'solid',
    class: className,
    classes,
    disabled = false,
    label = 'Theme',
  }: Props = $props();

  const theme = useUITheme(() => ({ animationType, duration, slideDirection }));

  let root = $state<HTMLElement>();

  const options = $derived(
    theme.themes.map((value) => ({
      value,
      label: value[0].toUpperCase() + value.slice(1),
    }))
  );

  const icons = { system: MonitorIcon, light: SunIcon, dark: MoonIcon };

  function select(value: string | null) {
    const selected = theme.themes.find((option) => option === value);
    const element = root?.querySelector('[data-slot="select-trigger"]');

    if (selected)
      void theme.switchTheme(selected, {
        element: element instanceof HTMLElement ? element : null,
      });
  }
</script>

<div bind:this={root} class={cn('inline-flex flex-col gap-1', className, classes?.root)}>
  <Select
    items={options}
    value={theme.theme}
    disabled={disabled || !theme.mounted}
    onValueChange={select}
  >
    <SelectLabel class={cn('text-sm font-medium text-foreground', classes?.label)}
      >{label}</SelectLabel
    >
    <SelectTrigger
      data-border-style={borderStyle}
      class={cn(
        'flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-[color,box-shadow,border-color] hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
        'data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight] data-[border-style=shadow]:hover:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:focus-visible:shadow-[0_0_12px_color-mix(in_oklch,var(--shadow-border-focus)_18%,transparent),0_1px_3px_rgb(0_0_0_/_0.1),inset_0_0_0_2px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)]',
        classes?.trigger
      )}
    >
      <span class="flex min-w-0 flex-1 items-center gap-2">
        {#if display !== 'text'}
          {@const Icon = icons[theme.theme]}
          <Icon aria-hidden="true" class="size-4 shrink-0" />
        {/if}
        <SelectValue class="min-w-0 truncate text-left" />
      </span>
      <ChevronDownIcon aria-hidden="true" class="size-4 shrink-0 text-muted-foreground" />
    </SelectTrigger>
    <SelectContent
      alignItemWithTrigger={false}
      side="bottom"
      sideOffset={6}
      align="start"
      data-border-style={borderStyle}
      class={cn(
        'min-w-[max(10rem,var(--anchor-width))] max-h-[min(20rem,var(--available-height,20rem))] overflow-y-auto overscroll-contain rounded-[var(--radius)] border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none [scrollbar-width:thin]',
        'data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
        classes?.content
      )}
    >
      {#each options as option (option.value)}
        <SelectItem value={option.value} class={cn('relative flex min-h-9 w-full cursor-default select-none items-center gap-2 rounded-[max(0px,calc(var(--radius)-4px))] py-2 pl-3 pr-9 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[selected]:bg-accent/60 data-[disabled]:pointer-events-none data-[disabled]:opacity-50', classes?.item)}>
          {#if display !== 'text'}
            {@const Icon = icons[option.value]}
            <Icon aria-hidden="true" class="size-4 shrink-0" />
          {/if}
          <SelectItemText>{option.label}</SelectItemText>
          <SelectItemIndicator class="absolute right-3 flex size-4 items-center justify-center"
            ><CheckIcon aria-hidden="true" class="size-4" /></SelectItemIndicator
          >
        </SelectItem>
      {/each}
    </SelectContent>
  </Select>
</div>
