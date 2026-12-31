import MoonIcon from '@lucide/solid/icons/moon';
import SunIcon from '@lucide/solid/icons/sun';
import type { JSX } from '@solidjs/web';
import { Toggle } from '@ui-sdk/solid/toggle';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { cn } from '@/lib/utils';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

export type MoonThemeToggleProps = ThemeControlTransitionProps & {
  label?: string;
  variant?: 'dot' | 'icon';
  children?: JSX.Element;
  disabled?: boolean;
  class?: string;
  classes?: Partial<
    Record<'root' | 'area' | 'dot' | 'icon' | 'shadow', string>
  >;
};

export function MoonThemeToggle(props: MoonThemeToggleProps) {
  let shadow: HTMLSpanElement | undefined;

  const duration = () => props.duration ?? 1000;

  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: duration(),
    easing,
    slideDirection: props.slideDirection,
  }));

  const dark = () => theme.resolvedTheme === 'dark';

  function wax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    shadow?.animate(
      {
        visibility: ['visible', 'visible'],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration: duration(), easing: 'ease-in-out' }
    );
  }

  return (
    <Toggle
      pressed={dark()}
      aria-label={props.label ?? 'Dark theme'}
      disabled={props.disabled || !theme.mounted}
      class={cn(
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        props.classes?.root,
        props.class
      )}
      onClick={(event) => {
        void theme.switchTheme(dark() ? 'light' : 'dark', event).then(wax);
      }}
    >
      <span
        aria-hidden="true"
        class={cn(
          'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-foreground text-background',
          props.classes?.area
        )}
      >
        <span
          class={
            props.variant === 'icon'
              ? cn(
                  'relative flex size-3.5 items-center justify-center text-[11px] leading-none font-semibold [&_svg]:size-3.5',
                  props.classes?.icon
                )
              : cn(
                  'relative size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
                  props.classes?.dot
                )
          }
        >
          {props.variant === 'icon' &&
            (props.children ?? (dark() ? <MoonIcon /> : <SunIcon />))}
          <span
            ref={(element) => {
              shadow = element;
            }}
            class={cn(
              'invisible absolute rounded-full bg-foreground',
              props.variant === 'icon' ? '-inset-[3px]' : '-inset-px',
              props.classes?.shadow
            )}
          />
        </span>
      </span>
    </Toggle>
  );
}
