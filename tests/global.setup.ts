import { test, expect } from '@fixtures/hokks-fixture';

test('Global Setup para Auto Login', async ({ page, loginPage, dashboardPage }) => {
  const user = process.env.USER_NAME;
  const pass = process.env.PASSWORD;

  if (!user || !pass) {
    throw new Error(
      'Faltan USER_NAME o PASSWORD. Copia env-files/.env.example a env-files/.env o configúralos en tu CI.'
    );
  }

  await loginPage.gotoOrangeHrm();
  await loginPage.loginOrangeHrm(user, pass);

  await page.waitForURL(`${process.env.BASE_URL}/web/index.php/dashboard/index`);
  await expect(dashboardPage.dashboardTitleText).toHaveText('Dashboard');

  await page.context().storageState({
    path: './playwright/.auth/auth.json',
  });
});