/**
 * Playwright config for the WebKit smoke tests (docs/WEBKIT_SMOKE_TESTS.md).
 *
 * WHY WEBKIT ONLY. The iOS app will be a Capacitor shell, i.e. WKWebView, i.e. WebKit
 * (CLAUDE.md § "Target Platforms"). Day-to-day development happens in Chromium, so
 * WebKit is the engine nobody looks at by default. These tests exist to catch a
 * WebKit-only break in the few flows every learner touches. Chromium is not a project
 * here on purpose.
 *
 * Runs ONLY on request: `npm run test:webkit`. It is not part of `npm test` (root
 * vitest only discovers `src/**\/*.test.{ts,tsx}` — vite.config.ts → test.include — so
 * e2e/ is never picked up there).
 *
 * NO webServer BLOCK. The dev app is already running in Docker (cow-frontend on :3000,
 * cow-backend on :5000). e2e/webkit/global-setup.ts checks it is reachable and fails
 * the whole run with one clear message if it is not, instead of every test timing out.
 * Point at another host with E2E_BASE_URL.
 */
import { defineConfig, devices } from '@playwright/test';

export const E2E_BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './e2e/webkit',
  globalSetup: './e2e/webkit/global-setup.ts',
  // The flows log in as the same shared test user and mark real cards: run them one
  // at a time so they never race each other on that account.
  fullyParallel: false,
  workers: 1,
  // The dev server is Vite in Docker with polling file watch: the first cold page load
  // compiles modules on demand and can take a while.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: E2E_BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'webkit-iphone',
      // Playwright's iPhone descriptor: WebKit, a 393×659 viewport at DPR 3, touch on,
      // and an iOS Safari user agent — the closest headless stand-in for WKWebView.
      use: { ...devices['iPhone 15'] },
    },
  ],
});
