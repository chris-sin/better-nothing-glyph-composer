import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4317);

/**
 * Browser tests run against the production build, so they cover what actually ships
 * (Tailwind output, chunking, minification) and not just the dev server.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  timeout: 45_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.002 }
  },
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure'
  },
  webServer: {
    command: `bun run build && bun run preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
    timeout: 120_000
  }
});
