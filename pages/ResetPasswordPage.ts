import { Locator, Page } from '@playwright/test';

export class ResetPasswordPage {
  readonly page: Page;
  readonly path = 'web/index.php/auth/requestPasswordResetCode';
  readonly resetPasswordTitleText: Locator;
  readonly instructionsText: Locator;
  readonly usernameInput: Locator;
  readonly cancelButton: Locator;
  readonly resetPasswordButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.resetPasswordTitleText = page.getByRole('heading', { name: 'Reset Password' });
    this.instructionsText = page.getByText(
      'Please enter your username to identify your account to reset your password',
      { exact: true }
    );
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
    this.resetPasswordButton = page.getByRole('button', { name: 'Reset Password' });
  }
}
