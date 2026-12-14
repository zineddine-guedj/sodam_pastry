import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:8790',
    locale: 'en-GB',
    timezoneId: 'Africa/Algiers',
    screenshot: 'only-on-failure'
  },
  webServer: { command: 'npm run build && node tools/serve.ts', url: 'http://127.0.0.1:8790', reuseExistingServer: true },
  // WebKit is the engine of Safari. It is close to a real iPhone, but does not replace one.
  projects: [
    { name: 'Chrome', use: { ...devices['Desktop Chrome'] } },
    { name: 'Safari', use: { ...devices['Desktop Safari'] } },
    { name: 'iPhone', use: { ...devices['iPhone 15'] } },
    { name: 'Android', use: { ...devices['Pixel 7'] } }
  ]
});
