import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';

const BIN = fileURLToPath(new URL('../bin/build-stats.js', import.meta.url));
const tmpRoots = [];

// build-stats calls process.exit, so it can only be exercised as a subprocess.
function run(args) {
  return spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
}

function fixture(files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'devkit-dist-'));
  tmpRoots.push(dir);
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

function budgetFile(budgets) {
  const path = join(mkdtempSync(join(tmpdir(), 'devkit-budget-')), 'size-budgets.json');
  tmpRoots.push(path);
  writeFileSync(path, JSON.stringify(budgets));
  return path;
}

after(() => {
  for (const root of tmpRoots) rmSync(root, { recursive: true, force: true });
});

test('prints a report and exits 0 with no budget file', () => {
  const dist = fixture({ 'index.html': '<!doctype html><h1>hi</h1>' });
  const r = run([`--dist=${dist}`, `--budgets=${join(dist, 'missing.json')}`]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Build size report/);
});

test('exits 0 when under budget', () => {
  const dist = fixture({ 'index.html': '<!doctype html><h1>hi</h1>' });
  const r = run([`--dist=${dist}`, `--budgets=${budgetFile({ gzipKB: { html: 1000 } })}`]);
  assert.equal(r.status, 0);
});

test('exits 1 when a budget is exceeded', () => {
  const dist = fixture({ 'index.html': '<!doctype html><h1>hi</h1>' });
  const r = run([`--dist=${dist}`, `--budgets=${budgetFile({ gzipKB: { html: 0 } })}`]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /size budget exceeded/);
});

test('exits 1 on an empty dist', () => {
  const dist = fixture();
  const r = run([`--dist=${dist}`]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no files/);
});

test('exits 1 on an unknown budget category', () => {
  const dist = fixture({ 'index.html': '<h1>hi</h1>' });
  const r = run([`--dist=${dist}`, `--budgets=${budgetFile({ gzipKB: { nonsense: 10 } })}`]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown budget category/);
});

test('exits 1 when the dist directory is missing', () => {
  const r = run(['--dist=/definitely/not/here']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not found/);
});
