import { defineConfig, devices } from '@playwright/test'
import * as dotenv from 'dotenv'

// Load env vars for tests (so we can detect TAVILY_API_KEY, etc.)
dotenv.config({ path: '.env.local' })

export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  retries: 0,
  workers: 1,
  use: {
    headless: false,
    trace: 'retain-on-failure',
    baseURL: 'http://localhost:3000',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev -- -p 3000',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
