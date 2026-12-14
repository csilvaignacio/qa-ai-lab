import { test, expect } from '@fixtures/hooks-fixture';
import { getCredentials } from '@utils/credentials';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Acceso desde la pantalla de login', () => {
  test(
    'Acceso con credenciales válidas lleva al Dashboard',
    { tag: '@smoke', annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, dashboardPage, page }) => {
      const { user, pass } = getCredentials();

      await test.step('Abrir la pantalla de login.', async () => {
        await loginPage.goto();
        await expect(loginPage.loginTitleText).toBeVisible();
        await expect(loginPage.usernameInput).toBeVisible();
        await expect(loginPage.passwordInput).toBeVisible();
      });

      await test.step('Completar «Username» y «Password» con getCredentials() y pulsar «Login».', async () => {
        await loginPage.login(user, pass);
        await expect(page).toHaveURL(dashboardPage.path);
        await expect(dashboardPage.dashboardTitleText).toBeVisible();
      });
    }
  );
});
