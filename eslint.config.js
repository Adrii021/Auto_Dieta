import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'dist-e2e', 'dev-dist', 'node_modules', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/features/[^/]+/(?!routes$).+',
              message: 'Importa solo lo que exporta el index.ts de la otra feature.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^(react|@/(features|lib|ui|app))', message: 'domain/ es lógica pura.' }] },
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/app/**', 'src/**/*.test.tsx'],
    rules: { 'no-restricted-globals': ['error', { name: 'fetch', message: 'Usa features/*/api.ts.' }] },
  },
)
