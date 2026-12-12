import { Locator, Page } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly path = 'web/index.php/dashboard/index';
  readonly dashboardTitleText: Locator;
  readonly userDropdown: Locator;
  readonly logoutMenuItem: Locator;

  constructor(page: Page) {
    this.page = page;
    this.dashboardTitleText = page.getByRole('heading', { name: 'Dashboard' });
    this.userDropdown = page.getByRole('banner').getByRole('img', { name: 'profile picture' });
    this.logoutMenuItem = page.getByRole('menuitem', { name: 'Logout' });
  }

  async goto() {
    await this.page.goto(this.path);
  }

  async logout() {
    await this.userDropdown.click();
    await this.logoutMenuItem.click();
  }
}
