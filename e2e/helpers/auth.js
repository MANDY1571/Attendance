/**
 * @param {import('@playwright/test').Page} page
 */
async function loginAs(page, email, password) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Пароль').fill(password);
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.waitForURL(/\/(admin|teacher|student)/, { timeout: 20_000 });
}

module.exports = { loginAs };
