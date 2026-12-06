import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({
  path: process.env.ENV_NAME
    ? `./env-files/.env.${process.env.ENV_NAME}`
    : `./env-files/.env.demo`,
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 90000,
  expect: {
    timeout: 30000,
  },
  // Importante: 'never' en CI evita que el pipeline quede colgado esperando cerrar el navegador
  reporter: [['html', { open: process.env.CI ? 'never' : 'always' }]],
  use: {
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'Setup',
      testMatch: 'global.setup.ts',
    },
    {
      name: 'chromium',
      dependencies: ['Setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: './playwright/.auth/auth.json',
      },
    },
    // {
    //   name: 'firefox',
    //   dependencies: ['Setup'],
    //   use: {
    //     ...devices['Desktop Firefox'],
    //     storageState: './playwright/.auth/auth.json',
    //   },
    // },
    // {
    //   name: 'webkit',
    //   dependencies: ['Setup'],
    //   use: {
    //     ...devices['Desktop Safari'],
    //     storageState: './playwright/.auth/auth.json',
    //   },
    // },
  ],
});