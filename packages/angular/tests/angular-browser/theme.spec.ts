import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    recordedFrames: string[];
  }
}

async function selectTheme(page: Page, label: string, value: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page
    .getByRole('option', {
      name: value[0]!.toUpperCase() + value.slice(1),
      exact: true,
    })
    .click();
}

async function recordAnimations(page: Page) {
  await page.addInitScript(() => {
    const frames: string[] = [];
    const animate = Element.prototype.animate;
    Object.defineProperty(window, 'recordedFrames', { value: frames });
    Element.prototype.animate = function (keyframes, options) {
      const clip =
        keyframes && !Array.isArray(keyframes) ? keyframes.clipPath : undefined;

      frames.push(String(Array.isArray(clip) ? clip[0] : clip));

      return animate.call(this, keyframes, options);
    };
  });
}

for (const [framework, url] of [
  ['Angular', 'http://127.0.0.1:4286/csr'],
  ['Angular SSR', 'http://127.0.0.1:4286'],
] as const) {
  test.describe(framework, () => {
    test('shares state, persists palettes, and follows system appearance', async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      // angular logs hydration mismatches as errors, and its dev build logs an info line
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type()))
          errors.push(message.text());
      });
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(url);
      await expect(
        page.getByRole('button', { name: 'Preview transition', exact: true })
      ).toBeEnabled();
      await selectTheme(page, 'Theme', 'dark');
      await expect(page.locator('html')).toHaveClass(/dark/);

      const initialPrimary = await page
        .locator('html')
        .evaluate((root) =>
          getComputedStyle(root).getPropertyValue('--primary')
        );

      await page.getByRole('button', { name: 'Caffeine', exact: true }).click();
      await expect
        .poll(() =>
          page
            .locator('html')
            .evaluate((root) =>
              getComputedStyle(root).getPropertyValue('--primary')
            )
        )
        .not.toBe(initialPrimary);
      await expect(page.locator('html')).toHaveClass(/theme-caffeine/);
      await expect(page.getByLabel('Color theme', { exact: true })).toHaveText(
        'Caffeine'
      );
      await expect(
        page.getByRole('button', { name: 'Caffeine', exact: true })
      ).toHaveAttribute('aria-pressed', 'true');
      await page.reload();
      await expect(page.locator('html')).toHaveClass(/dark/);
      await expect(page.getByLabel('Color theme', { exact: true })).toHaveText(
        'Caffeine'
      );
      await selectTheme(page, 'Theme', 'system');
      await expect(page.locator('html')).not.toHaveClass(/dark/);
      await page.emulateMedia({ colorScheme: 'dark' });
      await expect(page.locator('html')).toHaveClass(/dark/);
      await expect(page.locator('html')).not.toHaveAttribute(
        'data-ui-theme-transition'
      );
      await page.screenshot({
        path: testInfo.outputPath(
          `${framework.toLowerCase().replace(' ', '-')}-dark.png`
        ),
        fullPage: true,
      });
      expect(errors).toEqual([]);
    });

    test('animates all effects in both directions and cleans interrupted transitions', async ({
      page,
    }, testInfo) => {
      test.setTimeout(90_000);
      await page.goto(url);
      await selectTheme(page, 'Theme', 'light');

      const preview = page.getByRole('button', {
        name: 'Preview transition',
        exact: true,
      });

      for (const effect of [
        'circle',
        'blur-circle',
        'slide',
        'clip-path',
        'polygon-gradient',
        'triangle',
        'svg-logo',
      ]) {
        await page
          .getByLabel('Transition style', { exact: true })
          .selectOption(effect);

        for (const mode of ['dark', 'light']) {
          await preview.click();

          if (await page.evaluate(() => 'startViewTransition' in document)) {
            await expect(page.locator('html')).toHaveAttribute(
              'data-ui-theme-transition',
              ''
            );

            if (effect === 'svg-logo')
              await expect(page.locator('[data-ui-theme-logo]')).toHaveCount(1);

            if (effect === 'circle')
              await page.screenshot({
                path: testInfo.outputPath(
                  `${framework.replace(' ', '-')}-${mode}-transition.png`
                ),
                animations: 'allow',
              });
          }

          await expect(page.getByLabel('Theme', { exact: true })).toHaveText(
            mode[0]!.toUpperCase() + mode.slice(1)
          );
          await expect(page.locator('html')).not.toHaveAttribute(
            'data-ui-theme-transition'
          );
        }
      }

      await preview.evaluate((button) => {
        for (let index = 0; index < 5; index++)
          if (button instanceof HTMLButtonElement) button.click();
      });
      await expect(page.getByLabel('Theme', { exact: true })).toHaveText(
        'Dark'
      );
      await expect(page.locator('html')).not.toHaveAttribute(
        'data-ui-theme-transition'
      );
      await expect(page.locator('[data-ui-theme-logo]')).toHaveCount(0);
    });

    test('starts the circle at the clicked control in viewport pixels', async ({
      page,
    }) => {
      await recordAnimations(page);
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(url);
      await page.evaluate(() => window.scrollTo(0, 0));

      const preview = page.getByRole('button', {
        name: 'Preview transition',
        exact: true,
      });

      await expect(preview).toBeEnabled();

      const origin = await preview.evaluate((element) => {
        const rect = element.getBoundingClientRect();

        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      });

      test.skip(
        !(await page.evaluate(() => 'startViewTransition' in document)),
        'the browser has no view transitions'
      );
      await preview.click();
      await expect
        .poll(() => page.evaluate(() => window.recordedFrames.length))
        .toBeGreaterThan(0);

      const clip = await page.evaluate(() => window.recordedFrames[0]!);

      const coords = clip.match(/^circle\(0% at ([\d.e+-]+)% ([\d.e+-]+)%\)$/)!;

      const viewport = await page.evaluate(() => ({
        width: window.innerWidth,
        height: window.innerHeight,
      }));

      expect((Number(coords[1]) / 100) * viewport.width).toBeCloseTo(
        origin.x,
        3
      );
      expect((Number(coords[2]) / 100) * viewport.height).toBeCloseTo(
        origin.y,
        3
      );
      await expect(page.locator('html')).not.toHaveAttribute(
        'data-ui-theme-transition'
      );
    });

    test('respects reduced motion with the native transition API available', async ({
      page,
    }) => {
      await page.emulateMedia({
        reducedMotion: 'reduce',
        colorScheme: 'light',
      });
      await page.goto(url);

      const preview = page.getByRole('button', {
        name: 'Preview transition',
        exact: true,
      });

      await expect(preview).toBeEnabled();
      await preview.click();
      await expect(page.getByLabel('Theme', { exact: true })).toHaveText(
        'Dark'
      );
      await expect(page.locator('html')).not.toHaveAttribute(
        'data-ui-theme-transition'
      );
      await page.getByRole('button', { name: 'Mocha', exact: true }).click();
      await expect(page.getByLabel('Color theme', { exact: true })).toHaveText(
        'Mocha'
      );
      await expect(page.locator('html')).not.toHaveAttribute(
        'data-ui-theme-transition'
      );
    });

    test('supports keyboard, reduced motion, unavailable transitions, and blocked storage', async ({
      page,
    }) => {
      await page.emulateMedia({
        reducedMotion: 'reduce',
        colorScheme: 'light',
      });
      await page.addInitScript(() => {
        Object.defineProperty(Document.prototype, 'startViewTransition', {
          value: undefined,
          configurable: true,
        });
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new DOMException('Blocked', 'SecurityError');
          },
        });
      });
      await page.goto(url);

      const preview = page.getByRole('button', {
        name: 'Preview transition',
        exact: true,
      });

      await expect(preview).toBeEnabled();
      await preview.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('html')).toHaveClass(/dark/);
      await expect(page.locator('html')).not.toHaveAttribute(
        'data-ui-theme-transition'
      );
      await selectTheme(page, 'Color theme', 'mocha');
      await expect(page.locator('html')).toHaveClass(/theme-mocha/);
    });
  });
}

for (const singleton of [false, true]) {
  test(`Angular respects configured appearance choices (${singleton ? 'singleton' : 'subset'})`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(
      `http://127.0.0.1:4286/subset${singleton ? '?singleton' : ''}`
    );
    await expect(page.getByRole('combobox')).toHaveText('Light');
    await page.getByRole('combobox').click();
    await expect(
      page.getByRole('option', { name: 'Light', exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole('option', { name: 'Dark', exact: true })
    ).toHaveCount(0);
    await expect(
      page.getByRole('option', { name: 'System', exact: true })
    ).toHaveCount(singleton ? 0 : 1);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Toggle', exact: true }).click();
    await expect(page.locator('output')).toHaveText(
      singleton ? 'light' : 'system'
    );

    if (!singleton) {
      await page.getByRole('button', { name: 'Toggle', exact: true }).click();
      await expect(page.locator('output')).toHaveText('light');
    }

    expect(errors).toEqual([]);
  });
}

test('Angular SSR renders the cookie choice, hydrates without errors, and uses the CSP nonce', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      errors.push(message.text());
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.context().addCookies([
    { name: 'theme', value: 'dark', url: 'http://127.0.0.1:4286' },
    { name: 'color-theme', value: 'mocha', url: 'http://127.0.0.1:4286' },
  ]);
  // record the root class when <body> starts, before any app script runs
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      observer.disconnect();
      document.documentElement.dataset.firstPaintClass =
        document.documentElement.className;
    });

    observer.observe(document, { childList: true, subtree: true });
  });

  const response = await page.goto('http://127.0.0.1:4286');
  const policy = response!.headers()['content-security-policy'] ?? '';
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  const html = await response!.text();

  expect(nonce).toBeTruthy();
  expect(html).toContain(`<script nonce="${nonce}">(function(){`);
  expect(html).toMatch(/<html class="dark theme-mocha"/);
  expect(html).toMatch(/aria-label="Theme"[^>]*>\s*Dark\s*</);
  await expect(page.locator('html')).toHaveAttribute(
    'data-first-paint-class',
    /\bdark\b.*\btheme-mocha\b/
  );
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByLabel('Theme', { exact: true })).toHaveText('Dark');
  await page.getByRole('button', { name: 'Caffeine', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/theme-caffeine/);
  expect(errors).toEqual([]);
});

test('Angular SSR isolates server requests and rejects invalid cookie values', async ({
  request,
}) => {
  const results = await Promise.all([
    request.get('http://127.0.0.1:4286', {
      headers: { cookie: 'theme=dark; color-theme=mocha' },
    }),
    request.get('http://127.0.0.1:4286', {
      headers: { cookie: 'theme=light; color-theme=caffeine' },
    }),
  ]);

  const dark = await results[0].text();
  const light = await results[1].text();
  expect(dark).toMatch(/<html class="dark theme-mocha"/);
  expect(light).toMatch(/<html class="theme-caffeine"/);

  const invalid = await request.get('http://127.0.0.1:4286', {
    headers: { cookie: 'theme=invalid; color-theme=invalid' },
  });

  expect(await invalid.text()).not.toContain('theme-invalid');
});
