import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

const SHARED_RESTRICTED_PATHS = [
  'react-router-dom',
  'sonner',
  'zustand',
  'lucide-react',
  '@supabase/supabase-js',
]

const SHARED_RESTRICTED_PATTERNS = [
  {
    group: [
      '**/app/**',
      '**/components/**',
      '**/pages/**',
      '**/lib/**',
      '**/stores/**',
      '**/styles/**',
      '**/layouts/**',
      '**/routes/**',
      '../../../**',
      'src/**',
      '@/**',
    ],
    message: 'src/shared/** must use relative imports within src/shared/ only.',
  },
]

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
          message:
            'dangerouslySetInnerHTML is forbidden (react/no-danger policy).',
        },
      ],
    },
  },
  {
    files: ['src/shared/**/*.{js,jsx}'],
    ignores: ['src/shared/**/*.test.{js,jsx}'],
    languageOptions: {
      globals: {},
    },
    rules: {
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'navigator',
        'location',
        'history',
        'localStorage',
        'sessionStorage',
        'screen',
        'alert',
        'confirm',
        'prompt',
        'process',
        'global',
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
          message:
            'dangerouslySetInnerHTML is forbidden (react/no-danger policy).',
        },
        {
          selector: 'MetaProperty',
          message: 'import.meta is forbidden inside src/shared/**.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: SHARED_RESTRICTED_PATHS,
          patterns: SHARED_RESTRICTED_PATTERNS,
        },
      ],
    },
  },
  {
    files: [
      'src/shared/services/**/*.{js,jsx}',
      'src/shared/utils/**/*.{js,jsx}',
      'src/shared/constants/**/*.{js,jsx}',
      'src/shared/types/**/*.{js,jsx}',
      'src/shared/errors.js',
      'src/shared/supabaseRegistry.js',
    ],
    ignores: ['src/shared/**/*.test.{js,jsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...SHARED_RESTRICTED_PATHS,
            'react',
            'react-dom',
            '@tanstack/react-query',
          ],
          patterns: SHARED_RESTRICTED_PATTERNS,
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.js', 'eslint.config.js', 'vite.config.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.test.{js,jsx}', 'tests/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        vi: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
    },
  },
])
