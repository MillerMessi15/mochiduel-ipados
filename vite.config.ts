import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  build: { target: 'safari16.4', cssTarget: 'safari16.4' },
  test: { environment: 'jsdom' },
})
