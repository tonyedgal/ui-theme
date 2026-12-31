'use client';

import * as React from 'react';
import { SunIcon, MoonIcon } from 'lucide-react';
import type { ThemeControlTransitionProps } from '@ui-theme/react';
import { useUITheme } from '@ui-theme/react';
import { cn } from '@/lib/utils';
import { Toggle } from '@ui-sdk/react/toggle';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

export type MoonThemeToggleClasses = {
  root?: string;
  area?: string;
  dot?: string;
  icon?: string;
  shadow?: string;
};

export type MoonThemeToggleProps = Omit<
  React.ComponentPropsWithoutRef<'button'>,
  'className' | 'value' | 'aria-pressed'
> &
  ThemeControlTransitionProps & {
    className?: string;
    classes?: MoonThemeToggleClasses;
    label?: string;
    variant?: 'dot' | 'icon';
  };

export const MoonThemeToggle = React.forwardRef<
  HTMLButtonElement,
  MoonThemeToggleProps
>(function MoonThemeToggle(
  {
    animationType,
    duration = 1000,
    slideDirection,
    className,
    classes,
    label = 'Dark theme',
    variant = 'dot',
    children,
    disabled = false,
    onClick,
    ...buttonProps
  },
  forwardedRef
) {
  const { resolvedTheme, switchTheme, mounted } = useUITheme();
  const shadow = React.useRef<HTMLSpanElement>(null);
  const dark = resolvedTheme === 'dark';

  function wax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    shadow.current?.animate(
      {
        visibility: ['visible', 'visible'],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration, easing: 'ease-in-out' }
    );
  }

  return (
    <Toggle
      {...buttonProps}
      ref={forwardedRef}
      pressed={dark}
      aria-label={label}
      disabled={disabled || !mounted}
      className={cn(
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        classes?.root,
        className
      )}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented)
          void switchTheme(dark ? 'light' : 'dark', {
            element: event.currentTarget,
            animationType,
            duration,
            easing,
            slideDirection,
            animationOff: event.detail === 0,
          }).then(wax);
      }}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-foreground text-background',
          classes?.area
        )}
      >
        <span
          className={
            variant === 'icon'
              ? cn(
                  'relative flex size-3.5 items-center justify-center text-[11px] leading-none font-semibold [&_svg]:size-3.5',
                  classes?.icon
                )
              : cn(
                  'relative size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
                  classes?.dot
                )
          }
        >
          {variant === 'icon' &&
            (children ?? (dark ? <MoonIcon /> : <SunIcon />))}
          <span
            ref={shadow}
            className={cn(
              'invisible absolute rounded-full bg-foreground',
              variant === 'icon' ? '-inset-[3px]' : '-inset-px',
              classes?.shadow
            )}
          />
        </span>
      </span>
    </Toggle>
  );
});
