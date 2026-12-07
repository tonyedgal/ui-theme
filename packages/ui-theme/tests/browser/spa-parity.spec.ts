import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { getThemeScript } from 'uitheme-web/core';
import type { UIThemeProviderProps } from 'uitheme-web/react';

type Options = Omit<UIThemeProviderProps, 'children'>;

type Dom = { classes: string[]; colorScheme: string };

const colorThemes = ['default', 'ocean'];

const cases: {
  name: string;
  os: 'light' | 'dark';
  stored: Record<string, string>;
  options: Options;
  storageThrows?: boolean;
  expected: Dom;
}[] = [
  {
    name: 'no stored value',
    os: 'light',
    stored: {},
    options: { colorThemes },
    expected: { classes: ['theme-default'], colorScheme: 'light' },
  },
  {
    name: 'stored dark',
    os: 'light',
    stored: { theme: 'dark' },
    options: { colorThemes },
    expected: { classes: ['dark', 'theme-default'], colorScheme: 'dark' },
  },
  {
    name: 'stored system with a dark OS',
    os: 'dark',
    stored: { theme: 'system' },
    options: { colorThemes },
    expected: { classes: ['dark', 'theme-default'], colorScheme: 'dark' },
  },
  {
    name: 'stored light with a dark OS',
    os: 'dark',
    stored: { theme: 'light' },
    options: { colorThemes },
    expected: { classes: ['theme-default'], colorScheme: 'light' },
  },
  {
    name: 'invalid stored theme',
    os: 'light',
    stored: { theme: 'blue' },
    options: { colorThemes, defaultTheme: 'dark' },
    expected: { classes: ['dark', 'theme-default'], colorScheme: 'dark' },
  },
  {
    name: 'invalid stored palette',
    os: 'light',
    stored: { 'color-theme': 'gone' },
    options: { colorThemes },
    expected: { classes: ['theme-default'], colorScheme: 'light' },
  },
  {
    name: 'stored palette',
    os: 'light',
    stored: { theme: 'dark', 'color-theme': 'ocean' },
    options: { colorThemes },
    expected: { classes: ['dark', 'theme-ocean'], colorScheme: 'dark' },
  },
  {
    name: 'localStorage throws',
    os: 'light',
    stored: { theme: 'light', 'color-theme': 'default' },
    options: { colorThemes, defaultTheme: 'dark', defaultColorTheme: 'ocean' },
    storageThrows: true,
    expected: { classes: ['dark', 'theme-ocean'], colorScheme: 'dark' },
  },
  {
    name: 'custom storage keys',
    os: 'light',
    stored: {
      theme: 'light',
      'color-theme': 'default',
      'app-mode': 'dark',
      'app-palette': 'ocean',
    },
    options: {
      colorThemes,
      storageKey: 'app-mode',
      colorStorageKey: 'app-palette',
    },
    expected: { classes: ['dark', 'theme-ocean'], colorScheme: 'dark' },
  },
  {
    name: 'custom class names',
    os: 'light',
    stored: { theme: 'dark', 'color-theme': 'ocean' },
    options: {
      colorThemes,
      globalClassName: 'is-dark',
      colorThemePrefix: 'palette-',
    },
    expected: { classes: ['is-dark', 'palette-ocean'], colorScheme: 'dark' },
  },
  {
    name: 'themes without system',
    os: 'dark',
    stored: { theme: 'system' },
    options: { colorThemes, themes: ['light', 'dark'], defaultTheme: 'light' },
    expected: { classes: ['theme-default'], colorScheme: 'light' },
  },
];

const results: (Pick<(typeof cases)[number], 'name' | 'os' | 'stored'> & {
  afterScript: Dom;
  afterMount: Dom;
})[] = [];

const readDom = () => {
  const root = document.documentElement;

  return {
    classes: [...root.classList].sort(),
    colorScheme: root.style.colorScheme,
  };
};

for (const entry of cases) {
  test(`script and UIThemeProvider agree: ${entry.name}`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: entry.os });
    await page.goto('/bootstrap.html');
    await page.evaluate((stored) => {
      localStorage.clear();

      for (const [key, value] of Object.entries(stored))
        localStorage.setItem(key, value);
    }, entry.stored);

    const script = `${
      entry.storageThrows
        ? 'Storage.prototype.getItem=function(){throw new Error("blocked")};'
        : ''
    }${getThemeScript(entry.options)};document.documentElement.dataset.afterScript=JSON.stringify((${readDom})());`;

    await page.route('**/spa.html*', async (route) => {
      const response = await route.fetch();

      const body = (await response.text()).replace(
        '<head>',
        `<head><script>${script}</script>`
      );

      await route.fulfill({ response, body });
    });
    await page.goto(
      `/spa.html?options=${encodeURIComponent(JSON.stringify(entry.options))}`
    );
    await page
      .locator('body[data-mounted="true"]')
      .waitFor({ state: 'attached' });

    const afterScript: Dom = await page.evaluate(() =>
      JSON.parse(document.documentElement.dataset.afterScript ?? 'null')
    );

    const afterMount: Dom = await page.evaluate(
      (read) =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            resolve(new Function(`return (${read})()`)())
          )
        ),
      readDom.toString()
    );

    results.push({
      name: entry.name,
      os: entry.os,
      stored: entry.stored,
      afterScript,
      afterMount,
    });
    mkdirSync(testInfo.project.outputDir, { recursive: true });
    writeFileSync(
      join(
        testInfo.project.outputDir,
        `spa-parity-${testInfo.project.name}.json`
      ),
      `${JSON.stringify(results, null, 2)}\n`
    );

    expect(afterScript).toEqual(entry.expected);
    expect(afterMount).toEqual(afterScript);
  });
}
