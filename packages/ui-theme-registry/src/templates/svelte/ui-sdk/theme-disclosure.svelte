<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/svelte';
  import { ChevronDownIcon, SunIcon, MoonIcon, MonitorIcon } from '@lucide/svelte';
  import { cn } from '@/lib/utils';
  import {
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
  } from '@ui-sdk/svelte/collapsible';
  import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/svelte/radio';

  type Option = { value: string; label: string };

  type Props = ThemeControlTransitionProps & {
    label?: string;
    disabled?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    maxHeight?: number;
    direction?: 'up' | 'down';
    display?: 'text' | 'icon-text';
    class?: string;
    classes?: Partial<
      Record<'root' | 'trigger' | 'content' | 'item' | 'label', string>
    >;
    value?: Snippet<[string]>;
    option?: Snippet<[Option]>;
  };

  let {
    label = 'Theme',
    disabled = false,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    maxHeight = 240,
    direction = 'down',
    display = 'text',
    animationType,
    duration,
    slideDirection,
    class: className,
    classes,
    value: valueSnippet,
    option: optionSnippet,
  }: Props = $props();

  const theme = useUITheme(() => ({ animationType, duration, slideDirection }));

  let group = $state<HTMLElement>();

  const id = $props.id();

  const options = $derived(
    theme.themes.map((value) => ({
      value,
      label: value
        .replaceAll('-', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    }))
  );

  const icons = { system: MonitorIcon, light: SunIcon, dark: MoonIcon };

  const selected = $derived(
    options.find((option) => option.value === theme.theme)
  );

  function select(value: string | null) {
    const next = theme.themes.find((option) => option === value);

    if (next)
      void theme.switchTheme(next, {
        element:
          group
            ?.querySelectorAll('[data-slot="radio"]')
            .item(options.findIndex((option) => option.value === next))
            ?.closest('label') ?? null,
      });
  }
</script>

<div
  data-direction={direction}
  class={cn(
    'flex min-w-0 flex-col gap-2 data-[direction=up]:flex-col-reverse',
    classes?.root,
    className
  )}
>
  <span {id} class={cn('text-sm font-medium text-foreground', classes?.label)}>{label}</span>
  <Collapsible
    bind:open
    {defaultOpen}
    {onOpenChange}
    disabled={disabled || !theme.mounted}
    data-direction={direction}
    class="flex flex-col data-[direction=up]:flex-col-reverse min-w-0 [--disclosure-padding:var(--spacing,0.25rem)] rounded-[calc(var(--radius)+var(--disclosure-padding))] bg-muted p-[var(--disclosure-padding)] ring-1 ring-inset ring-border"
  >
    <CollapsibleTrigger
      id={`${id}-trigger`}
      disabled={disabled || !theme.mounted}
      class={cn(
        'group flex min-h-10 w-full items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-card px-3 py-2 text-left text-sm font-medium text-card-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
        classes?.trigger
      )}
    >
      <span class="flex min-w-0 items-center gap-2">
        <span class="sr-only">{label}: </span>
        {#if display === 'icon-text'}
          {@const Icon = icons[theme.theme]}
          <Icon aria-hidden="true" class="size-4 shrink-0" />
        {/if}
        {#if valueSnippet}
          {@render valueSnippet(theme.theme)}
        {:else}
          <span class="truncate">{selected?.label ?? theme.theme}</span>
        {/if}
      </span>
      <ChevronDownIcon
        aria-hidden="true"
        class={cn(
          'size-4 shrink-0',
          direction === 'up'
            ? 'rotate-180 group-data-[open]:rotate-0'
            : 'group-data-[open]:rotate-180'
        )}
      />
    </CollapsibleTrigger>
    <CollapsiblePanel
      keepMounted
      data-direction={direction}
      role="region"
      aria-labelledby={`${id}-trigger`}
      tabindex={0}
      style={`--disclosure-max-height: ${maxHeight}px`}
      class={cn(
        'max-h-[min(var(--disclosure-max-height),60svh)] overflow-auto overscroll-contain rounded-b-[var(--radius)] data-[direction=up]:rounded-t-[var(--radius)] data-[direction=up]:rounded-b-none p-1 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent]',
        classes?.content
      )}
    >
      <div bind:this={group} class="contents">
        <RadioGroup
          aria-labelledby={id}
          value={theme.theme}
          disabled={disabled || !theme.mounted}
          onValueChange={select}
        >
          {#each options as option (option.value)}
            <label
              class={cn(
                'flex cursor-pointer items-center gap-3 rounded-[max(0px,calc(var(--radius)-2px))] px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring has-[[data-checked]]:bg-accent has-[[data-checked]]:text-accent-foreground has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-50',
                classes?.item
              )}
            >
              <Radio
                value={option.value}
                class="flex size-3.5 shrink-0 items-center justify-center rounded-full border border-muted-foreground bg-background outline-none data-[checked]:border-primary data-[checked]:bg-primary"
              >
                <RadioIndicator class="size-1.5 rounded-full bg-primary-foreground" />
              </Radio>
          {#if display === 'icon-text'}
            {@const Icon = icons[option.value]}
            <Icon aria-hidden="true" class="size-4 shrink-0" />
          {/if}
              {#if optionSnippet}
                {@render optionSnippet(option)}
              {:else}
                {option.label}
              {/if}
            </label>
          {/each}
        </RadioGroup>
      </div>
    </CollapsiblePanel>
  </Collapsible>
</div>
