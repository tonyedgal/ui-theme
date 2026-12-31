import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// the registry installs the @ui-theme packages at the version of their group
const { version: coreVersion } = JSON.parse(
  readFileSync(resolve('../../packages/core/package.json'), 'utf8')
);

// A click right after `load` can land before hydration and do nothing.
// Repeat it until the client navigation reaches the base page.
async function selectBase(page: Page, name: string, base: string) {
  await expect(async () => {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/docs/components/${base}/`), {
      timeout: 1_000,
    });
  }).toPass();
}

test('registry links resolve to a pinned, complete local artifact', async ({
  request,
}) => {
  const manifestResponse = await request.get('/r/v2/manifest.json');
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();
  expect(manifest.schemaVersion).toBe(1);

  const indexResponse = await request.get(
    new URL(manifest.stable.index).pathname
  );

  expect(indexResponse.ok()).toBe(true);
  const index = await indexResponse.json();
  expect(index.items.length).toBeGreaterThan(0);

  for (const item of index.items) {
    expect(item.meta.uiTheme.revision).toBe(manifest.stable.revision);

    for (const dependency of item.registryDependencies ?? []) {
      expect(new URL(dependency).pathname).toContain(
        `/r/v1/${manifest.stable.revision}/`
      );
      expect((await request.get(new URL(dependency).pathname)).ok()).toBe(true);
    }
  }
});

test('the 1.x manifest stays on an archived revision for uitheme-cli 1.x', async ({
  request,
}) => {
  const response = await request.get('/r/manifest.json');
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest.stable.cliVersion).toBe('^1.0.0');

  const index = await request.get(new URL(manifest.stable.index).pathname);
  expect(index.ok()).toBe(true);
  expect((await index.json()).items.length).toBeGreaterThan(0);
});

test('the site serves shadcn records only for supported styles', async ({
  request,
}) => {
  for (const style of [
    'new-york-v4',
    'radix-nova',
    'base-vega',
    'ui-sdk-nova',
  ]) {
    const response = await request.get(`/r/${style}/theme-toggle.json`);
    expect(response.ok()).toBe(true);
    const record = await response.json();
    expect(record.dependencies).toEqual(
      expect.arrayContaining([
        `@ui-theme/core@^${coreVersion}`,
        `@ui-theme/react@^${coreVersion}`,
      ])
    );

    const index = await (await request.get(`/r/${style}/registry.json`)).json();
    expect(index.items.map((item: { name: string }) => item.name)).toContain(
      'theme-toggle'
    );
  }

  expect((await request.get('/r/aria-nova/theme-toggle.json')).status()).toBe(
    404
  );
});

test('base selection keeps the preview, installation command and copied source aligned', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/docs/components/base-ui/theme-toggle');
  await expect(
    page.getByRole('link', { name: 'Base UI', exact: true })
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('navigation', { name: 'Component base' }).getByRole('link')
  ).toHaveText([
    'Base UI',
    'Radix UI',
    'UI SDK',
    'Vue / Reka',
    'Vue / UI SDK',
    'Svelte / UI SDK',
    'Solid / UI SDK',
    'Angular / UI SDK',
  ]);
  await expect(page.getByTestId('install-command')).toContainText(
    '--base base-ui'
  );
  await expect(page.getByTestId('shadcn-install-command')).toContainText(
    'npx shadcn@latest add @uitheme/theme-toggle'
  );
  await expect(page.getByTestId('registry-source')).toContainText(
    '@base-ui/react'
  );
  await selectBase(page, 'Radix UI', 'radix');
  await expect(page.getByTestId('install-command')).toContainText(
    '--base radix'
  );
  await expect(page.getByTestId('registry-source')).toContainText(
    "from 'radix-ui'"
  );

  const toggle = page
    .getByRole('region', { name: 'Default preview (Radix)', exact: true })
    .getByRole('button', {
      name: 'Toggle appearance',
      exact: true,
    });

  await expect(toggle).toBeEnabled();
  const previous = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).toHaveAttribute(
    'aria-pressed',
    previous === 'true' ? 'false' : 'true'
  );
  await page.getByRole('combobox', { name: 'Tailwind version' }).click();
  await page.getByRole('option', { name: '3.4', exact: true }).click();
  await page.getByRole('combobox', { name: 'Source language' }).click();
  await page.getByRole('option', { name: 'JavaScript', exact: true }).click();
  await expect(page.getByTestId('install-command')).toContainText(
    '--tailwind 3 --language js'
  );
  await expect(page.getByTestId('registry-source')).not.toContainText(
    'export type'
  );
  expect(errors).toEqual([]);
});

test('Vue selects only Reka and migration explains the v1 boundary', async ({
  page,
}) => {
  await page.goto('/docs/components/base-ui/theme-toggle');
  await selectBase(page, 'Vue / Reka', 'reka');
  await expect(
    page.getByRole('link', { name: 'Vue / Reka', exact: true })
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('install-command')).toContainText(
    '--base reka'
  );
  await expect(page.getByTestId('shadcn-install-command')).toHaveCount(0);
  await expect(page.getByTestId('registry-source')).toContainText('reka-ui');
  await page.goto('/docs/migration');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Migrate'
  );
  await expect(page.locator('article')).toContainText('uitheme-vue@1');
});

const components = [
  'theme-toggle',
  'icon-theme-toggle',
  'tactile-theme-toggle',
  'moon-theme-toggle',
  'theme-switcher',
  'theme-selector',
  'color-theme-selector',
  'theme-disclosure',
  'color-theme-disclosure',
];

test('UI SDK React pages render every control with a CLI and a shadcn command', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const component of components) {
    await page.goto(`/docs/components/ui-sdk-react/${component}`);
    await expect(
      page.getByRole('link', { name: 'UI SDK', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('install-command')).toContainText(
      `add ${component} --base ui-sdk`
    );
    await expect(page.getByTestId('shadcn-install-command')).toContainText(
      `npx shadcn@latest add @uitheme/${component}`
    );
    await expect(page.getByTestId('registry-source')).toContainText(
      '@ui-sdk/react'
    );
    await expect(
      page.getByRole('region', { name: /^Default preview \(UI SDK\)$/ })
    ).toBeVisible();
    await expect(page.locator('article')).toContainText('@layer ui-sdk;');
  }

  expect(errors).toEqual([]);
});

test('UI SDK pages keep the Tailwind and language choices across bases', async ({
  page,
}) => {
  await page.goto(
    '/docs/components/ui-sdk-react/theme-toggle?tailwind=3&language=js'
  );
  await selectBase(page, 'Vue / UI SDK', 'ui-sdk-vue');
  await expect(page).toHaveURL(/tailwind=3&language=js/);
  await expect(page.getByTestId('install-command')).toContainText(
    '--base ui-sdk --tailwind 3 --language js'
  );
  await expect(page.getByTestId('shadcn-install-command')).toHaveCount(0);
  await expect(page.getByTestId('registry-source')).toContainText(
    '@ui-sdk/vue'
  );
});

test('UI SDK Svelte pages install Svelte source and run the control in the preview frame', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const component of components) {
    await page.goto(`/docs/components/ui-sdk-svelte/${component}`);
    await expect(
      page.getByRole('link', { name: 'Svelte / UI SDK', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('install-command')).toContainText(
      `add ${component} --base ui-sdk`
    );
    await expect(page.getByTestId('shadcn-install-command')).toHaveCount(0);
    await expect(page.getByTestId('registry-source')).toContainText(
      '@ui-sdk/svelte'
    );
    await expect(page.locator('article')).toContainText('@ui-theme/svelte');
    await expect(
      page
        .frameLocator('iframe')
        .first()
        .getByRole('region', { name: 'Default preview (UI SDK)', exact: true })
    ).toBeVisible();
  }

  await page.goto('/docs/components/ui-sdk-svelte/theme-toggle');

  const frame = page.frameLocator('iframe').first();

  const toggle = frame
    .getByRole('region', { name: 'Default preview (UI SDK)', exact: true })
    .getByRole('button', { name: 'Toggle theme', exact: true });

  await expect(toggle).toBeEnabled();
  const pressed = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).toHaveAttribute(
    'aria-pressed',
    pressed === 'true' ? 'false' : 'true'
  );
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', pressed ?? 'false');
  expect(errors).toEqual([]);
});

test('Svelte keeps the Tailwind and language choices and shows Svelte usage', async ({
  page,
}) => {
  await page.goto(
    '/docs/components/ui-sdk-vue/theme-toggle?tailwind=3&language=js'
  );
  await selectBase(page, 'Svelte / UI SDK', 'ui-sdk-svelte');
  await expect(page).toHaveURL(/tailwind=3&language=js/);
  await expect(page.getByTestId('install-command')).toContainText(
    '--base ui-sdk --tailwind 3 --language js'
  );
  await expect(page.getByTestId('registry-source')).not.toContainText(
    'lang="ts"'
  );
  await expect(page.locator('article')).toContainText('provideUITheme()');
});

test('UI SDK Solid pages install Solid source and run the control in the preview frame', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const component of components) {
    await page.goto(`/docs/components/ui-sdk-solid/${component}`);
    await expect(
      page.getByRole('link', { name: 'Solid / UI SDK', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('install-command')).toContainText(
      `add ${component} --base ui-sdk`
    );
    await expect(page.getByTestId('shadcn-install-command')).toHaveCount(0);
    await expect(page.getByTestId('registry-source')).toContainText(
      '@ui-sdk/solid'
    );
    await expect(page.locator('article')).toContainText('@ui-theme/solid');
    await expect(
      page
        .frameLocator('iframe')
        .first()
        .getByRole('region', { name: 'Default preview (UI SDK)', exact: true })
    ).toBeVisible();
  }

  await page.goto('/docs/components/ui-sdk-solid/theme-toggle');

  const frame = page.frameLocator('iframe').first();

  const toggle = frame
    .getByRole('region', { name: 'Default preview (UI SDK)', exact: true })
    .getByRole('button', { name: 'Toggle theme', exact: true });

  await expect(toggle).toBeEnabled();
  const pressed = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).toHaveAttribute(
    'aria-pressed',
    pressed === 'true' ? 'false' : 'true'
  );
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', pressed ?? 'false');
  expect(errors).toEqual([]);
});

test('Solid keeps the Tailwind and language choices and shows Solid usage', async ({
  page,
}) => {
  await page.goto(
    '/docs/components/ui-sdk-svelte/theme-toggle?tailwind=3&language=js'
  );
  await selectBase(page, 'Solid / UI SDK', 'ui-sdk-solid');
  await expect(page).toHaveURL(/tailwind=3&language=js/);
  await expect(page.getByTestId('install-command')).toContainText(
    '--base ui-sdk --tailwind 3 --language js'
  );
  await expect(page.getByTestId('registry-source')).toContainText(
    '@ui-sdk/solid'
  );
  await expect(page.getByTestId('registry-source')).not.toContainText(
    'export type ThemeToggleProps'
  );
  await expect(page.locator('article')).toContainText(
    'Wrap the app in UIThemeProvider'
  );
});

test('UI SDK Angular pages install Angular source and run the control in the preview frame', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const component of components) {
    await page.goto(`/docs/components/ui-sdk-angular/${component}`);
    await expect(
      page.getByRole('link', { name: 'Angular / UI SDK', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('install-command')).toContainText(
      `add ${component} --base ui-sdk`
    );
    await expect(page.getByTestId('shadcn-install-command')).toHaveCount(0);
    await expect(page.getByTestId('registry-source')).toContainText(
      '@ui-sdk/angular'
    );
    await expect(page.locator('article')).toContainText('@ui-theme/angular');
    await expect(
      page
        .frameLocator('iframe')
        .first()
        .getByRole('region', { name: 'Default preview (UI SDK)', exact: true })
    ).toBeVisible();
  }

  await page.goto('/docs/components/ui-sdk-angular/theme-toggle');

  const frame = page.frameLocator('iframe').first();

  const toggle = frame
    .getByRole('region', { name: 'Default preview (UI SDK)', exact: true })
    .getByRole('button', { name: 'Toggle theme', exact: true });

  await expect(toggle).toBeEnabled();
  const pressed = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).toHaveAttribute(
    'aria-pressed',
    pressed === 'true' ? 'false' : 'true'
  );
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', pressed ?? 'false');
  expect(errors).toEqual([]);
});

test('Angular shows TypeScript source only and keeps the Tailwind choice', async ({
  page,
}) => {
  await page.goto(
    '/docs/components/ui-sdk-solid/theme-toggle?tailwind=3&language=js'
  );
  await selectBase(page, 'Angular / UI SDK', 'ui-sdk-angular');
  await expect(page.getByTestId('install-command')).toContainText(
    '--base ui-sdk --tailwind 3 --language ts'
  );
  await expect(
    page.getByRole('combobox', { name: 'Source language' })
  ).toHaveCount(0);
  await expect(page.getByTestId('registry-source')).toContainText(
    '@Component({'
  );
  await expect(page.locator('article')).toContainText(
    'Add provideUITheme() to the application providers'
  );
});

test('UI SDK React controls respond to the pointer and the keyboard', async ({
  page,
}) => {
  await page.goto('/docs/components/ui-sdk-react/tactile-theme-toggle');

  const toggle = page
    .getByRole('region', { name: /^Default preview \(UI SDK\)$/ })
    .getByRole('switch');

  await expect(toggle).toBeEnabled();

  for (const press of [
    () => toggle.click(),
    () => page.keyboard.press('Space'),
    () => page.keyboard.press('Enter'),
  ]) {
    const before = await toggle.getAttribute('aria-checked');
    await press();
    await expect(toggle).not.toHaveAttribute('aria-checked', before ?? '');
  }

  await page.goto('/docs/components/ui-sdk-react/color-theme-selector');

  const preview = page.getByRole('region', {
    name: /^Default preview \(UI SDK\)$/,
  });

  const trigger = preview.getByRole('combobox');
  await trigger.click();

  const box = await trigger.boundingBox();
  const list = await page.getByRole('listbox').boundingBox();
  expect(Math.abs((list?.x ?? 0) - (box?.x ?? 99))).toBeLessThan(2);
  expect((list?.y ?? 0) - ((box?.y ?? 0) + (box?.height ?? 0))).toBeLessThan(
    16
  );
  await page.getByRole('option', { name: 'Caffeine' }).click();
  await expect(page.locator('html')).toHaveClass(/theme-caffeine/);
});
