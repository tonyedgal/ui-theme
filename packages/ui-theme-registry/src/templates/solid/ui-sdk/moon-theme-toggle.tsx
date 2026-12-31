import { Toggle } from '@ui-sdk/solid/toggle';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { cn } from '@/lib/utils';

export type MoonThemeToggleProps = ThemeControlTransitionProps & {
  label?: string;
  disabled?: boolean;
  class?: string;
  classes?: Partial<Record<'root' | 'dot' | 'shadow', string>>;
};

export function MoonThemeToggle(props: MoonThemeToggleProps) {
  let shadow: HTMLSpanElement | undefined;

  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: props.duration,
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
      {
        duration: props.duration ?? 600,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
      }
    );
  }

  return (
    <Toggle
      pressed={dark()}
      aria-label={props.label ?? 'Dark theme'}
      disabled={props.disabled || !theme.mounted}
      class={cn(
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-current bg-background text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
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
          'relative size-2 overflow-hidden rounded-full bg-current forced-colors:bg-[ButtonText]',
          props.classes?.dot
        )}
      >
        <span
          ref={(element) => {
            shadow = element;
          }}
          class={cn(
            'invisible absolute inset-0 rounded-full bg-background',
            props.classes?.shadow
          )}
        />
      </span>
    </Toggle>
  );
}
