// @vitest-environment jsdom
import { device } from './support/device';
import { act } from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { UIThemeProvider } from '@ui-theme/react-native';
import { useThemeTransition } from '../src/reanimated';
import type { ThemeTransitionStyles } from '../src/reanimated';
import { cleanup, render } from './support/render';

function Card() {
  return <p>{JSON.stringify(useThemeTransition())}</p>;
}

function styles(): ThemeTransitionStyles {
  return JSON.parse(document.querySelector('p')!.textContent);
}

const nextFrame = () =>
  act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

beforeEach(() => device.reset());

afterEach(cleanup);

it('does not animate the restored colors, then animates later changes', async () => {
  let restore!: (value: string) => void;

  const storage = {
    getItem: () =>
      new Promise<string>((resolve) => {
        restore = resolve;
      }),
    setItem: () => {},
  };

  await render(
    <UIThemeProvider storage={storage}>
      <Card />
    </UIThemeProvider>
  );
  await nextFrame();
  expect(styles().view).toMatchObject({
    transitionProperty: 'none',
    transitionDuration: 0,
  });
  await act(async () => restore('{"version":1,"theme":"dark"}'));
  await nextFrame();
  expect(styles().view.transitionProperty).toContain('backgroundColor');
  expect(styles().text.transitionProperty).toContain('color');
  expect(styles().view.transitionDuration).toBeGreaterThan(0);
});

it('stops the animation when the user reduces motion', async () => {
  await render(
    <UIThemeProvider>
      <Card />
    </UIThemeProvider>
  );
  await nextFrame();
  expect(styles().view.transitionDuration).toBeGreaterThan(0);
  await act(async () => device.setReducedMotion(true));
  expect(styles().view).toMatchObject({
    transitionProperty: 'none',
    transitionDuration: 0,
  });
});
