/**
 * Capture UI screenshots for diploma document (figures 20–27, 37–38).
 * Run: npm run build:e2e && playwright test diploma-screenshots -c e2e/playwright.config.js
 */
const { test } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const outDir = path.join(__dirname, '..', '..', 'docs', 'diploma', 'figures');

test.beforeAll(() => {
  fs.mkdirSync(outDir, { recursive: true });
});

async function shot(page, name) {
  await page.screenshot({ path: path.join(outDir, name), fullPage: false });
}

test.describe('Diploma UI screenshots', () => {
  test('capture screens', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });

    await page.goto('/');
    await page.waitForTimeout(800);
    await shot(page, 'ui_home.png');

    await page.goto('/login');
    await shot(page, 'ui_login.png');

    await page.goto('/register');
    await shot(page, 'ui_register.png');

    await page.goto('/login');
    await page.getByLabel('Email').fill('student@imsit.ru');
    await page.getByLabel('Пароль').fill('student123');
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL(/\/student/, { timeout: 20_000 });
    await page.waitForTimeout(600);
    await shot(page, 'ui_student_dashboard.png');

    await page.goto('/login');
    await page.getByLabel('Email').fill('teacher@imsit.ru');
    await page.getByLabel('Пароль').fill('teacher123');
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL(/\/teacher/, { timeout: 20_000 });
    await page.waitForTimeout(600);
    await shot(page, 'ui_teacher_panel.png');

    await page.goto('/teacher/mark');
    await page.waitForTimeout(1000);
    await shot(page, 'ui_mark_attendance.png');

    await page.goto('/teacher/reports');
    await page.waitForTimeout(800);
    await shot(page, 'ui_teacher_reports.png');

    await page.goto('/login');
    await page.getByLabel('Email').fill('admin@imsit.ru');
    await page.getByLabel('Пароль').fill('admin123');
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL(/\/admin/, { timeout: 20_000 });
    await page.waitForTimeout(800);
    await shot(page, 'ui_admin_dashboard.png');

    await page.getByRole('tab', { name: /Студенты/i }).click();
    await page.waitForTimeout(500);
    await shot(page, 'ui_admin_students.png');

    const apiPort = process.env.E2E_API_PORT || '8001';
    await page.goto(`http://127.0.0.1:${apiPort}/docs`);
    await page.waitForTimeout(1500);
    await shot(page, 'ui_swagger.png');
  });
});
