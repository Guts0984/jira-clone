import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Nest DI reads constructor types from decorator metadata.
// Vitest's default transformer does not emit it, so test files are compiled with SWC
// (https://docs.nestjs.com/recipes/swc#vitest).
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
  },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
