'use client';

import * as React from 'react';
import type { ThemeControlTransitionProps } from '@ui-theme/react';
import { useUITheme } from '@ui-theme/react';
import { cn } from '@/lib/utils';
import { Toggle } from '@ui-sdk/react/toggle';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

export type MoonThemeToggleClasses = {
  root?: string;
  area?: string;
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
    duration = 1000,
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
  const dot = React.useRef<HTMLSpanElement>(null);
  const area = React.useRef<HTMLSpanElement>(null);
  const phase = React.useRef<HTMLSpanElement>(null);
  const shadow = React.useRef<HTMLSpanElement>(null);
  const dark = resolvedTheme === 'dark';

  function readColors() {
    if (!dot.current || !area.current) return;

    for (const animation of area.current.getAnimations({ subtree: true }))
      animation.cancel();

    return {
      area: getComputedStyle(area.current).backgroundColor,
      dot: getComputedStyle(dot.current).backgroundColor,
    };
  }

  function animatePhase(previous: ReturnType<typeof readColors>) {
    if (
      !previous ||
      !dot.current ||
      !area.current ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;

    const closing: KeyframeAnimationOptions = {
      delay: duration,
      duration: duration * 0.4,
      easing,
      fill: 'backwards',
    };

    shadow.current?.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, previous.area],
        transform: ['translateX(0)', 'translateX(105%)'],
      },
      { duration, easing: 'ease-in-out' }
    );
    phase.current?.animate(
      {
        backgroundColor: [previous.dot, previous.dot],
        transform: ['scale(1)', 'scale(0)'],
      },
      closing
    );
    area.current.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [
          previous.area,
          getComputedStyle(dot.current).backgroundColor,
        ],
        transform: [
          'scale(1)',
          `scale(${dot.current.offsetWidth / area.current.offsetWidth})`,
        ],
      },
      closing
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
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        classes?.root,
        className
      )}
      onClick={(event) => {
        onClick?.(event);

        if (event.defaultPrevented) return;

        const previous = readColors();

        void switchTheme(dark ? 'light' : 'dark', {
          element: event.currentTarget,
          animationType,
          duration,
          easing,
          slideDirection,
          animationOff: event.detail === 0,
        }).then(() => animatePhase(previous));
      }}
    >
      <span
        ref={dot}
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
          classes?.dot
        )}
      />
      <span
        ref={area}
        aria-hidden="true"
        className={cn(
          'invisible absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-background forced-colors:hidden',
          classes?.area
        )}
      >
        <span
          ref={phase}
          className={cn(
            'relative size-2 rounded-full bg-current',
            classes?.dot
          )}
        >
          <span
            ref={shadow}
            className={cn(
              'invisible absolute -inset-px rounded-full bg-background',
              classes?.shadow
            )}
          />
        </span>
      </span>
    </Toggle>
  );
});
