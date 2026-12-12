// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test('«Forgot your password?» abre la pantalla «Reset Password»', async ({
  loginPage,
  resetPasswordPage,
  page,
}) => {
  // 1. Abrir la pantalla de login y pulsar «Forgot your password?».
  await loginPage.goto();
  await loginPage.forgotPasswordLink.click();
  await expect(page).toHaveURL(resetPasswordPage.path);
  await expect(resetPasswordPage.resetPasswordTitleText).toBeVisible();
  await expect(resetPasswordPage.usernameInput).toBeVisible();
  await expect(resetPasswordPage.cancelButton).toBeVisible();
  await expect(resetPasswordPage.resetPasswordButton).toBeVisible();
  await expect(resetPasswordPage.instructionsText).toBeVisible();
});
