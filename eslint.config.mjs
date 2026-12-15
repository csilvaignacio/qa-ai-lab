// eslint.config.mjs
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import eslintConfigPrettier from 'eslint-config-prettier';

export default defineConfig(
  {
    ignores: [
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'blob-report/**',
      'playwright/.auth/**',
      'eslint.config.mjs',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Detecta cualquier acción o expect() sin 'await'
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts', 'fixtures/**/*.ts', 'pages/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Convenciones del proyecto: van como 'error' para que también fallen en CI
      'playwright/no-conditional-in-test': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-nested-step': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-nth-methods': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-raw-locators': 'error',
      'playwright/no-wait-for-navigation': 'error',
      'playwright/no-wait-for-selector': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/prefer-web-first-assertions': 'error',
    },
  },
  {
    // Estructura de los tests
    files: ['tests/**/*.spec.ts'],
    rules: {
      'playwright/require-top-level-describe': 'error',
      'playwright/valid-test-tags': ['error', { allowedTags: ['@smoke', '@regression'] }],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              message: "Importa test y expect desde '@fixtures/hooks-fixture'.",
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'NewExpression[callee.name=/Page$/]',
          message: 'Los Page Objects se reciben como fixtures, no se crean con new.',
        },
        {
          selector:
            "CallExpression[callee.name='test']:not(:has(Property[key.name='annotation'] ObjectExpression:has(Property[key.name='type'][value.value='spec']):has(Property[key.name='description'][value.value=/^specs.+[.]plan[.]md$/])))",
          message:
            "Cada test lleva annotation: { type: 'spec', description: 'specs/<module>.plan.md' }.",
        },
        {
          selector: "Property[key.name='tag'] > ArrayExpression[elements.length>1]",
          message: 'Cada test lleva un solo tag: @smoke o @regression.',
        },
      ],
    },
  },
  {
    // Hooks de los agentes y scripts del repo: Node en CommonJS
    files: ['.claude/hooks/**/*.cjs', 'scripts/**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        process: 'readonly',
        module: 'readonly',
        console: 'readonly',
        __dirname: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  eslintConfigPrettier
);
