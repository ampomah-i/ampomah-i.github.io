import { defineConfig } from '@playwright/test';

process.env.ASTRO_TELEMETRY_DISABLED = '1';
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  // Frame budgets require an uncontended browser, including across projects.
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4321', channel: 'chrome', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 1024, height: 768 }, hasTouch: true } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: [
    { command: 'npm run preview -- --host 127.0.0.1 --ignore-lock', url: 'http://127.0.0.1:4321', reuseExistingServer: false },
    { command: 'npx astro build --config tests/fixtures/astro.config.mjs && npx astro preview --config tests/fixtures/astro.config.mjs --host 127.0.0.1 --port 4322 --ignore-lock', url: 'http://127.0.0.1:4322', reuseExistingServer: false },
  ],
});
