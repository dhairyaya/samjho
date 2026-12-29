import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
    } else {
      files.push(full);
    }
  }
  return files;
}

test('brand config is the single source with the approved values', () => {
  const brand = JSON.parse(read('src/config/brand.json'));
  assert.deepEqual(brand, {
    name: 'Samjho',
    nameDevanagari: 'समझो',
    shortName: 'Samjho',
    manifestName: 'Samjho',
    tagline: 'Samjho. Check. Then go.',
    taglineHindi: null,
  });
});

test('app code consumes the brand config and does not duplicate app name or tagline', () => {
  const brandPath = path.join(root, 'src', 'config', 'brand.json');
  const banned = ['Samjho', 'समझो', 'Samjho. Check. Then go.'];
  const codeFiles = walk(path.join(root, 'src')).filter(
    (file) => file !== brandPath && /\.(ts|tsx|js|jsx|mjs|css|json)$/.test(file),
  );

  assert.ok(codeFiles.length > 0, 'expected app source files to scan');
  for (const file of codeFiles) {
    const contents = readFileSync(file, 'utf8');
    for (const literal of banned) {
      assert.equal(
        contents.includes(literal),
        false,
        `${path.relative(root, file)} must not hard-code brand literal: ${literal}`,
      );
    }
  }

  const layout = read('src/app/layout.tsx');
  assert.match(layout, /from ['"]@\/config\/brand\.json['"]/);
  assert.match(layout, /title:\s*brand\.name/);
  assert.match(layout, /description:\s*brand\.tagline/);
  assert.match(layout, /applicationName:\s*brand\.name/);

  const page = read('src/app/page.tsx');
  assert.match(page, /from ['"]@\/config\/brand\.json['"]/);
  assert.match(page, /\{brand\.name\}/);
  assert.match(page, /\{brand\.nameDevanagari\}/);
  assert.match(page, /\{brand\.tagline\}/);
});
