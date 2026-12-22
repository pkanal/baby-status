import { defineConfig } from '@playwright/test'
import { supabaseUrl } from './e2e/harness'

// A port of its own, so a `vite preview` that is already open never clashes.
const port = 4174

// Every wait has a short limit, so a stuck step fails fast with a message instead of hanging.
// scripts/check-e2e.mjs also checks the time of the whole run and of each test.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  forbidOnly: process.env.CI !== undefined,
  retries: 0,
  timeout: 10_000,
  globalTimeout: 120_000,
  expect: { timeout: 3_000 },
  // Never the html reporter: it waits for Ctrl+C after a failure, and an agent cannot press it.
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    actionTimeout: 3_000,
    navigationTimeout: 5_000,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    // page.route() misses calls that pass through a service worker, so a test that checks the worker turns it on with test.use().
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'light', use: { colorScheme: 'light' } },
    { name: 'dark', use: { colorScheme: 'dark' } },
  ],
  // The built site, not the dev server: the dev server compiles each file on the first visit.
  webServer: {
    command: `npx vite build --outDir dist-e2e --emptyOutDir --logLevel error && npx vite preview --outDir dist-e2e --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
    timeout: 30_000,
    env: { VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_PUBLISHABLE_KEY: 'e2e-key', VITE_HONEYCOMB_WEB_KEY: '' },
  },
})
