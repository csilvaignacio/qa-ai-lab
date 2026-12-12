// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';
import user from '@data/login/user.json';

test.use({ storageState: { cookies: [], origins: [] } });

test('«Username» con solo espacios se trata como vacío', async ({ loginPage, page }) => {
  // 1. Abrir la pantalla de login.
  await loginPage.goto();
  await expect(loginPage.loginButton).toBeVisible();

  // 2. Completar «Username» con `user.invalid.whitespaceUserName` y «Password» con `user.invalid.password`, y pulsar «Login».
  await loginPage.login(user.invalid.whitespaceUserName, user.invalid.password);
  await expect(loginPage.requiredMessageText).toHaveCount(1);
  await expect(loginPage.invalidCredentialsMessageText).toBeHidden();
  await expect(page).toHaveURL(loginPage.path);
});
