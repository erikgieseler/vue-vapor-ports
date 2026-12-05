import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const cameraFile = fileURLToPath(new URL('./tests/fixtures/qr-camera.y4m', import.meta.url))
process.env.READER_BASE = 'http://127.0.0.1:5612'
process.env.SVG_REF = 'http://127.0.0.1:5613'
process.env.SVG_CAND = 'http://127.0.0.1:5614'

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
      command: 'node ../../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5611 --strictPort',
      cwd: 'tests/apps/qrcode-parity',
      url: 'http://127.0.0.1:5611/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'node ../../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5612 --strictPort',
      cwd: 'tests/apps/reader-parity',
      url: 'http://127.0.0.1:5612/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'node ../../../node_modules/vite/bin/vite.js preview --config vite.ref.config.js --host 127.0.0.1 --port 5613 --strictPort',
      cwd: 'tests/apps/svg-parity',
      url: 'http://127.0.0.1:5613/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'node ../../../node_modules/vite/bin/vite.js preview --config vite.cand.config.js --host 127.0.0.1 --port 5614 --strictPort',
      cwd: 'tests/apps/svg-parity',
      url: 'http://127.0.0.1:5614/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
  projects: [
    {
      name: 'qrcode',
      testMatch: 'qrcode.spec.js',
      use: { baseURL: 'http://127.0.0.1:5611' },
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
