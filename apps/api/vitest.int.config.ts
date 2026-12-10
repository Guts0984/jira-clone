import { fileURLToPath } from 'node:url';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.int.spec.ts'],
    globalSetup: ['./src/testing/postgres.global-setup.ts'],
    fileParallelism: false,
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
  resolve: {
    alias: {
      '@app/backend-core': fileURLToPath(
        new URL('../../packages/backend-core/src/index.ts', import.meta.url),
      ),
    },
  },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
