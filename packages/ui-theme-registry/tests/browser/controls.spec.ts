import { expect, test } from '@playwright/test';
import {
  basesFor,
  registryFrameworks,
  type RegistryFramework,
} from '../../../ui-theme-cli/src/bases.ts';

// the fixture mounts each react base under every provider.
const providers: Record<RegistryFramework, readonly string[]> = {
  react: ['ui', 'next', 'vite', 'tanstack'],
  vue: [],
  svelte: [],
  solid: [],
  angular: [],
};

// the angular controls run in their own app, built by the angular cli
const fixture = (framework: string) =>
  framework === 'angular' ? 'http://127.0.0.1:4288/' : '/';

const queries = registryFrameworks.flatMap((framework) =>
  providers[framework].length
    ? providers[framework].flatMap((provider) =>
        basesFor(framework).map(
          (base) => `framework=${framework}&base=${base}&provider=${provider}`
        )
      )
    : basesFor(framework).map((base) => `framework=${framework}&base=${base}`)
);

for (const query of queries) {
  test(`${query} shares preferences and supports keyboard controls`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(
      `${fixture(new URLSearchParams(query).get('framework') ?? '')}?${query}`
    );
    await expect(page.locator('#state')).toHaveText('light/default');

    const appearance = page.getByRole('combobox', {
      name: 'Theme',
      exact: true,
    });

    await expect(appearance).toContainText('Light');
    await appearance.click();
    await page.getByRole('option', { name: 'Dark', exact: true }).click();
    await expect(page.locator('#state')).toHaveText('dark/default');
    await expect(page.locator('html')).toHaveClass(/dark/);

    const palette = page.getByRole('combobox', {
      name: 'Color theme',
      exact: true,
    });

    await palette.focus();
    await page.keyboard.press('Enter');
    const ocean = page.getByRole('option', { name: 'Ocean', exact: true });

    // ui-sdk keeps focus on the list and highlights with the arrow keys.
    if (query.includes('base=ui-sdk')) {
      await expect(ocean).toBeVisible();
      await page.keyboard.press('ArrowDown');
    } else await ocean.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#state')).toHaveText('dark/ocean');
    await expect(page.locator('html')).toHaveClass(/theme-ocean/);

    const light = page.getByRole('radio', { name: 'Light theme', exact: true });
    await light.check();
    await light.focus();
    await page.keyboard.press('ArrowRight');
    await expect(
      page.getByRole('radio', { name: 'Dark theme', exact: true })
    ).toBeChecked();
    await expect(page.locator('#state')).toHaveText('dark/ocean');

    const themeDisclosure = page.getByRole('button', {
      name: 'Inline theme: Dark',
      exact: true,
    });

    await themeDisclosure.focus();
    await page.keyboard.press('Enter');

    // ui-sdk names a radio group; the other bases name a fieldset.
    const choiceRole = query.includes('base=ui-sdk') ? 'radiogroup' : 'group';

    const themeChoices = page.getByRole(choiceRole, {
      name: 'Inline theme',
      exact: true,
    });

    await themeChoices
      .getByRole('radio', { name: 'Light', exact: true })
      .check();
    await expect(page.locator('#state')).toHaveText('light/ocean');
    await themeChoices
      .getByRole('radio', { name: 'Dark', exact: true })
      .check();
    await expect(
      page.getByRole('button', { name: 'Inline theme: Dark', exact: true })
    ).toHaveAttribute('aria-expanded', 'true');
    await page
      .getByRole('button', { name: 'Inline theme: Dark', exact: true })
      .click();
    await expect(themeChoices).toBeHidden();

    await page
      .getByRole('button', { name: 'Inline color theme: Ocean', exact: true })
      .click();

    const colorChoices = page.getByRole(choiceRole, {
      name: 'Inline color theme',
      exact: true,
    });

    await colorChoices
      .getByRole('radio', { name: 'Default', exact: true })
      .check();
    await expect(page.locator('#state')).toHaveText('dark/default');
    await colorChoices
      .getByRole('radio', { name: 'Ocean', exact: true })
      .check();
    await expect(page.locator('#state')).toHaveText('dark/ocean');
    await page.reload();
    await expect(page.locator('#state')).toHaveText('dark/ocean');
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('controls.png') });
  });
}

const frameworks = registryFrameworks.flatMap((framework) =>
  basesFor(framework).map((base) => ({ framework, base }))
);

for (const { framework, base } of frameworks) {
  test(`${framework} ${base} tactile toggle switches with Space and Enter`, async ({
    page,
  }) => {
    await page.goto(
      `${fixture(framework)}?framework=${framework}&base=${base}`
    );

    const tactile = page.getByRole('switch', {
      name: 'Dark theme',
      exact: true,
    });

    await expect(tactile).toBeEnabled();
    await expect(tactile).toHaveAttribute('aria-checked', 'false');
    await tactile.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#state')).toHaveText('dark/default');
    await expect(tactile).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Enter');
    await expect(page.locator('#state')).toHaveText('light/default');
    await expect(tactile).toHaveAttribute('aria-checked', 'false');
    await expect(tactile).toBeFocused();
    await tactile.click();
    await expect(page.locator('#state')).toHaveText('dark/default');
  });

  test(`${framework} ${base} moon toggle shows its area only during a change`, async ({
    page,
  }) => {
    await page.goto(
      `${fixture(framework)}?framework=${framework}&base=${base}`
    );

    const moon = page.getByRole('button', { name: 'Dark theme', exact: true });

    const area = moon.locator(':scope > span');

    const running = () =>
      moon.evaluate(
        (element) => element.getAnimations({ subtree: true }).length
      );

    await page.addStyleTag({
      content: `
        .bg-background { background: rgb(255, 255, 255); }
        .text-foreground { color: rgb(0, 0, 0); }
        .dark .bg-background { background: rgb(0, 0, 0); }
        .dark .text-foreground { color: rgb(255, 255, 255); }
      `,
    });

    await expect(moon).toBeEnabled();
    await expect(area).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(moon).toHaveAttribute('aria-pressed', 'false');
    await moon.click();
    await expect.poll(running, { intervals: [20] }).toBe(3);
    await expect(area).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(area).toHaveCSS('color', 'rgb(0, 0, 0)');
    await expect(page.locator('#state')).toHaveText('dark/default');
    await expect(moon).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(running).toBe(0);
    await expect(area).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(area).toHaveCSS('color', 'rgb(255, 255, 255)');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await moon.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#state')).toHaveText('light/default');
    await expect(moon).toHaveAttribute('aria-pressed', 'false');
    expect(await running()).toBe(0);
  });

  test(`${framework} ${base} moon toggle shows icons or its own content`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(
      `${fixture(framework)}?framework=${framework}&base=${base}`
    );

    const dot = page.getByRole('button', { name: 'Dark theme', exact: true });
    const icon = page.getByRole('button', { name: 'Icon moon', exact: true });

    const letter = page.getByRole('button', {
      name: 'Letter moon',
      exact: true,
    });

    await expect(icon).toBeEnabled();
    await expect(dot.locator('svg')).toHaveCount(0);
    await expect(icon.locator('svg.lucide-sun')).toHaveCount(1);
    await expect(letter).toHaveText('A');
    await expect(letter.locator('svg')).toHaveCount(0);

    await icon.click();
    await expect(page.locator('#state')).toHaveText('dark/default');
    await expect(icon.locator('svg.lucide-moon')).toHaveCount(1);
    await expect(icon.locator('svg.lucide-sun')).toHaveCount(0);
    await expect(letter).toHaveAttribute('aria-pressed', 'true');
    await expect(letter).toHaveText('A');
  });

  test(`${framework} ${base} select popup opens below its trigger inside the viewport`, async ({
    page,
  }) => {
    await page.goto(
      `${fixture(framework)}?framework=${framework}&base=${base}`
    );

    const trigger = page.getByRole('combobox', { name: 'Theme', exact: true });

    await expect(trigger).toBeEnabled();

    const anchor = (await trigger.boundingBox())!;

    await trigger.click();

    const listbox = page.getByRole('listbox');

    await expect(listbox).toBeVisible();

    const popup = (await listbox.boundingBox())!;
    const viewport = page.viewportSize()!;

    expect(popup.x).toBeGreaterThanOrEqual(0);
    expect(popup.y + popup.height).toBeLessThanOrEqual(viewport.height);
    expect(Math.abs(popup.x - anchor.x)).toBeLessThanOrEqual(1);
    expect(popup.y - (anchor.y + anchor.height)).toBeGreaterThanOrEqual(4);
    expect(popup.y - (anchor.y + anchor.height)).toBeLessThanOrEqual(8);

    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();
    await expect(
      page.getByRole('combobox', { name: 'Theme', exact: true })
    ).toBeFocused();
  });
}
