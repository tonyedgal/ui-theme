import { createSignal } from 'solid-js';
import MonitorIcon from '@lucide/solid/icons/monitor';
import MoonIcon from '@lucide/solid/icons/moon';
import SunIcon from '@lucide/solid/icons/sun';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/solid/segmented-control';
import {
  useUITheme,
  type Theme,
  type ThemeControlTransitionProps,
} from '@ui-theme/solid';
import { cn } from '@/lib/utils';

export type ThemeSwitcherProps = ThemeControlTransitionProps & {
  label?: string;
  disabled?: boolean;
  borderStyle?: 'solid' | 'shadow';
  class?: string;
  classes?: {
    root?: string;
    item?: string;
    indicator?: string;
  };
};

const choices: readonly Theme[] = ['system', 'light', 'dark'];

const icons = { system: MonitorIcon, light: SunIcon, dark: MoonIcon };

export function ThemeSwitcher(props: ThemeSwitcherProps) {
  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: props.duration,
    slideDirection: props.slideDirection,
  }));

  const [keyboard, setKeyboard] = createSignal(false);
  let root: HTMLDivElement | undefined;

  // capture listeners run before the control changes its value on a key.
  const listen = (element: HTMLDivElement) => {
    root = element;
    element.addEventListener('keydown', () => setKeyboard(true), true);
    element.addEventListener('pointerdown', () => setKeyboard(false), true);
  };

  const change = (value: string | null) => {
    const next = choices.find((choice) => choice === value);

    if (next)
      void theme.switchTheme(next, {
        animationOff: keyboard(),
        element:
          root?.querySelectorAll('[data-slot="segmented-control-item"]')[
            choices.indexOf(next)
          ] ?? null,
      });
  };

  return (
    <div ref={listen} class="contents">
      <SegmentedControl
        aria-label={props.label ?? 'Theme'}
        value={theme.theme}
        disabled={props.disabled || !theme.mounted}
        data-border-style={props.borderStyle ?? 'solid'}
        class={cn(
          'relative isolate inline-grid h-8 shrink-0 grid-cols-3 items-stretch rounded-[var(--radius)] border border-border bg-muted p-[var(--switcher-pad)] [--switcher-pad:calc(var(--spacing,0.25rem)/2)] [--switcher-inner-radius:max(0px,calc(var(--radius)-var(--switcher-pad)-1px))] [@media(pointer:coarse)]:h-11',
          'data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
          props.classes?.root,
          props.class
        )}
        onValueChange={change}
      >
        <SegmentedControlIndicator
          aria-hidden="true"
          class={cn(
            'pointer-events-none absolute bottom-[var(--switcher-pad)] left-[var(--segmented-control-indicator-left)] top-[var(--switcher-pad)] -z-10 w-[var(--segmented-control-indicator-width)] rounded-[var(--switcher-inner-radius)] bg-card border border-border motion-reduce:transition-none',
            keyboard()
              ? 'transition-none'
              : 'transition-[left,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
            props.classes?.indicator
          )}
        />
        {choices.map((value) => {
          const Icon = icons[value];

          return (
            <SegmentedControlItem
              value={value}
              disabled={!theme.themes.includes(value)}
              class={cn(
                'relative flex min-w-8 cursor-pointer items-center justify-center rounded-[var(--switcher-inner-radius)] px-2 text-muted-foreground outline-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[checked]:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground [@media(pointer:coarse)]:min-w-11',
                keyboard()
                  ? 'transition-none'
                  : 'transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
                props.classes?.item
              )}
            >
              <Icon aria-hidden="true" class="size-4 shrink-0" />
              <span class="sr-only">{`${value[0]!.toUpperCase() + value.slice(1)} theme`}</span>
            </SegmentedControlItem>
          );
        })}
      </SegmentedControl>
    </div>
  );
}
