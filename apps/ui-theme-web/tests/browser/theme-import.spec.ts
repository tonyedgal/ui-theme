import { expect, test, type Page } from '@playwright/test';

const oceanCss = `
@import "tailwindcss";
@custom-variant dark (&:is(.dark *));
@layer base {
  :root, .light {
    /* --background: #ff0000; */
    --background: 200 100% 97%;
    --foreground: #102030;
    --primary: rgb(0 90 180);
    --primary-foreground: oklch(1 0 0);
    --brand: #0a7d5a;
    --accent: var(--brand);
    --radius: 1.25rem;
    --font-sans: Montserrat, sans-serif;
    --surface-raised: #fafafa;
  }
}
.dark {
  --background: 210 50% 8%;
  --foreground: #e0f0ff;
}
@theme inline {
  --color-background: hsl(var(--background));
}
`;

const token = (page: Page, name: string) =>
  page.evaluate((property) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${property})`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();

    return color;
  }, name);

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

async function openImport(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Import theme' });

  await expect(async () => {
    await page
      .locator('header')
      .getByRole('button', { name: 'Import theme' })
      .click();
    await expect(dialog).toBeVisible({ timeout: 2_000 });
  }).toPass();

  return dialog;
}

async function importTheme(page: Page, source: string, name?: string) {
  const dialog = await openImport(page);
  await dialog.getByLabel('Theme CSS or link').fill(source);

  if (name) await dialog.getByLabel('Name').fill(name);
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();

  return dialog;
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
});

test('pasted CSS in mixed formats changes the site and offers complete code', async ({
  page,
}) => {
  await page.goto('/');
  const dialog = await importTheme(page, oceanCss, 'Ocean Breeze');
  const html = page.locator('html');

  await expect(html).toHaveClass(/\btheme-ocean-breeze\b/);
  await expect.poll(() => background(page)).toBe('rgb(240, 250, 255)');
  expect(await token(page, '--primary')).toBe('rgb(0, 90, 180)');
  // a color can point to another variable in the pasted CSS
  expect(await token(page, '--accent')).toBe('rgb(10, 125, 90)');

  const code = await dialog.getByTestId('theme-css').innerText();
  const [light, dark] = code.split('.theme-ocean-breeze.dark');
  expect(light).toContain('--background: 200 100% 97%;');
  expect(light).toContain('--surface-raised: #fafafa;');
  expect(light).toContain('--font-sans: Montserrat, sans-serif;');
  expect(code).not.toContain('#ff0000');
  // the dark block gets the light value for each gap
  expect(dark).toContain('--background: 210 50% 8%;');
  expect(dark).toContain('--primary: rgb(0 90 180);');
  await expect(dialog.getByTestId('theme-provider')).toContainText(
    "'ocean-breeze'"
  );

  await page.keyboard.press('Escape');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveClass(/\bdark\b/);
  await expect.poll(() => background(page)).toBe('rgb(10, 20, 31)');
  expect(await token(page, '--primary')).toBe('rgb(0, 90, 180)');
});

test('an imported theme shows after a reload before the site scripts run', async ({
  page,
}) => {
  await page.goto('/');
  await importTheme(page, oceanCss, 'Ocean');
  await expect(page.locator('html')).toHaveClass(/\btheme-ocean\b/);

  await page.reload();
  await expect(
    page.locator('header').getByRole('combobox', { name: 'Site color theme' })
  ).toContainText('Ocean');
  await expect(page.locator('html')).not.toHaveClass(/\btheme-default\b/);

  await page.route('**/_next/static/**/*.js*', (route) => route.abort());
  await page.reload();
  expect(await background(page)).toBe('rgb(240, 250, 255)');
});

for (const [problem, source, message] of [
  ['no theme variables', ':root { --gap: 4px; }', 'no theme colors'],
  ['text that is not CSS', 'make it blue', 'no theme colors'],
  ['only a dark block', '.dark { --background: #000; }', 'no light colors'],
  [
    'two themes',
    '.theme-a { --background: #fff; } .theme-b { --background: #eee; }',
    'more than one theme',
  ],
  ['a link to another site', 'https://example.com/theme', 'tweakcn.com'],
  [
    'a shadcn link without a preset',
    'https://ui.shadcn.com/create',
    'preset code',
  ],
] as const) {
  test(`the import rejects ${problem} and keeps the current theme`, async ({
    page,
  }) => {
    await page.goto('/');
    const before = await background(page);
    const dialog = await importTheme(page, source, 'Broken');

    await expect(dialog.getByRole('alert')).toContainText(message);
    await expect(page.locator('html')).not.toHaveClass(/\btheme-broken\b/);
    expect(await background(page)).toBe(before);
  });
}

test('an unreadable color falls back and the modal names it', async ({
  page,
}) => {
  await page.goto('/');
  const primary = await token(page, '--primary');

  const dialog = await importTheme(
    page,
    ':root { --background: #fff0f0; --primary: #nope; }',
    'Partial'
  );

  await expect(page.locator('html')).toHaveClass(/\btheme-partial\b/);
  await expect(dialog).toContainText('--primary');
  expect(await token(page, '--primary')).toBe(primary);
});

test('a tweakcn link gives the theme its colors and name', async ({ page }) => {
  await page.route('https://tweakcn.com/r/themes/*', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        name: 'Night Owl',
        cssVars: {
          light: { background: '#fdf6e3', foreground: '#111111' },
          dark: { background: '#011627' },
        },
      },
    })
  );
  await page.goto('/');

  const request = page.waitForRequest('https://tweakcn.com/r/themes/*');
  await importTheme(page, 'https://tweakcn.com/editor/theme?theme=night-owl');
  expect((await request).url()).toBe('https://tweakcn.com/r/themes/night-owl');
  await expect(page.locator('html')).toHaveClass(/\btheme-night-owl\b/);
  await expect.poll(() => background(page)).toBe('rgb(253, 246, 227)');
});

test('a shadcn create link loads through the site', async ({
  page,
  request,
}) => {
  await page.route('**/api/shadcn-theme*', (route) =>
    route.fulfill({
      json: {
        cssVars: { light: { background: '#f0fff0', foreground: '#111111' } },
      },
    })
  );
  await page.goto('/');

  const sent = page.waitForRequest('**/api/shadcn-theme*');

  const dialog = await importTheme(
    page,
    'https://ui.shadcn.com/create?preset=b2fA&item=button',
    'Studio'
  );

  expect(new URL((await sent).url()).search).toBe('?preset=b2fA');
  await expect(page.locator('html')).toHaveClass(/\btheme-studio\b/);
  await expect(dialog).toContainText('no dark colors');

  for (const preset of ['', 'https://example.com', 'b2fA/../x'])
    expect(
      (
        await request.get(
          `/api/shadcn-theme?preset=${encodeURIComponent(preset)}`
        )
      ).status()
    ).toBe(400);
});

test('names cannot replace a theme by accident', async ({ page }) => {
  await page.goto('/');
  let dialog = await importTheme(page, ':root { --background: #fff; }');
  await expect(dialog.getByRole('alert')).toContainText('name');

  await dialog.getByLabel('Name').fill('Mono');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('built-in');

  await dialog.getByLabel('Name').fill('Rose');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/\btheme-rose\b/);
  await page.keyboard.press('Escape');

  dialog = await importTheme(page, ':root { --background: #ffe4e6; }', 'rose');
  await expect(dialog.getByRole('alert')).toContainText('already');
  expect(await background(page)).toBe('rgb(255, 255, 255)');
  await dialog.getByRole('button', { name: 'Replace' }).click();
  await expect.poll(() => background(page)).toBe('rgb(255, 228, 230)');
});

test('deleting the active theme restores the default palette', async ({
  page,
}) => {
  await page.goto('/');
  const before = await background(page);
  await importTheme(page, oceanCss, 'Ocean');
  await expect(page.locator('html')).toHaveClass(/\btheme-ocean\b/);
  await page.keyboard.press('Escape');

  const dialog = await openImport(page);
  await dialog.getByRole('button', { name: 'Delete Ocean' }).click();
  await dialog.getByRole('button', { name: 'Confirm delete Ocean' }).click();
  await expect(page.locator('html')).toHaveClass(/\btheme-default\b/);
  await expect(page.locator('html')).not.toHaveClass(/\btheme-ocean\b/);
  await expect.poll(() => background(page)).toBe(before);

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\btheme-default\b/);
  expect(await background(page)).toBe(before);
});

for (const framework of ['vue', 'svelte', 'solid', 'angular']) {
  test(`the ${framework} preview frame follows an imported theme`, async ({
    page,
  }) => {
    await page.goto(`/docs/components/ui-sdk-${framework}/theme-toggle`);
    const frame = page.frameLocator('iframe').first();
    await expect(frame.getByRole('button').first()).toBeVisible();
    await importTheme(page, oceanCss, 'Ocean');

    await expect(frame.locator('html')).toHaveClass(/\btheme-ocean\b/);
    await expect
      .poll(() =>
        frame
          .locator('html')
          .evaluate((root) =>
            getComputedStyle(root).getPropertyValue('--foreground').trim()
          )
      )
      .toBe('#102030');
  });
}

test('the mobile menu opens the import', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  const menu = page.getByRole('dialog', { name: 'UI-Theme' });
  await expect(async () => {
    await page
      .getByRole('button', { name: 'Toggle menu', exact: true })
      .click();
    await expect(menu).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await menu.getByRole('button', { name: 'Import theme' }).click();

  const dialog = page.getByRole('dialog', { name: 'Import theme' });
  await dialog.getByLabel('Theme CSS or link').fill(oceanCss);
  await dialog.getByLabel('Name').fill('Ocean');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/\btheme-ocean\b/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);
});

test('the import button leaves room for the theme switcher on a narrow desktop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/docs/components/base-ui/theme-toggle');
  const header = page.locator('header');
  const switcher = header.getByRole('radiogroup', { name: 'Theme' });
  await expect(
    header.getByRole('button', { name: 'Import theme' })
  ).toBeVisible();
  expect(
    await switcher.evaluate((node) => node.scrollWidth <= node.clientWidth)
  ).toBe(true);
});
