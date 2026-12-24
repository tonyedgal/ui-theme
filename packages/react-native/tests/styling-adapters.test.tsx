// @vitest-environment jsdom
import { device } from './support/device';
import { act } from 'react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  UIThemeProvider,
  defaultPalettes,
  useThemeColors,
} from '@ui-theme/react-native';
import type { ThemeStyleScopes } from '../src/styling-types';
import { NativeWindTheme } from '../src/nativewind';
import { UniwindTheme } from '../src/uniwind';
import { cleanup, createProbe, render } from './support/render';
import { addThemeClass, cssPalette, readVariable } from './support/styles';

const palettes = { ocean: { label: 'Ocean' }, clay: { label: 'Clay' } };

const themes = {
  ocean: { light: 'ocean-light', dark: 'ocean-dark' },
  clay: { light: 'clay-light', dark: 'clay-dark' },
};

const accents = {
  'ocean-light': '#0000aa',
  'ocean-dark': '#0000ff',
  'clay-light': '#aa0000',
  'clay-dark': '#ff0000',
};

beforeEach(() => {
  device.reset();

  for (const [name, accent] of Object.entries(accents))
    addThemeClass(name, cssPalette(accent));
});

afterEach(async () => {
  await cleanup();
  document.head.replaceChildren();
});

describe.each<
  [
    string,
    (props: { children: ReactNode; themes?: ThemeStyleScopes }) => ReactNode,
  ]
>([
  ['NativeWind', NativeWindTheme],
  ['Uniwind', UniwindTheme],
])('%s', (_name, Adapter) => {
  it('gives utility classes the same colors as native styles', async () => {
    const { Probe, theme } = createProbe();

    const { container } = await render(
      <UIThemeProvider>
        <Adapter>
          <p>Sample</p>
          <Probe />
        </Adapter>
      </UIThemeProvider>
    );

    const sample = container.querySelector('p')!;

    for (const appearance of ['light', 'dark'] as const) {
      await act(async () => theme().setTheme(appearance));
      expect(readVariable(sample, 'accent')).toBe(
        defaultPalettes.default[appearance].accent
      );
      expect(theme().colors).toEqual(defaultPalettes.default[appearance]);
    }
  });

  it('reads native colors from the selected CSS theme', async () => {
    const { Probe, theme } = createProbe();

    const { container } = await render(
      <UIThemeProvider palettes={palettes}>
        <Probe />
        <Adapter themes={themes}>
          <Accent />
        </Adapter>
      </UIThemeProvider>
    );

    function accent() {
      const sample = container.querySelector('p')!;
      expect(readVariable(sample, 'accent')).toBe(sample.textContent);

      return sample.textContent;
    }

    expect(accent()).toBe(accents['ocean-light']);
    await act(async () => device.setAppearance('dark'));
    expect(accent()).toBe(accents['ocean-dark']);
    await act(async () => theme().setColorTheme('clay'));
    expect(accent()).toBe(accents['clay-dark']);
    expect(theme().theme).toBe('system');
    await act(async () => device.setAppearance('light'));
    expect(accent()).toBe(accents['clay-light']);
  });

  it('keeps a nested provider independent', async () => {
    const { Probe, theme } = createProbe();

    const { container } = await render(
      <UIThemeProvider palettes={palettes}>
        <Probe />
        <Adapter themes={themes}>
          <UIThemeProvider defaultTheme="light">
            <Adapter>
              <Accent />
            </Adapter>
          </UIThemeProvider>
        </Adapter>
      </UIThemeProvider>
    );

    await act(async () => theme().setTheme('dark'));
    const sample = container.querySelector('p')!;
    expect(sample.textContent).toBe(defaultPalettes.default.light.accent);
    expect(readVariable(sample, 'accent')).toBe(sample.textContent);
  });

  it('fails when the palette has no theme or the theme has no color', async () => {
    addThemeClass('partial', { accent: '#123456' });
    await expect(
      render(
        <UIThemeProvider palettes={palettes}>
          <Adapter themes={{ clay: themes.clay }}>{null}</Adapter>
        </UIThemeProvider>
      )
    ).rejects.toThrow(/ocean\/light/);
    await expect(
      render(
        <UIThemeProvider palettes={palettes}>
          <Adapter themes={{ ocean: { light: 'partial', dark: 'partial' } }}>
            <Accent />
          </Adapter>
        </UIThemeProvider>
      )
    ).rejects.toThrow(/--color-background/);
  });
});

function Accent() {
  return <p>{String(useThemeColors().accent)}</p>;
}
