import path from 'node:path'
import { defineConfig } from 'vitest/config'

const rootDir = import.meta.dirname

export default defineConfig({
  resolve: {
    alias: {
      '@app': path.resolve(rootDir, 'src'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['src/tests/setup.ts'],
  },
})
