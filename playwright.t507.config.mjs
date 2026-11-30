import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './scripts/browser-test',
  testMatch: /t507-.*\.spec\.mjs/,
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: 'list',
  timeout: 90000,
  use: {
    baseURL: 'http://127.0.0.1:4175',
    trace: 'off',
    launchOptions: {
      executablePath: '/usr/bin/google-chrome-stable',
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
  },
});
