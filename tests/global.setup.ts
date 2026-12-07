import { test, expect } from '@fixtures/hooks-fixture';

function getCredentials(): { user: string; pass: string } {
  const user = process.env.USER_NAME;
  const pass = process.env.PASSWORD;

  if (!user || !pass) {
    throw new Error(
      'Faltan USER_NAME o PASSWORD. Copia env-files/.env.example a env-files/.env o configúralos en tu CI.'
    );
  }

  return { user, pass };
}

/**
 * Proyecto 'Setup': Inicia sesión una única vez antes de la suite,
 * valida carga del Dashboard y guarda la sesión en './playwright/.auth/auth.json'.
 */
test('Global Setup para Auto Login', async ({ page, loginPage, dashboardPage }) => {
  const { user, pass } = getCredentials();

  await loginPage.goto();
  await loginPage.login(user, pass);

  await page.waitForURL('/web/index.php/dashboard/index');
  await expect(dashboardPage.dashboardTitleText).toHaveText('Dashboard');

  await page.context().storageState({
    path: './playwright/.auth/auth.json',
  });
});