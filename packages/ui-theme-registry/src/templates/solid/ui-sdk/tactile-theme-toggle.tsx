import MoonIcon from '@lucide/solid/icons/moon';
import SunIcon from '@lucide/solid/icons/sun';
import { Switch, SwitchThumb } from '@ui-sdk/solid/switch';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { cn } from '@/lib/utils';

export type TactileThemeToggleProps = ThemeControlTransitionProps & {
  label?: string;
  disabled?: boolean;
  class?: string;
  classes?: Partial<Record<'root' | 'track' | 'thumb', string>>;
};

const icon =
  'col-start-1 row-start-1 size-[0.875em] transition-[transform,opacity,rotate,scale] duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:!transform-none motion-reduce:!rotate-0 motion-reduce:!scale-100 motion-reduce:duration-[120ms]';

export function TactileThemeToggle(props: TactileThemeToggleProps) {
  const theme = useUITheme(() => ({
    animationType: props.animationType,
    duration: props.duration,
    slideDirection: props.slideDirection,
  }));

  const dark = () => theme.resolvedTheme === 'dark';

  return (
    <Switch
      checked={dark()}
      aria-label={props.label ?? 'Dark theme'}
      disabled={props.disabled || !theme.mounted}
      class={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[0.5em] border border-border bg-muted p-[0.125em] text-[1.5em] shadow-sm outline-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 forced-colors:border-[ButtonText]',
        props.classes?.root,
        props.class
      )}
      // the switch toggles on Space only; Enter toggles it too, as before.
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();

        if (!event.repeat) event.currentTarget.click();
      }}
      // the theme owns the checked state, so the switch keeps no local change.
      onCheckedChange={(next, details) => {
        details.cancel();

        const event = details.event;

        void theme.switchTheme(next ? 'dark' : 'light', {
          element:
            event?.currentTarget instanceof Element
              ? event.currentTarget
              : null,
          animationOff: !(event instanceof MouseEvent) || event.detail === 0,
        });
      }}
    >
      <span
        aria-hidden="true"
        class={cn(
          'relative flex h-[1.5em] w-[3em] items-center rounded-[0.375em] shadow-inner transition-colors duration-200 ease-out motion-reduce:duration-[120ms]',
          dark() ? 'bg-primary' : 'bg-input',
          props.classes?.track
        )}
      >
        <SwitchThumb
          class={cn(
            'absolute left-[0.0625em] flex size-[1.375em] items-center justify-center rounded-[0.3125em] bg-background text-muted-foreground shadow-sm transition-[transform,translate] duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform motion-reduce:duration-[120ms]',
            dark() ? 'translate-x-[1.5em]' : 'translate-x-0',
            props.classes?.thumb
          )}
        >
          <span class="grid">
            <SunIcon
              strokeWidth={2.25}
              class={cn(
                icon,
                dark() ? '-rotate-90 scale-50 opacity-0' : 'opacity-100'
              )}
            />
            <MoonIcon
              strokeWidth={2.25}
              class={cn(
                icon,
                dark() ? 'opacity-100' : 'rotate-90 scale-50 opacity-0'
              )}
            />
          </span>
        </SwitchThumb>
      </span>
    </Switch>
  );
}
