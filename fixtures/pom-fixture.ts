import { test as baseTest } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { DashboardPage } from '@pages/DashboardPage';
import { ResetPasswordPage } from '@pages/ResetPasswordPage';

type PomFixturesType = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  resetPasswordPage: ResetPasswordPage;
};

export const test = baseTest.extend<PomFixturesType>({
  loginPage: async ({ page }, use) => await use(new LoginPage(page)),
  dashboardPage: async ({ page }, use) => await use(new DashboardPage(page)),
  resetPasswordPage: async ({ page }, use) => await use(new ResetPasswordPage(page)),
});
