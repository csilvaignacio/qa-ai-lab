// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Protección de rutas internas', () => {
  test('Abrir el Dashboard sin sesión redirige al login', async ({
    dashboardPage,
    loginPage,
    page,
  }) => {
    await test.step('Navegar directamente a /web/index.php/dashboard/index.', async () => {
      await dashboardPage.goto();
      await expect(page).toHaveURL(loginPage.path);
      await expect(loginPage.loginButton).toBeVisible();
      await expect(dashboardPage.dashboardTitleText).toBeHidden();
    });
  });
});
