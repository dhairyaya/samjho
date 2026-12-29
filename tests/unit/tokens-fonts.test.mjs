import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAX_FONT_BYTES = 90 * 1024;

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

function extractTokens(css) {
  const tokens = new Map();
  const pattern = /(--fp-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  for (const match of css.matchAll(pattern)) {
    tokens.set(match[1], match[2].replace(/\s+/g, ' ').trim());
  }
  return tokens;
}

test('app tokens mirror the active light tokens from docs without wiring dark mode', () => {
  const docsCss = read('docs/design-tokens/tokens.css');
  const reservedIndex = docsCss.indexOf('[data-theme="dark"]');
  assert.ok(reservedIndex > 0, 'expected reserved dark-mode block in docs tokens');
  const docsActive = docsCss.slice(0, reservedIndex);
  const appCss = read('src/app/tokens.css');

  const docsTokens = extractTokens(docsActive);
  const appTokens = extractTokens(appCss);
  assert.ok(docsTokens.size >= 80, `expected full token set, got ${docsTokens.size}`);

  for (const [name, value] of docsTokens) {
    assert.equal(appTokens.get(name), value, `token mismatch or missing: ${name}`);
  }

  assert.match(appCss, /color-scheme:\s*light/);
  assert.doesNotMatch(appCss, /data-theme/i);
  assert.doesNotMatch(appCss, /prefers-color-scheme/i);
  assert.doesNotMatch(appCss, /color-scheme:\s*dark/i);
  assert.equal(appCss.includes('#0f1522'), false, 'reserved dark palette must not be wired');
  assert.match(read('src/app/globals.css'), /var\(--fp-bg\)/);
  assert.match(read('src/app/globals.css'), /var\(--fp-text\)/);
  assert.match(read('src/app/globals.css'), /var\(--fp-font-sans\)/);
  assert.match(read('src/app/globals.css'), /var\(--fp-font-display\)/);
});

test('display fonts are self-hosted, swap, have system fallbacks and licences', () => {
  const fontsDir = path.join(root, 'public', 'fonts');
  const woff2 = readdirSync(fontsDir)
    .filter((name) => name.endsWith('.woff2'))
    .sort();
  assert.deepEqual(woff2, [
    'newsreader-600-latin.woff2',
    'noto-serif-devanagari-600-subset.woff2',
  ]);

  const totalPublicBytes = woff2.reduce(
    (sum, name) => sum + statSync(path.join(fontsDir, name)).size,
    0,
  );
  assert.ok(
    totalPublicBytes > 0 && totalPublicBytes <= MAX_FONT_BYTES,
    `font bytes ${totalPublicBytes} exceed cap ${MAX_FONT_BYTES}`,
  );

  const distFontsDir = path.join(root, 'dist', 'fonts');
  if (existsSync(distFontsDir)) {
    const distWoff2 = readdirSync(distFontsDir).filter((name) => name.endsWith('.woff2'));
    const totalDistBytes = distWoff2.reduce(
      (sum, name) => sum + statSync(path.join(distFontsDir, name)).size,
      0,
    );
    assert.ok(
      totalDistBytes <= MAX_FONT_BYTES,
      `dist font bytes ${totalDistBytes} exceed cap ${MAX_FONT_BYTES}`,
    );
  }

  for (const licence of ['OFL-Newsreader.txt', 'OFL-NotoSerifDevanagari.txt']) {
    const text = read(`public/fonts/${licence}`);
    assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1/);
  }
  assert.match(read('public/fonts/CREDITS.md'), /Total woff2 bytes/);

  const fontsCss = read('src/app/fonts.css');
  const faceCount = (fontsCss.match(/@font-face/g) ?? []).length;
  assert.equal(faceCount, 2);
  assert.equal((fontsCss.match(/font-display:\s*swap/g) ?? []).length, 2);
  assert.equal((fontsCss.match(/font-weight:\s*600/g) ?? []).length, 2);
  assert.match(fontsCss, /url\("\/fonts\/newsreader-600-latin\.woff2"\)/);
  assert.match(fontsCss, /url\("\/fonts\/noto-serif-devanagari-600-subset\.woff2"\)/);

  const tokensCss = read('src/app/tokens.css');
  assert.match(tokensCss, /--fp-font-sans:[^;]*system-ui[^;]*sans-serif/);
  assert.match(tokensCss, /--fp-font-mono:[^;]*monospace/);
  assert.match(tokensCss, /--fp-font-display:[^;]*"Newsreader"[^;]*serif/);

  const layout = read('src/app/layout.tsx');
  assert.match(layout, /<PreloadResources\s*\/>/);
  const preload = read('src/app/preload-resources.tsx');
  assert.equal((preload.match(/ReactDOM\.preload\(/g) ?? []).length, 1);
  assert.match(preload, /\/fonts\/newsreader-600-latin\.woff2/);
  assert.doesNotMatch(preload, /noto-serif-devanagari/);
});

test('no remote font URLs are referenced from app source', () => {
  const appFiles = walk(path.join(root, 'src')).filter((file) =>
    /\.(ts|tsx|js|jsx|mjs|css)$/.test(file),
  );
  for (const file of appFiles) {
    const contents = readFileSync(file, 'utf8');
    assert.doesNotMatch(
      contents,
      /https?:\/\/|url\(\s*['"]?\/\/|@import\s+(?:url\()?['"]?(?:https?:)?\/\//i,
      `${path.relative(root, file)} must not reference remote fonts or assets`,
    );
  }
});
