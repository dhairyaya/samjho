import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

test('package.json exposes the required scripts', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const script of ['dev', 'build', 'preview', 'test', 'test:e2e']) {
    assert.equal(typeof pkg.scripts?.[script], 'string', `missing script: ${script}`);
    assert.ok(pkg.scripts[script].length > 0, `empty script: ${script}`);
  }
});

test('Next.js is configured for static export into dist/', () => {
  const config = read('next.config.ts');
  assert.match(config, /output:\s*'export'/);
  assert.match(config, /distDir:\s*'dist'/);
  assert.doesNotMatch(config, /runtime:\s*['"](nodejs|edge)['"]/i);
  assert.doesNotMatch(config, /^\s*server\s*:/m);
});

test('project folders for app code, static assets, content and tests exist', () => {
  const dirs = [
    'src/app',
    'src/components',
    'src/lib',
    'public',
    'content',
    'tests/unit',
    'tests/e2e',
    'tests/fixtures',
  ];
  for (const dir of dirs) {
    assert.ok(existsSync(path.join(root, dir)), `missing folder: ${dir}`);
  }
});

test('no backend framework dependencies are installed', () => {
  const pkg = JSON.parse(read('package.json'));
  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const forbidden of ['express', 'fastify', 'koa', 'hono', 'next-auth']) {
    assert.equal(forbidden in allDeps, false, `forbidden dependency: ${forbidden}`);
  }
});
