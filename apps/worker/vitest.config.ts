import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    exclude: ['src/**/*.int.spec.ts'],
  },
  // SWC emits decorator metadata, which Nest DI needs; the default Vitest transform does not.
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
