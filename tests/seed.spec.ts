import { test, expect } from '@playwright/test';

test.describe('Seed', () => {
  
  test('seed', async ({ page }) => {
    await page.goto('/web/index.php/dashboard/index');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });
});
