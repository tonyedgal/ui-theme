'use client';

import * as React from 'react';
import type { ThemeControlTransitionProps } from '@ui-theme/react';
import { useUITheme } from '@ui-theme/react';
import { cn } from '@/lib/utils';
import { Toggle } from '@ui-sdk/react/toggle';

export type MoonThemeToggleClasses = {
  root?: string;
  dot?: string;
  shadow?: string;
};

export type MoonThemeToggleProps = Omit<
  React.ComponentPropsWithoutRef<'button'>,
  'className' | 'children' | 'value' | 'aria-pressed'
> &
  ThemeControlTransitionProps & {
    className?: string;
    classes?: MoonThemeToggleClasses;
    label?: string;
  };

export const MoonThemeToggle = React.forwardRef<
  HTMLButtonElement,
  MoonThemeToggleProps
>(function MoonThemeToggle(
  {
    animationType,
    duration,
    slideDirection,
    className,
    classes,
    label = 'Dark theme',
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
      { duration: duration ?? 600, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }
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
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-current bg-background text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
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
            slideDirection,
            animationOff: event.detail === 0,
          }).then(wax);
      }}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative size-2 overflow-hidden rounded-full bg-current forced-colors:bg-[ButtonText]',
          classes?.dot
        )}
      >
        <span
          ref={shadow}
          className={cn(
            'invisible absolute inset-0 rounded-full bg-background',
            classes?.shadow
          )}
        />
      </span>
    </Toggle>
  );
});
