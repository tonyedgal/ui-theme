// @vitest-environment jsdom
import { device } from './support/device';
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { UIThemeProvider, defaultPalettes } from '@ui-theme/react-native';
import {
  UIColorThemeSelector,
  UIThemeSelector,
  UIThemeSwitcher,
} from '../src/expo';
import { cleanup, createProbe, render } from './support/render';

const palettes = {
  ...defaultPalettes,
  forest: { ...defaultPalettes.default, label: 'Forest' },
};

async function pick(select: HTMLSelectElement, value: string) {
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

const options = (select: HTMLSelectElement) =>
  [...select.options].map((option) => [option.value, option.text]);

beforeEach(() => device.reset());

afterEach(cleanup);

it('changes the appearance and palette of the provider from the pickers', async () => {
  const { Probe, theme } = createProbe();

  const { container } = await render(
    <UIThemeProvider palettes={palettes}>
      <Probe />
      <UIThemeSelector />
      <UIColorThemeSelector />
    </UIThemeProvider>
  );

  const [appearance, palette] = container.querySelectorAll('select');
  expect(options(appearance)).toEqual([
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
  ]);
  expect(options(palette)).toEqual([
    ['default', 'Default'],
    ['forest', 'Forest'],
  ]);
  expect(appearance.value).toBe('system');

  await pick(appearance, 'dark');
  await pick(palette, 'forest');
  expect(theme()).toMatchObject({ theme: 'dark', colorTheme: 'forest' });
  expect([appearance.value, palette.value]).toEqual(['dark', 'forest']);
});

it('draws native pickers in the app appearance, not the device appearance', async () => {
  device.setAppearance('dark');

  const { container } = await render(
    <UIThemeProvider defaultTheme="light">
      <UIThemeSelector />
      <UIColorThemeSelector />
    </UIThemeProvider>
  );

  for (const select of container.querySelectorAll('select'))
    expect(select.dataset.scheme).toBe('light');
});

it('lets the app handle a selection in place of the provider', async () => {
  const { Probe, theme } = createProbe();
  const onValueChange = vi.fn();
  const onPress = vi.fn();

  const { container } = await render(
    <UIThemeProvider>
      <Probe />
      <UIThemeSelector onValueChange={onValueChange} />
      <UIThemeSwitcher onPress={onPress} />
    </UIThemeProvider>
  );

  await pick(container.querySelector('select')!, 'dark');
  await act(async () => container.querySelector('button')!.click());
  expect(onValueChange).toHaveBeenCalledWith('dark');
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(theme().theme).toBe('system');
});

it('names the next appearance on the switcher and applies it', async () => {
  const { container } = await render(
    <UIThemeProvider>
      <UIThemeSwitcher />
    </UIThemeProvider>
  );

  const button = container.querySelector('button')!;
  expect(button.textContent).toBe('Switch to dark appearance');
  await act(async () => button.click());
  expect(button.textContent).toBe('Switch to light appearance');
});

it('disables each control', async () => {
  const { container } = await render(
    <UIThemeProvider>
      <UIThemeSelector disabled />
      <UIColorThemeSelector disabled />
      <UIThemeSwitcher disabled />
    </UIThemeProvider>
  );

  expect(container.querySelectorAll(':disabled')).toHaveLength(3);
});
