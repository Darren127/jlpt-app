import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e', fullyParallel: true, workers: 3, reporter: 'line', timeout: 120_000,
  use: { baseURL: 'http://localhost:4173/', viewport: { width: 390, height: 844 }, launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'], ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM }) } },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
})
