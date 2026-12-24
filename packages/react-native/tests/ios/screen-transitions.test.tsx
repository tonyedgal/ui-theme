// @vitest-environment jsdom
import { device } from '../support/device';
import { act, createRef } from 'react';
import type { ComponentRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { UIThemeProvider, defaultPalettes } from '@ui-theme/react-native';
import {
  UIThemeTransitionProvider,
  screenTransitionTypes,
  useAnimatedUITheme,
} from '../../src/screen-transitions';
import type { ScreenTransitionOptions } from '../../src/screen-transitions';
import { View } from 'react-native';
import { native, resetNative } from '../support/native';
import type { Uniforms } from '../support/native';
import { cleanup, render } from '../support/render';

type Animated = ReturnType<typeof useAnimatedUITheme>;

const palettes = {
  ...defaultPalettes,
  forest: { ...defaultPalettes.default, label: 'Forest' },
};

async function app(
  props: {
    enabled?: boolean;
    defaults?: ScreenTransitionOptions;
    onError?: (error: Error) => void;
  } = {}
) {
  let animated!: Animated;
  const button = createRef<ComponentRef<typeof View>>();

  function Screen() {
    animated = useAnimatedUITheme();

    return (
      <p data-screen>
        {animated.resolvedTheme} {animated.colorTheme}
      </p>
    );
  }

  const tree = (enabled = props.enabled) => (
    <UIThemeProvider palettes={palettes}>
      <UIThemeTransitionProvider {...props} enabled={enabled}>
        <Screen />
        <View ref={button} />
      </UIThemeTransitionProvider>
    </UIThemeProvider>
  );

  const view = await render(tree());

  return {
    ...view,
    button,
    setEnabled: (enabled: boolean) => view.rerender(tree(enabled)),
    theme: () => animated,
    screen: () => view.container.querySelector('[data-screen]')!.textContent,
    uniforms: (): Uniforms =>
      JSON.parse(
        view.container.querySelector<HTMLElement>('[data-overlay]')!.dataset
          .overlay!
      ),
    overlay: () =>
      [...view.container.querySelectorAll('[data-overlay] i')].map(
        (image) => image.textContent
      ),
  };
}

const settle = () => act(() => new Promise((done) => setTimeout(done, 60)));

async function start(change: () => Promise<boolean>) {
  let result: boolean | undefined;
  await act(async () => {
    result = await change();
  });

  return result;
}

const finishAnimation = () =>
  act(async () => native.animations.splice(0).forEach((finish) => finish()));

const allReleased = () => native.captures.every((image) => image.released);

beforeEach(() => {
  device.reset();
  resetNative();
});

afterEach(cleanup);

it('covers the screen with the old theme until the new theme is ready', async () => {
  const { theme, screen, overlay } = await app();
  let shown: string[] | undefined;

  native.beforeCapture = async () => {
    if (screen() === 'dark default') shown = overlay();
  };

  expect(await start(() => theme().setTheme('dark'))).toBe(true);
  expect(shown).toEqual(['light default', 'light default']);
  expect(overlay()).toEqual(['light default', 'dark default']);
  expect(theme().isTransitioning).toBe(true);

  await finishAnimation();
  await settle();
  expect(overlay()).toEqual([]);
  expect(theme()).toMatchObject({ theme: 'dark', isTransitioning: false });
  expect(allReleased()).toBe(true);
});

it('changes the palette and keeps the System preference', async () => {
  const { theme, screen } = await app();
  await start(() => theme().setColorTheme('forest'));
  await finishAnimation();
  expect(theme().theme).toBe('system');
  expect(screen()).toBe('light forest');
  await act(async () => device.setAppearance('dark'));
  expect(screen()).toBe('dark forest');
});

it('ignores a second change while a transition runs', async () => {
  const { theme, screen } = await app();
  await start(() => theme().setTheme('dark'));
  expect(await start(() => theme().setColorTheme('forest'))).toBe(false);
  expect(screen()).toBe('dark default');
  await finishAnimation();
  expect(await start(() => theme().setColorTheme('forest'))).toBe(true);
  expect(screen()).toBe('dark forest');
});

it('starts from the center, a point, or the middle of a view', async () => {
  const { theme, button, uniforms } = await app();

  for (const [origin, expected, radius] of [
    [undefined, [150, 200], 250],
    [{ x: 0, y: 0 }, [0, 0], 500],
    [button, [30, 50], Math.hypot(270, 350)],
  ] as const) {
    await start(() => theme().toggleTheme({ origin }));
    expect(uniforms().origin).toEqual(expected);
    expect(uniforms().radius).toBeCloseTo(radius);
    await finishAnimation();
  }
});

it.each(screenTransitionTypes)(
  '%s reaches the new screen',
  async (transition) => {
    const { theme, screen, overlay, uniforms } = await app();
    await start(() => theme().toggleTheme({ transition }));
    expect(uniforms().mode).toBe(screenTransitionTypes.indexOf(transition));
    await finishAnimation();
    expect(screen()).toBe('dark default');
    expect(overlay()).toEqual([]);
  }
);

it('changes at once, without a capture, when animation is off', async () => {
  const { theme, screen, setEnabled } = await app();

  async function changesAtOnce(options?: ScreenTransitionOptions) {
    const before = screen();
    expect(await start(() => theme().toggleTheme(options))).toBe(true);
    expect(screen()).not.toBe(before);
    expect(native.captures).toHaveLength(0);
  }

  await changesAtOnce({ animated: false });
  await changesAtOnce({ duration: 0 });
  await setEnabled(false);
  await changesAtOnce();
  await setEnabled(true);
  await act(async () => device.setReducedMotion(true));
  await changesAtOnce();
  await act(async () => device.setReducedMotion(false));
  await act(async () => device.setForeground(false));
  await changesAtOnce();
});

it.each<
  [string, (view: Awaited<ReturnType<typeof app>>) => void | Promise<void>]
>([
  ['the user reduces motion', () => device.setReducedMotion(true)],
  ['the app leaves the foreground', () => device.setForeground(false)],
  ['the screen rotates', () => native.resize?.(400, 300)],
  ['navigation disables the provider', (view) => view.setEnabled(false)],
])(
  'removes the overlay and keeps the new theme when %s',
  async (_name, interrupt) => {
    const view = await app();
    await start(() => view.theme().setTheme('dark'));
    expect(view.overlay()).toHaveLength(2);
    await act(async () => {
      await interrupt(view);
    });
    await settle();
    expect(view.overlay()).toEqual([]);
    expect(view.theme().isTransitioning).toBe(false);
    expect(view.screen()).toBe('dark default');
    expect(allReleased()).toBe(true);
  }
);

it('releases the images when it unmounts during a transition', async () => {
  const { theme, unmount } = await app();
  await start(() => theme().setTheme('dark'));
  expect(allReleased()).toBe(false);
  await unmount();
  await settle();
  expect(allReleased()).toBe(true);
});

it.each([
  ['first', 0],
  ['second', 1],
])(
  'still changes the theme when the %s capture fails',
  async (_name, failAt) => {
    const onError = vi.fn();
    const { theme, screen, overlay } = await app({ onError });
    let captures = 0;

    native.beforeCapture = async () => {
      if (captures++ === failAt) throw new Error('capture failed');
    };

    await start(() => theme().setTheme('dark'));
    await settle();
    expect(screen()).toBe('dark default');
    expect(overlay()).toEqual([]);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(allReleased()).toBe(true);
    native.beforeCapture = undefined;
    expect(await start(() => theme().setTheme('light'))).toBe(true);
    expect(screen()).toBe('light default');
  }
);

it('rejects invalid settings and keeps the current theme', async () => {
  const { theme, screen } = await app();
  await expect(theme().toggleTheme({ duration: -1 })).rejects.toThrow(
    /Duration/
  );
  await expect(theme().toggleTheme({ blockSize: 0 })).rejects.toThrow(
    /Effect size/
  );
  expect(() => theme().setColorTheme('missing')).toThrow(/missing/);
  expect(screen()).toBe('light default');
});
