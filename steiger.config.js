import fsd from '@feature-sliced/steiger-plugin';
import { defineConfig } from 'steiger';

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // The FSD Next.js guide renames the app/pages layers to _app/_pages; Steiger maps them but its typo rule doesn't.
    files: ['**/src/_app', '**/src/_app/**', '**/src/_pages', '**/src/_pages/**'],
    rules: { 'fsd/typo-in-layer-name': 'off' },
  },
]);
