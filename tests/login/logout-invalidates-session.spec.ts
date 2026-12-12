// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';
import { getCredentials } from '@utils/credentials';

test.use({ storageState: { cookies: [], origins: [] } });

test('Tras «Logout» la sesión deja de ser válida', async ({
  loginPage,
  dashboardPage,
  page,
  context,
}) => {
  const { user, pass } = getCredentials();

  // 1. Iniciar sesión con `getCredentials()` en un contexto propio y, con el Dashboard visible, guardar las cookies de esa sesión.
  await loginPage.goto();
  await loginPage.login(user, pass);
  await expect(dashboardPage.dashboardTitleText).toBeVisible();
  const sessionCookies = await context.cookies();
  expect(sessionCookies.map((cookie) => cookie.name)).toContain('orangehrm');

  // 2. Abrir el menú de usuario (imagen «profile picture» de la cabecera) y elegir «Logout».
  await dashboardPage.logout();
  await expect(page).toHaveURL(loginPage.path);
  await expect(loginPage.loginButton).toBeVisible();

  // 3. Restaurar en el navegador las cookies guardadas antes del logout y abrir `/web/index.php/dashboard/index`.
  await context.clearCookies();
  await context.addCookies(sessionCookies);
  await dashboardPage.goto();
  await expect(page).toHaveURL(loginPage.path);
  await expect(loginPage.loginButton).toBeVisible();
  await expect(dashboardPage.dashboardTitleText).toBeHidden();
});
