import { defineConfig } from '@playwright/test'

/** Runs against the local app: start it first with "npm start" */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5173', channel: 'chrome', headless: true },
})
