import { defineConfig, devices } from '@playwright/test'
// Needs a local Supabase (npm run db:start) and a build (npm run build). Never point this at real data.
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, workers: process.env.CI ? 1 : 3, retries: 0, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:3000', trace: 'retain-on-failure' },
  webServer: { command: 'npm run start', url: 'http://127.0.0.1:3000/robots.txt', reuseExistingServer: true, timeout: 60_000 },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }],
})
