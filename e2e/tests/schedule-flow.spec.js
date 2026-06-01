const { test, expect } = require('@playwright/test');
const { loginAs } = require('../helpers/auth');

test.describe('Расписание', () => {
  test('страница расписания открывается для студента', async ({ page }) => {
    await loginAs(page, 'student@imsit.ru', 'student123');
    await page.getByRole('link', { name: 'Расписание' }).click();
    await expect(page).toHaveURL(/\/schedule/);
    await expect(page.getByText('Расписание занятий')).toBeVisible();
    await expect(page.getByLabel('Группа')).toBeVisible();
  });
});
