import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.int.spec.ts'],
    globalSetup: ['./test-setup/postgres.global-setup.ts', './test-setup/redis.global-setup.ts'],
    fileParallelism: false,
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
});
