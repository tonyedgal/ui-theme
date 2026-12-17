import { createSignal, omit } from 'solid-js';
import MoonIcon from '@lucide/solid/icons/moon';
import SunIcon from '@lucide/solid/icons/sun';
import { useUITheme, type ThemeControlTransitionProps } from '@ui-theme/solid';
import { ThemeToggle, type ThemeToggleProps } from './theme-toggle';
import { cn } from '@/lib/utils';

export type IconThemeToggleProps = Omit<
  ThemeToggleProps,
  | 'display'
  | 'children'
  | 'lightLabel'
  | 'darkLabel'
  | 'animationType'
  | 'duration'
  | 'slideDirection'
> &
  ThemeControlTransitionProps & {
    effect?: 'rotate' | 'slide' | 'blur';
  };

const layer =
  'col-start-1 row-start-1 inline-flex size-4 items-center justify-center motion-reduce:!transform-none motion-reduce:!translate-x-0 motion-reduce:!rotate-0 motion-reduce:!scale-100 motion-reduce:!blur-none';

export function IconThemeToggle(props: IconThemeToggleProps) {
  // SAFETY: omit keeps the transition props together, so the rest fits ThemeToggleProps.
  const rest = omit(props, 'effect', 'label', 'classes') as ThemeToggleProps;
  const theme = useUITheme();
  const [keyboard, setKeyboard] = createSignal(false);
  const effect = () => props.effect ?? 'rotate';

  const hidden = (side: 'sun' | 'moon') =>
    effect() === 'slide'
      ? side === 'sun'
        ? '-translate-x-2'
        : 'translate-x-2'
      : effect() === 'blur'
        ? 'scale-75 blur-[4px]'
        : side === 'sun'
          ? '-rotate-90 scale-75'
          : 'rotate-90 scale-75';

  const motion = () =>
    keyboard()
      ? 'transition-none motion-reduce:transition-none'
      : 'transition-[transform,translate,rotate,scale,opacity,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:duration-100';

  const visible = (side: 'sun' | 'moon') =>
    (theme.resolvedTheme === 'dark') === (side === 'moon')
      ? 'opacity-100'
      : ['opacity-0', hidden(side)];

  return (
    <ThemeToggle
      {...rest}
      label={
        props.label ??
        `Switch to ${theme.resolvedTheme === 'dark' ? 'light' : 'dark'} theme`
      }
      classes={{
        ...props.classes,
        trigger: cn(
          'w-10 px-0 active:scale-[0.96] motion-reduce:active:scale-100',
          props.classes?.trigger
        ),
      }}
      onKeyDown={() => setKeyboard(true)}
      onPointerDown={() => setKeyboard(false)}
    >
      <span
        aria-hidden="true"
        data-effect={effect()}
        class="grid size-4 overflow-hidden"
      >
        <span class={cn(layer, motion(), visible('sun'))}>
          <SunIcon class="size-4" />
        </span>
        <span class={cn(layer, motion(), visible('moon'))}>
          <MoonIcon class="size-4" />
        </span>
      </span>
    </ThemeToggle>
  );
}
