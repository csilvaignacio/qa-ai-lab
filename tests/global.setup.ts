import { test, expect } from '@fixtures/hooks-fixture';
import { getCredentials } from '@utils/credentials';

/**
 * Proyecto 'Setup': Inicia sesión una única vez antes de la suite,
 * valida carga del Dashboard y guarda la sesión en './playwright/.auth/auth.json'.
 */
test('Global Setup para Auto Login', async ({ page, loginPage, dashboardPage }) => {
  const { user, pass } = getCredentials();

  await loginPage.goto();
  await loginPage.login(user, pass);

  await expect(page).toHaveURL('/web/index.php/dashboard/index');
  await expect(dashboardPage.dashboardTitleText).toHaveText('Dashboard');

  await page.context().storageState({
    path: './playwright/.auth/auth.json',
  });
});
