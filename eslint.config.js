import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/dev-dist/**',
      '**/coverage/**',
      'packages/db/drizzle/**',
      // Android-проекты (Java/Gradle/TWA) — не JS.
      'apps/kiosk/android/**',
      'apps/android/**',
      // Локальные промо-материалы и маркетинг (не входят в код приложения).
      '.promo/**',
      'marketing/**',
      'artifacts/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['apps/api/**', 'apps/worker/**', 'packages/**', 'scripts/**', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['apps/kid/src/**/*.{ts,tsx}', 'apps/parent/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    ...reactHooks.configs.flat.recommended,
  },
  {
    // Лендинг (apps/landing) — обычные браузерные скрипты без сборки.
    files: ['apps/landing/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    // Промо-ролики: съёмка и рендер — в Node, монтаж и их фрагменты — на странице Chromium.
    files: ['scripts/promo/**'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    // e2e: тесты Playwright выполняются в Node, а их фрагменты — в браузере.
    files: ['apps/*/e2e/**'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
