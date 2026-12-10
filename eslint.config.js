import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import webPackage from './apps/web/package.json' with { type: 'json' };

const WEB_FILES = ['apps/web/**/*.{ts,tsx}'];

const onlyWeb = (config) =>
  Object.keys(config).every((key) => key === 'ignores' || key === 'name')
    ? config
    : { ...config, files: WEB_FILES };

export default defineConfig(
  globalIgnores(['**/node_modules/', '**/dist/', '**/.next/', '**/coverage/', '**/next-env.d.ts']),

  js.configs.recommended,

  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },

  {
    files: ['apps/api/**/*.ts', 'apps/worker/**/*.ts', 'packages/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  ...nextVitals.map(onlyWeb),
  {
    files: WEB_FILES,
    settings: {
      next: { rootDir: 'apps/web/' },
      react: { version: webPackage.dependencies.react },
    },
  },

  {
    files: ['**/*.config.{js,ts}', 'eslint.config.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  prettier,
);
