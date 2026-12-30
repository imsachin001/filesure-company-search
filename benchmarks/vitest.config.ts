import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['benchmarks/searchQuality.ts'],
    testTimeout: 180_000,
    disableConsoleIntercept: true,
  },
})
