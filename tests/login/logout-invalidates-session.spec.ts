import { test, expect } from '@fixtures/hooks-fixture';
import { getCredentials } from '@utils/credentials';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Cierre de sesión', () => {
  test(
    'Tras «Logout» la sesión deja de ser válida',
    { tag: '@smoke', annotation: { type: 'spec', description: 'specs/login.plan.md' } },
    async ({ loginPage, dashboardPage, page, context }) => {
      const { user, pass } = getCredentials();

      const sessionCookies =
        await test.step('Iniciar sesión con getCredentials() en un contexto propio y, con el Dashboard visible, guardar las cookies de esa sesión.', async () => {
          await loginPage.goto();
          await loginPage.login(user, pass);
          await expect(dashboardPage.dashboardTitleText).toBeVisible();
          const cookies = await context.cookies();
          expect(cookies.map((cookie) => cookie.name)).toContain('orangehrm');
          return cookies;
        });

      await test.step('Abrir el menú de usuario (imagen «profile picture» de la cabecera) y elegir «Logout».', async () => {
        await dashboardPage.logout();
        await expect(page).toHaveURL(loginPage.path);
        await expect(loginPage.loginButton).toBeVisible();
      });

      await test.step('Restaurar en el navegador las cookies guardadas antes del logout y abrir /web/index.php/dashboard/index.', async () => {
        await context.clearCookies();
        await context.addCookies(sessionCookies);
        await dashboardPage.goto();
        await expect(page).toHaveURL(loginPage.path);
        await expect(loginPage.loginButton).toBeVisible();
        await expect(dashboardPage.dashboardTitleText).toBeHidden();
      });
    }
  );
});
