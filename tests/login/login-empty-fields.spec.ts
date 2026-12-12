// spec: specs/login.plan.md

import { test, expect } from '@fixtures/hooks-fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test('Enviar el formulario vacío marca ambos campos como «Required»', async ({
  loginPage,
  page,
}) => {
  // 1. Abrir la pantalla de login y pulsar «Login» sin completar nada.
  await loginPage.goto();
  await loginPage.loginButton.click();
  await expect(loginPage.requiredMessageText).toHaveCount(2);
  await expect(page).toHaveURL(loginPage.path);
  await expect(loginPage.invalidCredentialsMessageText).toBeHidden();
});
