// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test('Abrir el Dashboard sin sesión redirige al login', async ({
  dashboardPage,
  loginPage,
  page,
}) => {
  // 1. Navegar directamente a `/web/index.php/dashboard/index`.
  await dashboardPage.goto();
  await expect(page).toHaveURL(loginPage.path);
  await expect(loginPage.loginButton).toBeVisible();
  await expect(dashboardPage.dashboardTitleText).toBeHidden();
});
