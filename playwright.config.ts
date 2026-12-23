import { defineConfig } from '@playwright/test'

const PORT = 3100 // not 3000, so a dev server you already have open is never reused

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2, // more would starve the physics
  timeout: 60_000,
  use: {
    actionTimeout: 20_000,
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 320, height: 200 }, // small, so a machine without a GPU can keep up
    channel: 'chrome', // the installed Chrome can use the graphics card, the bundled headless one cannot
    launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: `pnpm exec next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { NEXT_PUBLIC_TEST: '1' }, // makes the game publish window.__trek
    timeout: 60_000,
  },
})
