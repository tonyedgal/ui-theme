import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/svelte-browser',
  fullyParallel: true,
  workers: 3,
  outputDir: 'tests/svelte-browser/test-results',
  reporter: [
    ['list'],
    [
      'html',
      { open: 'never', outputFolder: 'tests/svelte-browser/playwright-report' },
    ],
  ],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        deviceScaleFactor: 2,
        channel: process.env.PLAYWRIGHT_CHANNEL,
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: [
    {
      command:
        'pnpm exec vite tests/svelte-browser/fixtures/svelte --config tests/svelte-browser/fixtures/svelte/vite.config.ts --host 127.0.0.1 --port 4282 --strictPort',
      url: 'http://127.0.0.1:4282',
      reuseExistingServer: false,
    },
    {
      command:
        'pnpm exec vite build && pnpm exec vite preview --host 127.0.0.1 --port 4283 --strictPort',
      cwd: 'tests/svelte-browser/fixtures/sveltekit',
      url: 'http://127.0.0.1:4283',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
