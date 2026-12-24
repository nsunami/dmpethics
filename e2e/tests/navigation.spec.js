const { test, expect } = require('@playwright/test');

test.describe('navigation', () => {
  test('home renders navigation and links route to the app pages', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('questionnaireapp');

    const nav = page.locator('nav');
    await expect(nav.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Studies' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Add Study' })).toBeVisible();

    await nav.getByRole('link', { name: 'Add Study' }).click();
    await expect(page).toHaveURL(/\/questionnaire$/);
    await expect(page.locator('input[name=studytitle]')).toBeVisible();

    await nav.getByRole('link', { name: 'Studies' }).click();
    await expect(page).toHaveURL(/\/answers$/);
    await expect(page.locator('#answers')).toBeAttached();

    await nav.getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
