import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    coverage: {
      include: ['src/**/*.ts', 'scripts/**/*.mjs'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
