import { expect, test, type Page } from '@playwright/test';

async function selectVersion(page: Page, label: string) {
  await page.getByRole('combobox', { name: 'Docs version' }).click();
  await page.getByRole('option', { name: label }).click();
}

test('the 2.3 docs show the uitheme-web content, a banner, and no index', async ({
  page,
}) => {
  await page.goto('/docs/v2.3/installation');

  await expect(page.getByRole('note')).toContainText('uitheme-cli');
  await expect(page.locator('main')).toContainText("from 'uitheme-web/react'");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/
  );

  // a link to a page that exists in 2.3 stays in the 2.3 docs
  await expect(
    page.getByRole('link', { name: 'Follow the React guide' })
  ).toHaveAttribute('href', '/docs/v2.3/guides/react');
  await expect(
    page.locator('#nd-sidebar').getByRole('link', { name: 'Installation' })
  ).toHaveAttribute('href', '/docs/v2.3/installation');
});

test('the version select keeps the page when it exists in the other version', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/docs/installation');

  await expect(
    page.getByRole('combobox', { name: 'Docs version' })
  ).toContainText('Latest');
  await selectVersion(page, 'uitheme-web 2.3');
  await expect(page).toHaveURL(/\/docs\/v2\.3\/installation$/);

  await selectVersion(page, 'Latest');
  await expect(page).toHaveURL(/\/docs\/installation$/);

  // a page without a 2.3 version opens the 2.3 docs home
  await page.goto('/docs/guides/svelte');
  await selectVersion(page, 'uitheme-web 2.3');
  await expect(page).toHaveURL(/\/docs\/v2\.3$/);
});

test('the mobile menu has the version select', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/v2.3/cli');

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await selectVersion(page, 'Latest');
  await expect(page).toHaveURL(/\/docs\/cli$/);
});
