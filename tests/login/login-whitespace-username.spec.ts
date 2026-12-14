import { test, expect } from '@fixtures/hooks-fixture';
import user from '@data/login/user.json';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Acceso desde la pantalla de login', () => {
  test(
    '«Username» con solo espacios se trata como vacío',
    { annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, page }) => {
      await test.step('Abrir la pantalla de login.', async () => {
        await loginPage.goto();
        await expect(loginPage.loginButton).toBeVisible();
      });

      await test.step('Completar «Username» con user.invalid.whitespaceUserName y «Password» con user.invalid.password, y pulsar «Login».', async () => {
        await loginPage.login(user.invalid.whitespaceUserName, user.invalid.password);
        await expect(loginPage.requiredMessageText).toHaveCount(1);
        await expect(loginPage.invalidCredentialsMessageText).toBeHidden();
        await expect(page).toHaveURL(loginPage.path);
      });
    }
  );
});
