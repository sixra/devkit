/**
 * Shared Prettier base for all site repos. Consumers spread this object and
 * add only their own `plugins` and `importOrder`:
 *
 *   import base from '@sixra/devkit/prettier';
 *   export default { ...base, plugins: [...], importOrder: [...] };
 */
export default {
  singleQuote: true,
  semi: true,
  printWidth: 100,
  tabWidth: 2,
  trailingComma: 'es5',
  overrides: [
    {
      files: '*.astro',
      options: { parser: 'astro' },
    },
  ],
};
