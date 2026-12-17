import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/angular-browser',
  fullyParallel: true,
  workers: 3,
  outputDir: 'tests/angular-browser/test-results',
  reporter: [
    ['list'],
    [
      'html',
      {
        open: 'never',
        outputFolder: 'tests/angular-browser/playwright-report',
      },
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
      command: 'pnpm exec ng build && node dist/server/server.mjs',
      cwd: 'tests/angular-browser/fixture',
      env: { PORT: '4286' },
      url: 'http://127.0.0.1:4286',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
