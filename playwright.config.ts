import { defineConfig } from '@playwright/test'

const hosted = process.env.HOSTED_CHECK === '1'
const baseURL = hosted
  ? 'https://dobesdaniel.github.io/horizon-within/'
  : 'http://127.0.0.1:4173/horizon-within/'

export default defineConfig({
  testDir: './tests',
  use: { baseURL, channel: process.env.PAGES_CHECK === '1' ? undefined : 'msedge' },
  webServer: hosted ? undefined : {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --strictPort',
    reuseExistingServer: true,
    url: baseURL,
  },
})
