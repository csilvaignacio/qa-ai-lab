// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';
import { getCredentials } from '@utils/credentials';

test.use({ storageState: { cookies: [], origins: [] } });

test('Acceso con credenciales válidas lleva al Dashboard', async ({
  loginPage,
  dashboardPage,
  page,
}) => {
  const { user, pass } = getCredentials();

  // 1. Abrir la pantalla de login.
  await loginPage.goto();
  await expect(loginPage.loginTitleText).toBeVisible();
  await expect(loginPage.usernameInput).toBeVisible();
  await expect(loginPage.passwordInput).toBeVisible();

  // 2. Completar «Username» y «Password» con `getCredentials()` y pulsar «Login».
  await loginPage.login(user, pass);
  await expect(page).toHaveURL(dashboardPage.path);
  await expect(dashboardPage.dashboardTitleText).toBeVisible();
});
