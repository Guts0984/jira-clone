// ESLint flat config for the whole monorepo (https://eslint.org/docs/latest/use/configure/).
import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import webPackage from './apps/web/package.json' with { type: 'json' };

const WEB_FILES = ['apps/web/**/*.{ts,tsx}'];

// eslint-config-next targets every JS/TS file in the repo; scope it to the web app.
// An object with only `ignores` is a global ignore list and is kept as it is.
const onlyWeb = (config) =>
  Object.keys(config).every((key) => key === 'ignores' || key === 'name')
    ? config
    : { ...config, files: WEB_FILES };

export default defineConfig(
  globalIgnores(['**/node_modules/', '**/dist/', '**/.next/', '**/coverage/', '**/next-env.d.ts']),

  js.configs.recommended,

  // Type-aware TypeScript rules everywhere; projectService finds each package's tsconfig.json.
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Assignment: no `any` without a `// reason:` comment next to an eslint-disable line.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },

  // Backend code runs on Node.
  {
    files: ['apps/api/**/*.ts', 'apps/worker/**/*.ts', 'packages/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  // Next.js rules (React, hooks, a11y, Core Web Vitals) only for the web app.
  ...nextVitals.map(onlyWeb),
  {
    files: WEB_FILES,
    settings: {
      next: { rootDir: 'apps/web/' },
      // "detect" looks for react in the repo root, where it is not installed.
      react: { version: webPackage.dependencies.react },
    },
  },

  // Config files (*.config.ts, this file) are not part of any package tsconfig.
  {
    files: ['**/*.config.{js,ts}', 'eslint.config.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  // Must be last: turns off formatting rules that Prettier owns.
  prettier,
);
