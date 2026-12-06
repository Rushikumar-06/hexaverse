import { defineConfig, devices } from '@playwright/test';

// e2e runs against its own throwaway in-memory MongoDB (port 27118) and `next dev` on :3100.
// E2E_PROD=1 runs a production build instead (the public read cache is only fully on there).
const PORT = 3100;
export const BASE_URL = `http://localhost:${PORT}`;
export const E2E_DB = 'mongodb://127.0.0.1:27118/hexaverse-e2e?replicaSet=rs0';
const env = {
  MONGODB_URI: E2E_DB,
  AUTH_SECRET: 'e2e-secret-e2e-secret-e2e-secret-0000',
  APP_ORIGIN: `http://localhost:${PORT}`,
  CLOUDINARY_CLOUD_NAME: 'e2e',
  CLOUDINARY_API_KEY: 'e2e',
  CLOUDINARY_API_SECRET: 'e2e',
};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  globalSetup: './e2e/global-setup.ts',
  webServer: [
    { command: 'node scripts/dev-db.mjs', port: 27118, env: { DEV_DB_PORT: '27118' }, reuseExistingServer: false, timeout: 60_000 },
    { command: process.env.E2E_PROD ? `npx next build && npx next start -p ${PORT}` : `npx next dev -p ${PORT}`, url: `http://localhost:${PORT}/admin/login`, env, reuseExistingServer: false, timeout: 300_000 },
  ],
});
