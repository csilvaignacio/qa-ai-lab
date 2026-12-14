import { test, expect } from '@fixtures/hooks-fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Acceso desde la pantalla de login', () => {
  test(
    'Enviar el formulario vacío marca ambos campos como «Required»',
    { annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, page }) => {
      await test.step('Abrir la pantalla de login y pulsar «Login» sin completar nada.', async () => {
        await loginPage.goto();
        await loginPage.loginButton.click();
        await expect(loginPage.requiredMessageText).toHaveCount(2);
        await expect(page).toHaveURL(loginPage.path);
        await expect(loginPage.invalidCredentialsMessageText).toBeHidden();
      });
    }
  );
});
