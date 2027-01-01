import { defineConfig, devices } from '@playwright/test';

const DEV_PORT = 5199;
const BUILD_PORT = 4199;

// The same smoke test runs twice: on the dev server and on the finished build.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  projects: [
    {
      name: 'dev',
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${DEV_PORT}` },
    },
    {
      name: 'build',
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${BUILD_PORT}` },
    },
  ],
  webServer: [
    {
      command: `npx vite --port ${DEV_PORT} --strictPort`,
      port: DEV_PORT,
    },
    {
      command: `npx vite build && npx vite preview --port ${BUILD_PORT} --strictPort`,
      port: BUILD_PORT,
    },
  ],
});
