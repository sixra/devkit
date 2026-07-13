import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Shared ESLint base for all site repos. Includes the universal environment
 * blocks (Node config files, service workers, Cloudflare Pages Functions,
 * ambient .d.ts) — the file globs simply don't match in repos that lack them.
 *
 * Consumers spread this array and append only genuinely repo-local blocks:
 *
 *   import base from '@sixra/devkit/eslint';
 *   export default defineConfig([...base, { ...repo-local }]);
 */
export default [
  {
    ignores: ['dist/**', '.astro/**', 'node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'warn',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'smart'],
      // The escaped-JSON-LD `set:html` pattern is deliberate in these repos
      'astro/no-set-html-directive': 'off',
    },
  },
  {
    files: ['**/*.astro'],
    rules: {
      // TypeScript and `astro check` already flag genuine undefined references;
      // no-undef only false-positives on ambient types like ImageMetadata here
      'no-undef': 'off',
    },
  },
  // Config files run in Node.
  {
    files: ['*.config.{js,mjs,ts}', '.*rc.{js,mjs}'],
    languageOptions: { globals: globals.node },
  },
  // Service workers run in a ServiceWorkerGlobalScope, not a browser window.
  {
    files: ['public/sw.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  // Cloudflare Pages Functions run on the Workers runtime (Response, URL, etc.).
  {
    files: ['functions/**/*.js'],
    languageOptions: { globals: globals.worker },
  },
  // Site source JS runs in the browser (e.g. pre-paint is:inline scripts
  // shipped verbatim via ?raw imports).
  {
    files: ['src/**/*.{js,mjs}'],
    languageOptions: { globals: globals.browser },
  },
  // Ambient declaration files use import() type annotations by design:
  // global augmentation blocks cannot use top-level type imports.
  {
    files: ['**/*.d.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },
  // Plain JavaScript cannot carry TS annotations; these rules only make
  // sense in TypeScript sources.
  {
    files: ['**/*.js', '**/*.mjs'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
];
