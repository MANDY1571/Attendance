const { test, expect } = require('@playwright/test');
const { loginAs } = require('../helpers/auth');

test.describe('Студент', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'student@imsit.ru', 'student123');
    await expect(page).toHaveURL(/\/student/);
  });

  test('видит журнал посещаемости', async ({ page }) => {
    await page.goto('/student/attendance');
    await expect(page.getByRole('heading', { name: 'Моя посещаемость' })).toBeVisible();
  });

  test('может скачать PDF отчёт', async ({ page }) => {
    await page.goto('/student/attendance');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF' }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('.pdf');
  });
});
