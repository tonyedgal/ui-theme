import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/solid-browser',
  fullyParallel: true,
  workers: 3,
  outputDir: 'tests/solid-browser/test-results',
  reporter: [
    ['list'],
    [
      'html',
      { open: 'never', outputFolder: 'tests/solid-browser/playwright-report' },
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
        'pnpm exec vite tests/solid-browser/fixtures/solid --config tests/solid-browser/fixtures/solid/vite.config.ts --host 127.0.0.1 --port 4284 --strictPort',
      url: 'http://127.0.0.1:4284',
      reuseExistingServer: false,
    },
    {
      command: 'node tests/solid-browser/fixtures/solid-ssr/server.mjs 4285',
      url: 'http://127.0.0.1:4285',
      reuseExistingServer: false,
    },
  ],
});
