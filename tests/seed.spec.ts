import { test, expect } from '@fixtures/hooks-fixture';

test.describe('Seed', () => {
  test('seed', async ({ dashboardPage }) => {
    await dashboardPage.goto();
    await expect(dashboardPage.dashboardTitleText).toBeVisible();
  });
});
