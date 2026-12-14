import { test, expect } from '@fixtures/hooks-fixture';
import user from '@data/login/user.json';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Acceso desde la pantalla de login', () => {
  test(
    'Credenciales inexistentes muestran «Invalid credentials»',
    { tag: '@regression', annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, dashboardPage, page }) => {
      await test.step('Abrir la pantalla de login.', async () => {
        await loginPage.goto();
        await expect(loginPage.loginButton).toBeVisible();
      });

      await test.step('Completar «Username» con user.invalid.userName y «Password» con user.invalid.password, y pulsar «Login».', async () => {
        await loginPage.login(user.invalid.userName, user.invalid.password);
        await expect(loginPage.invalidCredentialsMessageText).toBeVisible();
        await expect(page).toHaveURL(loginPage.path);
        await expect(dashboardPage.dashboardTitleText).toBeHidden();
      });
    }
  );
});
