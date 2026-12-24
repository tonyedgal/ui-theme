// @vitest-environment jsdom
import { device } from './support/device';
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  UIThemeProvider,
  defaultPalettes,
  useReducedMotion,
  useThemeColors,
} from '@ui-theme/react-native';
import { cleanup, createProbe, render } from './support/render';

const forest = { ...defaultPalettes.default, label: 'Forest' };

function memoryStorage(initial?: { theme: string; colorTheme: string }) {
  const values = new Map<string, string>();

  if (initial)
    values.set(
      'uitheme-rn:preferences',
      JSON.stringify({ version: 1, ...initial })
    );

  return {
    getItem: async (key: string) => values.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

beforeEach(() => device.reset());

afterEach(cleanup);

it('follows the system until the user makes an explicit choice', async () => {
  device.setAppearance('dark');
  const { Probe, theme } = createProbe();
  await render(
    <UIThemeProvider>
      <Probe />
    </UIThemeProvider>
  );
  expect(theme()).toMatchObject({ theme: 'system', resolvedTheme: 'dark' });
  expect(theme().colors).toEqual(defaultPalettes.default.dark);

  await act(async () => device.setAppearance('light'));
  expect(theme().colors).toEqual(defaultPalettes.default.light);

  await act(async () => theme().setTheme('light'));
  await act(async () => device.setAppearance('dark'));
  expect(theme()).toMatchObject({ theme: 'light', resolvedTheme: 'light' });
});

it('reads the system appearance again when the app returns to the foreground', async () => {
  const { Probe, theme } = createProbe();
  await render(
    <UIThemeProvider>
      <Probe />
    </UIThemeProvider>
  );
  device.setForeground(false);
  device.setAppearance('dark', { notify: false });
  expect(theme().resolvedTheme).toBe('light');
  await act(async () => device.setForeground(true));
  expect(theme().resolvedTheme).toBe('dark');
});

it('shows the fallback until the saved preferences are ready', async () => {
  let restore!: (value: string) => void;

  const storage = {
    getItem: () =>
      new Promise<string>((resolve) => {
        restore = resolve;
      }),
    setItem: vi.fn(),
  };

  function Accent() {
    return <p>{String(useThemeColors().accent)}</p>;
  }

  const { container } = await render(
    <UIThemeProvider storage={storage} fallback={<p>Restoring</p>}>
      <Accent />
    </UIThemeProvider>
  );

  expect(container.textContent).toBe('Restoring');
  await act(async () => restore('{"version":1,"theme":"dark"}'));
  expect(container.textContent).toBe(defaultPalettes.default.dark.accent);
});

it('restores the appearance and palette in the next session', async () => {
  const storage = memoryStorage();
  const palettes = { ...defaultPalettes, forest };
  const first = createProbe();

  const session = await render(
    <UIThemeProvider storage={storage} palettes={palettes}>
      <first.Probe />
    </UIThemeProvider>
  );

  await act(async () => {
    first.theme().setTheme('dark');
    first.theme().setColorTheme('forest');
    await first.theme().flush();
  });
  await session.unmount();

  const second = createProbe();
  await render(
    <UIThemeProvider storage={storage} palettes={palettes}>
      <second.Probe />
    </UIThemeProvider>
  );
  expect(second.theme()).toMatchObject({ theme: 'dark', colorTheme: 'forest' });
});

it('falls back to an available palette when the saved palette was removed', async () => {
  const { Probe, theme } = createProbe();
  await render(
    <UIThemeProvider
      storage={memoryStorage({ theme: 'dark', colorTheme: 'removed' })}
    >
      <Probe />
    </UIThemeProvider>
  );
  expect(theme()).toMatchObject({ theme: 'dark', colorTheme: 'default' });
  expect(theme().colors).toEqual(defaultPalettes.default.dark);
});

it('keeps nested providers independent', async () => {
  const outer = createProbe();
  const inner = createProbe();
  await render(
    <UIThemeProvider>
      <outer.Probe />
      <UIThemeProvider defaultTheme="light">
        <inner.Probe />
      </UIThemeProvider>
    </UIThemeProvider>
  );
  await act(async () => outer.theme().setTheme('dark'));
  expect(outer.theme().resolvedTheme).toBe('dark');
  expect(inner.theme().resolvedTheme).toBe('light');
});

it('stops listening to the device after it unmounts', async () => {
  const before = device.appearanceListeners();
  const view = await render(<UIThemeProvider>{null}</UIThemeProvider>);
  expect(device.appearanceListeners()).toBe(before + 1);
  await view.unmount();
  expect(device.appearanceListeners()).toBe(before);
});

it('explains a missing provider and a CSS palette without a styling adapter', async () => {
  const { Probe, theme } = createProbe();
  await expect(render(<Probe />)).rejects.toThrow(/within UIThemeProvider/);
  await render(
    <UIThemeProvider palettes={{ brand: { label: 'Brand' } }}>
      <Probe />
    </UIThemeProvider>
  );
  expect(() => theme().colors).toThrow(/styling adapter/);
});

it('reduces motion until the device reports its setting, then follows it', async () => {
  const seen: boolean[] = [];

  function Motion() {
    seen.push(useReducedMotion());

    return null;
  }

  await render(<Motion />);
  expect(seen[0]).toBe(true);
  expect(seen.at(-1)).toBe(false);
  await act(async () => device.setReducedMotion(true));
  expect(seen.at(-1)).toBe(true);
});
