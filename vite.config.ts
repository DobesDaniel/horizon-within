import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  build: {
    license: { fileName: 'notices.txt' },
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'dexie', test: /node_modules[\\/]dexie[\\/]/ }] } },
    },
  },
  base: '/horizon-within/',
  plugins: [react(), tailwind()],
  test: { include: ['src/**/*.test.ts'] },
})
