import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

/**
 * Carga dinámica de variables de entorno según ENV_NAME.
 * En CI no sobrescribe las variables inyectadas por el pipeline (GitHub Secrets / Azure DevOps).
 * En local el .env gana, para que una variable vieja del sistema no lo tape sin aviso.
 */
dotenv.config({
  path: process.env.ENV_NAME ? `./env-files/.env.${process.env.ENV_NAME}` : `./env-files/.env`,
  override: !process.env.CI,
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 60000,
  expect: {
    timeout: 15000,
  },
  // En CI nunca abrimos servidor interactivo para no bloquear el pipeline; en local abre automático
  // y sumamos 'list': el log enmascara los secretos, así que se puede leer sin descargar el reporte
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }]]
    : [['html', { open: 'always' }]],
  use: {
    baseURL: process.env.BASE_URL,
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
