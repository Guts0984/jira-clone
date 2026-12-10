import { fileURLToPath } from 'node:url';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    exclude: ['src/**/*.int.spec.ts'],
  },
  resolve: {
    alias: {
      '@app/backend-core': fileURLToPath(
        new URL('../../packages/backend-core/src/index.ts', import.meta.url),
      ),
    },
  },
  // SWC emits decorator metadata, which Nest DI needs; the default Vitest transform does not.
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
