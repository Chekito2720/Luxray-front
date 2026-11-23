import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? undefined : 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4201',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    // Levantar el dev server de Angular en el puerto 4201 (el 4200 lo usa nginx en este entorno).
    command: 'npm run start -- --port 4201 --host 0.0.0.0',
    url: 'http://localhost:4201',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
