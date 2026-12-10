import { defineConfig } from '@playwright/test'

if (process.env.MARKETPLACE_E2E_READY !== '1') {
  throw new Error('Run scripts/test-e2e.ps1 to start the isolated E2E stack.')
}

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  use: {
    baseURL: 'http://127.0.0.1:5187',
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
})
