import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${process.env.E2E_PORT ?? 5173}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Opt in with E2E_FIREFOX=1; CI installs Chromium only.
    ...(process.env.E2E_FIREFOX ? [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }] : []),
  ],
  webServer: {
    command: `npm run dev -- --port ${process.env.E2E_PORT ?? 5173} --strictPort`,
    url: `http://localhost:${process.env.E2E_PORT ?? 5173}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})