import { defineConfig } from 'vitest/config'
import path from 'node:path'

const TEST_DB = 'postgresql://postgres:postgres@localhost:5434/gloria_harpa_test'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname) } },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
    env: {
      DATABASE_URL: TEST_DB,
      NODE_ENV: 'test',
      AUTH_SECRET: 'test-secret-test-secret-test-secret-0123456789',
      APP_URL: 'https://gloriaharpa.test',
      PAYMENT_PROVIDER: 'mock',
      NOTIFY_PROVIDER: '',
    },
  },
})
