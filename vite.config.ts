import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH ?? (process.env.GITHUB_ACTIONS === 'true' ? '/Wealth-OS/' : '/'),
  build: { sourcemap: false },
  server: { host: '127.0.0.1' },
})
