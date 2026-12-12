import { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly path = 'web/index.php/auth/login';
  readonly loginTitleText: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly invalidCredentialsErrorPopup: Locator;
  readonly invalidCredentialsMessageText: Locator;
  readonly requiredMessageText: Locator;
  readonly forgotPasswordLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.loginTitleText = page.getByRole('heading', { name: 'Login' });
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.invalidCredentialsErrorPopup = page.getByRole('alert');
    this.invalidCredentialsMessageText = this.invalidCredentialsErrorPopup.getByText(
      'Invalid credentials',
      { exact: true }
    );
    this.requiredMessageText = page.getByText('Required', { exact: true });
    this.forgotPasswordLink = page.getByText('Forgot your password?', { exact: true });
  }

  async goto() {
    await this.page.goto(this.path);
  }

  async login(userName: string, password: string) {
    await this.usernameInput.fill(userName);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
