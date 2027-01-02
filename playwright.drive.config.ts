import {defineConfig} from '@playwright/test'

// Exercise the opt-in UI separately from the account-free release build.
const baseURL='http://127.0.0.1:4236/horizon-within/'
export default defineConfig({
  testDir:'./tests',testMatch:'drive.e2e.ts',workers:1,timeout:60000,
  use:{baseURL,channel:'msedge'},
  webServer:{
    command:'node node_modules/vite/bin/vite.js build --outDir test-results-groups/drive-build && node node_modules/vite/bin/vite.js preview --outDir test-results-groups/drive-build --host 127.0.0.1 --port 4236 --strictPort',
    env:{VITE_GOOGLE_CLIENT_ID:'test-only.apps.googleusercontent.com'},
    url:baseURL,
  },
})
