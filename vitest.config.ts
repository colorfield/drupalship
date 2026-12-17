import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: 'tests/setup.ts',
    css: false,
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.ts'],
    passWithNoTests: true,
  },
})
