import type { JSX } from '@solidjs/web';
import { merge, omit } from 'solid-js';
import MoonIcon from '@lucide/solid/icons/moon';
import SunIcon from '@lucide/solid/icons/sun';
import { Toggle } from '@ui-sdk/solid/toggle';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { cn } from '@/lib/utils';

export type ThemeToggleProps = ThemeControlTransitionProps &
  Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    display?: 'text' | 'icon-text';
    disabled?: boolean;
    borderStyle?: 'solid' | 'shadow';
    class?: string;
    classes?: Partial<Record<'root' | 'trigger', string>>;
    label?: string;
    lightLabel?: string;
    darkLabel?: string;
    children?: JSX.Element;
  };

export function ThemeToggle(input: ThemeToggleProps) {
  const props = merge(
    {
      display: 'text',
      disabled: false,
      borderStyle: 'solid',
      lightLabel: 'Switch to light theme',
      darkLabel: 'Switch to dark theme',
    } as const,
    input
  );

  const rest = omit(
    props,
    'animationType',
    'duration',
    'slideDirection',
    'display',
    'disabled',
    'borderStyle',
    'class',
    'classes',
    'label',
    'lightLabel',
    'darkLabel',
    'children'
  );

  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: props.duration,
    slideDirection: props.slideDirection,
  }));

  const target = () => (theme.resolvedTheme === 'dark' ? 'light' : 'dark');

  const text = () =>
    target() === 'light' ? props.lightLabel : props.darkLabel;

  return (
    <div {...rest} class={cn('inline-flex', props.class, props.classes?.root)}>
      <Toggle
        pressed={theme.resolvedTheme === 'dark'}
        data-border-style={props.borderStyle}
        class={cn(
          'inline-flex h-10 gap-2 items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[border-style=shadow]:[--shadow-border-edge:theme(colors.border)] data-[border-style=shadow]:[--shadow-border-focus:theme(colors.ring)] data-[border-style=shadow]:border-transparent data-[border-style=shadow]:focus-visible:border-transparent data-[border-style=shadow]:ring-0 data-[border-style=shadow]:focus-visible:ring-0 data-[border-style=shadow]:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_var(--shadow-border-edge)] data-[border-style=shadow]:hover:shadow-[0_0_4px_rgb(0_0_0_/_0.25),inset_0_0_0_1px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:focus-visible:shadow-[0_0_12px_color-mix(in_oklch,var(--shadow-border-focus)_18%,transparent),0_1px_3px_rgb(0_0_0_/_0.1),inset_0_0_0_2px_color-mix(in_oklch,var(--shadow-border-focus)_55%,transparent)] data-[border-style=shadow]:forced-colors:outline data-[border-style=shadow]:forced-colors:outline-1 data-[border-style=shadow]:forced-colors:outline-[CanvasText] data-[border-style=shadow]:forced-colors:focus-visible:outline-2 data-[border-style=shadow]:forced-colors:focus-visible:outline-[Highlight]',
          props.classes?.trigger
        )}
        aria-label={
          props.label ?? (props.display === 'text' ? 'Toggle theme' : text())
        }
        disabled={props.disabled || !theme.mounted}
        onClick={(event) => theme.switchTheme(target(), event)}
      >
        {props.children ?? (
          <>
            {props.display !== 'text' &&
              (theme.resolvedTheme === 'dark' ? (
                <MoonIcon aria-hidden="true" class="size-4 shrink-0" />
              ) : (
                <SunIcon aria-hidden="true" class="size-4 shrink-0" />
              ))}
            <span>{text()}</span>
          </>
        )}
      </Toggle>
    </div>
  );
}
