import { defineConfig } from 'vitest/config';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = process.env.LOG_LEVEL ?? 'silent';
process.env.LOG_PRETTY = 'false';
// Test-only webhook secret so signature-verification tests can exercise the
// real HMAC check without touching the real .env; never a live credential.
process.env.RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET ?? 'test-webhook-secret-for-vitest-only';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['src/tests/**/*.{test,spec}.ts'],
    testTimeout: 15000,
    env: {
      NODE_ENV: 'test',
    },
  },
});
