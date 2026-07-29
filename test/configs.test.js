import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ESLint } from 'eslint';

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

// Actually run ESLint with the base config so an invalid flat-config block or a
// dropped rule fails CI — the shape checks above can't catch either.
function lint(code, filePath) {
  // overrideConfigFile: true stops ESLint searching for a real config; baseConfig
  // supplies ours. lintText is async and returns one result per linted text.
  const eslint = new ESLint({ overrideConfigFile: true, baseConfig: eslintBase });
  return eslint.lintText(code, { filePath });
}

function errorRuleIds(results) {
  return results[0].messages.filter((m) => m.severity === 2).map((m) => m.ruleId);
}

test('base config loads and lints clean TypeScript with zero errors', async () => {
  const clean = 'export const greet = (name: string): string => `hi ${name}`;\n';
  const results = await lint(clean, 'clean.ts');
  assert.deepEqual(errorRuleIds(results), [], 'clean source should raise no errors');
});

test('base config flags the opinionated rules it promises', async () => {
  const bad = [
    'export function bad(value: any) {',
    '  var count = 0;',
    '  if (value == 1) count = count + 1;',
    '  return count;',
    '}',
    '',
  ].join('\n');
  const ids = errorRuleIds(await lint(bad, 'bad.ts'));
  assert.ok(ids.includes('@typescript-eslint/no-explicit-any'), 'no-explicit-any should error');
  assert.ok(ids.includes('no-var'), 'no-var should error');
  assert.ok(ids.includes('eqeqeq'), 'eqeqeq should error');
});

test('prettier keeps the astro and svelte parser overrides', () => {
  const files = (prettier.overrides ?? []).map((o) => o.files);
  assert.ok(files.includes('*.astro'), 'astro override present');
  assert.ok(files.includes('*.svelte'), 'svelte override present');
});

test('prettier base carries the house style options', () => {
  assert.equal(prettier.singleQuote, true);
  assert.equal(prettier.semi, true);
  assert.equal(prettier.printWidth, 100);
  assert.equal(prettier.tabWidth, 2);
  assert.equal(prettier.trailingComma, 'es5');
});
