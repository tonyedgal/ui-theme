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
  const area = React.useRef<HTMLSpanElement>(null);
  const shadow = React.useRef<HTMLSpanElement>(null);
  const dark = resolvedTheme === 'dark';

  function readColors() {
    if (!area.current || !shadow.current) return;

    for (const animation of area.current.getAnimations({ subtree: true }))
      animation.cancel();

    return {
      area: getComputedStyle(shadow.current).backgroundColor,
      content: getComputedStyle(area.current).color,
    };
  }

  function wax(previous: ReturnType<typeof readColors>) {
    if (
      !previous ||
      !area.current ||
      !shadow.current ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;

    const release: KeyframeAnimationOptions = {
      delay: duration,
      duration: duration * 0.4,
      fill: 'backwards',
    };

    area.current.animate(
      {
        backgroundColor: [
          previous.area,
          getComputedStyle(shadow.current).backgroundColor,
        ],
      },
      release
    );
    // the content changes color halfway, so it never matches the area.
    area.current.animate(
      { color: [previous.content, getComputedStyle(area.current).color] },
      { ...release, easing: 'steps(2, jump-none)' }
    );
    shadow.current.animate(
      {
        visibility: ['visible', 'visible'],
        backgroundColor: [previous.area, previous.area],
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

        if (event.defaultPrevented) return;

        const previous = readColors();

        void switchTheme(dark ? 'light' : 'dark', {
          element: event.currentTarget,
          animationType,
          duration,
          easing,
          slideDirection,
          animationOff: event.detail === 0,
        }).then(() => wax(previous));
      }}
    >
      <span
        ref={area}
        aria-hidden="true"
        className={cn(
          'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full text-foreground',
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
              'invisible absolute rounded-full bg-background',
              variant === 'icon' ? '-inset-[3px]' : '-inset-px',
              classes?.shadow
            )}
          />
        </span>
      </span>
    </Toggle>
  );
});
