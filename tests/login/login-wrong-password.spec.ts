import { test, expect } from '@fixtures/hooks-fixture';
import { getCredentials } from '@utils/credentials';
import user from '@data/login/user.json';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test(
    'Usuario válido con contraseña incorrecta muestra «Invalid credentials»',
    { tag: '@regression', annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, dashboardPage, page }) => {
      const { user: validUserName } = getCredentials();

      await test.step('Abrir la pantalla de login.', async () => {
        await loginPage.goto();
        await expect(loginPage.loginButton).toBeVisible();
      });

      await test.step('Completar «Username» con el usuario de getCredentials() y «Password» con user.invalid.password, y pulsar «Login».', async () => {
        await loginPage.login(validUserName, user.invalid.password);
        await expect(loginPage.invalidCredentialsMessageText).toBeVisible();
        await expect(page).toHaveURL(loginPage.path);
        await expect(dashboardPage.dashboardTitleText).toBeHidden();
      });
    }
  );
});
