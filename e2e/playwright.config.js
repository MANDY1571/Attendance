// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const backendDir = path.join(rootDir, 'backend');
const isWin = process.platform === 'win32';
const python = isWin
  ? path.join(backendDir, '.venv', 'Scripts', 'python.exe')
  : path.join(backendDir, '.venv', 'bin', 'python');
const e2ePort = process.env.E2E_PORT || '3002';
const apiPort = process.env.E2E_API_PORT || '8001';
const skipServers = process.env.E2E_SKIP_SERVERS === '1';
const useBuild = process.env.E2E_USE_BUILD !== '0';

const frontendServer = useBuild
  ? {
      command: `npx --yes serve -s build -l ${e2ePort}`,
      cwd: rootDir,
      url: `http://127.0.0.1:${e2ePort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    }
  : {
      command: 'npm start',
      cwd: rootDir,
      url: `http://127.0.0.1:${e2ePort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        ...process.env,
        PORT: e2ePort,
        BROWSER: 'none',
        CI: 'true',
        REACT_APP_API_URL: `http://127.0.0.1:${apiPort}`,
      },
    };

if (!useBuild && !skipServers) {
  frontendServer.env = {
    ...process.env,
    PORT: e2ePort,
    BROWSER: 'none',
    CI: 'true',
    REACT_APP_API_URL: `http://127.0.0.1:${apiPort}`,
  };
}

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.E2E_BASE_URL || `http://127.0.0.1:${e2ePort}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: skipServers
    ? undefined
    : [
        {
          command: `"${python}" -m uvicorn app.main:app --host 127.0.0.1 --port ${apiPort}`,
          cwd: backendDir,
          url: `http://127.0.0.1:${apiPort}/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
          env: {
            ...process.env,
            DATABASE_URL: 'sqlite:///./e2e_attendance.db',
            SKIP_EXTRA_SEED: '1',
            CORS_ORIGINS: `http://127.0.0.1:${e2ePort},http://localhost:${e2ePort},http://127.0.0.1:3000,http://localhost:3000`,
          },
        },
        frontendServer,
      ],
});
