import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // The route contract runs axe against full legacy pages; allow the browser
  // enough time for that DOM walk on shared or throttled CI runners.
  timeout: 60_000,
  fullyParallel: true,
  // CI job pods get 1.5 CPU, so more than 2 workers adds no throughput, only
  // memory: the Record Room overlay routes run one after another, and 4
  // renderers holding ~11k-element pages under axe at once OOMKilled site:test
  // on the 5Gi MR runner (Ravonics/Ravonics-Website#17).
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:8789',
    // Record a trace only when a test is retried. retain-on-failure records
    // every test, including snapshots of the largest pages, to keep a few.
    trace: 'on-first-retry',
    ...devices['Desktop Chrome']
  },
  webServer: {
    command: 'npm run build && python3 -m http.server 8789 --directory build/site',
    url: 'http://127.0.0.1:8789',
    // Always start the server from the artifact built by this test run. A
    // reused process can serve stale bytes and make a green test misleading.
    reuseExistingServer: false,
    timeout: 600_000
  }
});
