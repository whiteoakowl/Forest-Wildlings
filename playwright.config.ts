import { defineConfig, devices } from '@playwright/test'
// Needs a local Supabase (npm run db:start) and a build (npm run build). Never point this at real data.
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, workers: process.env.CI ? 1 : 3, retries: 0, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:3000', trace: 'retain-on-failure' },
  webServer: { command: 'npm run start', url: 'http://127.0.0.1:3000/robots.txt', reuseExistingServer: true, timeout: 60_000 },
  projects: process.env.ALL_BROWSERS
    ? [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }, { name: 'safari', use: { ...devices['Desktop Safari'] } }, { name: 'iphone', use: { ...devices['iPhone 15'] } }, { name: 'android', use: { ...devices['Pixel 7'] } }]
    : [{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }],
})
