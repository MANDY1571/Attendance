const { test, expect } = require('@playwright/test');
const { loginAs } = require('../helpers/auth');

test.describe('Администратор', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'admin@imsit.ru', 'admin123');
    await expect(page).toHaveURL(/\/admin/);
  });

  test('админ-панель и вкладки справочников', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Административная панель' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Группы' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Студенты' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Преподаватели' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Дисциплины' })).toBeVisible();
  });

  test('валидация при пустом преподавателе не ломает UI', async ({ page }) => {
    await page.getByRole('tab', { name: 'Преподаватели' }).click();
    await page.getByRole('button', { name: 'Добавить' }).click();
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('heading', { name: 'Административная панель' })).toBeVisible();
  });
});
