import { test, expect } from '@fixtures/hooks-fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Enlace «Forgot your password?»', () => {
  test(
    '«Forgot your password?» abre la pantalla «Reset Password»',
    { annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, resetPasswordPage, page }) => {
      await test.step('Abrir la pantalla de login y pulsar «Forgot your password?».', async () => {
        await loginPage.goto();
        await loginPage.forgotPasswordLink.click();
        await expect(page).toHaveURL(resetPasswordPage.path);
        await expect(resetPasswordPage.resetPasswordTitleText).toBeVisible();
        await expect(resetPasswordPage.usernameInput).toBeVisible();
        await expect(resetPasswordPage.cancelButton).toBeVisible();
        await expect(resetPasswordPage.resetPasswordButton).toBeVisible();
        await expect(resetPasswordPage.instructionsText).toBeVisible();
      });
    }
  );
});
