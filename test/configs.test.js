import assert from 'node:assert/strict';
import { test } from 'node:test';

import eslintBase from '../configs/eslint.js';
import eslintSvelte from '../configs/eslint-svelte.js';
import prettier from '../configs/prettier.js';

test('eslint base is a non-empty flat-config array', () => {
  assert.ok(Array.isArray(eslintBase));
  assert.ok(eslintBase.length > 0);
});

test('eslint-svelte is a non-empty flat-config array', () => {
  assert.ok(Array.isArray(eslintSvelte));
  assert.ok(eslintSvelte.length > 0);
});

test('prettier keeps the astro and svelte parser overrides', () => {
  const files = (prettier.overrides ?? []).map((o) => o.files);
  assert.ok(files.includes('*.astro'), 'astro override present');
  assert.ok(files.includes('*.svelte'), 'svelte override present');
});
