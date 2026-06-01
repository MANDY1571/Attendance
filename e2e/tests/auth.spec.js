const { test, expect } = require('@playwright/test');
const { loginAs } = require('../helpers/auth');

test.describe('Авторизация и роли', () => {
  test('администратор попадает в админ-панель', async ({ page }) => {
    await loginAs(page, 'admin@imsit.ru', 'admin123');
    await expect(page).toHaveURL(/\/admin/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Административная панель' })).toBeVisible();
  });

  test('преподаватель попадает в панель преподавателя', async ({ page }) => {
    await loginAs(page, 'teacher@imsit.ru', 'teacher123');
    await expect(page).toHaveURL(/\/teacher/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Панель преподавателя' })).toBeVisible();
  });

  test('студент попадает в кабинет студента', async ({ page }) => {
    await loginAs(page, 'student@imsit.ru', 'student123');
    await expect(page).toHaveURL(/\/student/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Личный кабинет студента' })).toBeVisible();
  });

  test('неверный пароль показывает ошибку', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('admin@imsit.ru');
    await page.getByLabel('Пароль').fill('wrong-password');
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByText('Неверный email или пароль')).toBeVisible();
  });
});
