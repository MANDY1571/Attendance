const { test, expect } = require('@playwright/test');
const { loginAs } = require('../helpers/auth');

test.describe('Преподаватель', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'teacher@imsit.ru', 'teacher123');
    await expect(page).toHaveURL(/\/teacher/);
  });

  test('страница отметки посещаемости открывается', async ({ page }) => {
    await page.goto('/teacher/mark');
    await expect(page.getByRole('heading', { name: 'Фиксация посещаемости' })).toBeVisible();
  });

  test('отчёт формируется и скачивается в CSV', async ({ page }) => {
    await page.goto('/teacher/reports');
    await expect(page.getByRole('heading', { name: 'Отчёты по посещаемости' })).toBeVisible();
    await page.getByRole('button', { name: 'Сформировать' }).click();
    await expect(page.getByText(/Записей:/)).toBeVisible({ timeout: 15_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'CSV' }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('attendance_report.csv');
    const path = await download.path();
    expect(path).toBeTruthy();
  });

  test('отчёт скачивается в PDF', async ({ page }) => {
    await page.goto('/teacher/reports');
    await page.getByRole('button', { name: 'Сформировать' }).click();
    await expect(page.getByText(/Записей:/)).toBeVisible({ timeout: 15_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF' }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('.pdf');
  });
});
