import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const cameraFile = fileURLToPath(new URL('./tests/fixtures/qr-camera.y4m', import.meta.url))

const channel = process.env.CI ? undefined : 'msedge'

export default defineConfig({
  testDir: './tests/parity',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './tests/global-setup.mjs',
  use: {
    channel,
    headless: true,
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node ../../../node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5601 --strictPort',
      cwd: 'tests/apps/qrcode-parity',
      url: 'http://127.0.0.1:5601/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'node ../../../node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5602 --strictPort',
      cwd: 'tests/apps/reader-parity',
      url: 'http://127.0.0.1:5602/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'node ../../../node_modules/vite/bin/vite.js --config vite.ref.config.js',
      cwd: 'tests/apps/svg-parity',
      url: 'http://127.0.0.1:5603/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'node ../../../node_modules/vite/bin/vite.js --config vite.cand.config.js',
      cwd: 'tests/apps/svg-parity',
      url: 'http://127.0.0.1:5604/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
  projects: [
    {
      name: 'qrcode',
      testMatch: 'qrcode.spec.js',
      use: { baseURL: 'http://127.0.0.1:5601' },
    },
    {
      name: 'reader',
      testMatch: 'reader.spec.js',
      use: {
        launchOptions: {
          args: [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            `--use-file-for-fake-video-capture=${cameraFile}`,
          ],
        },
      },
    },
    {
      name: 'svg',
      testMatch: 'svg.spec.js',
    },
  ],
})

