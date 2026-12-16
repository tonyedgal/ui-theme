import { createUniqueId } from 'solid-js';
import ChevronDownIcon from '@lucide/solid/icons/chevron-down';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible';
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/solid/radio';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { cn } from '@/lib/utils';

export type ColorThemeDisclosureProps = ThemeControlTransitionProps & {
  label?: string;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  maxHeight?: number;
  direction?: 'up' | 'down';
  options?: readonly { value: string; label: string }[];
  class?: string;
  classes?: Partial<
    Record<'root' | 'trigger' | 'content' | 'item' | 'label', string>
  >;
};

export function ColorThemeDisclosure(props: ColorThemeDisclosureProps) {
  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: props.duration,
    slideDirection: props.slideDirection,
  }));

  const id = createUniqueId();
  let group: HTMLDivElement | undefined;
  const label = () => props.label ?? 'Color theme';
  const direction = () => props.direction ?? 'down';
  const disabled = () => props.disabled || !theme.mounted;

  const options = () =>
    props.options?.filter((option) =>
      theme.colorThemes.includes(option.value)
    ) ??
    theme.colorThemes.map((value) => ({
      value,
      label: value
        .replaceAll('-', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    }));

  const selected = () =>
    options().find((option) => option.value === theme.colorTheme);

  const select = (value: string | null) => {
    const next = theme.colorThemes.find((option) => option === value);

    if (next)
      void theme.switchColorTheme(next, {
        element:
          group
            ?.querySelectorAll('[data-slot="radio"]')
            .item(options().findIndex((option) => option.value === next))
            ?.closest('label') ?? null,
      });
  };

  return (
    <div
      data-direction={direction()}
      class={cn(
        'flex min-w-0 flex-col gap-2 data-[direction=up]:flex-col-reverse',
        props.classes?.root,
        props.class
      )}
    >
      <span
        id={id}
        class={cn('text-sm font-medium text-foreground', props.classes?.label)}
      >
        {label()}
      </span>
      <Collapsible
        open={props.open}
        defaultOpen={props.defaultOpen ?? false}
        onOpenChange={(open) => props.onOpenChange?.(open)}
        disabled={disabled()}
        data-direction={direction()}
        class="flex flex-col data-[direction=up]:flex-col-reverse min-w-0 [--disclosure-padding:var(--spacing,0.25rem)] rounded-[calc(var(--radius)+var(--disclosure-padding))] bg-muted p-[var(--disclosure-padding)] ring-1 ring-inset ring-border"
      >
        <CollapsibleTrigger
          id={`${id}-trigger`}
          disabled={disabled()}
          class={cn(
            'group flex min-h-10 w-full items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-card px-3 py-2 text-left text-sm font-medium text-card-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
            props.classes?.trigger
          )}
        >
          <span class="flex min-w-0 items-center gap-2">
            <span class="sr-only">{label()}: </span>
            <span class="truncate">
              {selected()?.label ?? theme.colorTheme}
            </span>
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            class={cn(
              'size-4 shrink-0',
              direction() === 'up'
                ? 'rotate-180 group-data-[open]:rotate-0'
                : 'group-data-[open]:rotate-180'
            )}
          />
        </CollapsibleTrigger>
        <CollapsiblePanel
          keepMounted
          data-direction={direction()}
          role="region"
          aria-labelledby={`${id}-trigger`}
          tabindex={0}
          style={`--disclosure-max-height: ${props.maxHeight ?? 240}px`}
          class={cn(
            'max-h-[min(var(--disclosure-max-height),60svh)] overflow-auto overscroll-contain rounded-b-[var(--radius)] data-[direction=up]:rounded-t-[var(--radius)] data-[direction=up]:rounded-b-none p-1 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent]',
            props.classes?.content
          )}
        >
          <div ref={(element) => (group = element)} class="contents">
            <RadioGroup
              aria-labelledby={id}
              value={theme.colorTheme}
              disabled={disabled()}
              onValueChange={select}
            >
              {options().map((option) => (
                <label
                  class={cn(
                    'flex cursor-pointer items-center gap-3 rounded-[max(0px,calc(var(--radius)-2px))] px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring has-[[data-checked]]:bg-accent has-[[data-checked]]:text-accent-foreground has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-50',
                    props.classes?.item
                  )}
                >
                  <Radio
                    value={option.value}
                    class="flex size-3.5 shrink-0 items-center justify-center rounded-full border border-muted-foreground bg-background outline-none data-[checked]:border-primary data-[checked]:bg-primary"
                  >
                    <RadioIndicator class="size-1.5 rounded-full bg-primary-foreground" />
                  </Radio>
                  {option.label}
                </label>
              ))}
            </RadioGroup>
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  );
}
