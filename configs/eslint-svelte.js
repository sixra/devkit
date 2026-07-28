import globals from 'globals';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import tseslint from 'typescript-eslint';

/**
 * Opt-in Svelte layer for repos that use Svelte. Spread it AFTER the base so it
 * augments the Astro/TS rules rather than replacing them:
 *
 *   import base from '@sixra/devkit/eslint';
 *   import svelte from '@sixra/devkit/eslint-svelte';
 *   export default defineConfig([...base, ...svelte, { ...repo-local }]);
 *
 * Astro-only repos simply never import this, so they carry no Svelte deps.
 * `eslint-plugin-svelte` and `svelte-eslint-parser` are optional peers.
 */
export default [
  ...svelte.configs.recommended,
  // Parse Svelte components with svelte-eslint-parser and their
  // `<script lang="ts">` blocks with the TypeScript parser. `.svelte.ts`/
  // `.svelte.js` runes modules go through the same parser.
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.svelte'],
      },
      globals: globals.browser,
    },
    // Return types on Svelte event handlers/reactive fns are noise, not safety.
    rules: { '@typescript-eslint/explicit-function-return-type': 'off' },
  },
];
