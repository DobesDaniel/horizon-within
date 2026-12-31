import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:4173/horizon-within/', channel: process.env.PAGES_CHECK === '1' ? undefined : 'msedge' },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --strictPort',
    reuseExistingServer: true,
    url: 'http://127.0.0.1:4173/horizon-within/',
  },
})
