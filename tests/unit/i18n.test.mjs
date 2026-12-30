import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const brand = JSON.parse(readFileSync(path.join(root, 'src/config/brand.json'), 'utf8'));
const enDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);
const hiDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/hi-IN.json'), 'utf8'),
);
const fixture = JSON.parse(
  readFileSync(path.join(root, 'tests/fixtures/hindi-reviewed-bundle.json'), 'utf8'),
);
const FIXTURE_SENTINEL = fixture._fixture;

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

test('English and Hindi dictionaries share one key structure and the shipped Hindi copy is empty', () => {
  const enKeys = Object.keys(enDictionary);
  const hiKeys = Object.keys(hiDictionary);
  assert.ok(enKeys.length > 20, 'expected a complete English UI dictionary');
  assert.deepEqual([...hiKeys].sort(), [...enKeys].sort());
  for (const key of enKeys) {
    assert.equal(typeof enDictionary[key], 'string', `en value type: ${key}`);
    assert.ok(enDictionary[key].trim().length > 0, `en value empty: ${key}`);
    assert.equal(hiDictionary[key], '', `production Hindi copy must be empty: ${key}`);
  }

  const hiSource = read('src/i18n/locales/hi-IN.ts');
  assert.match(hiSource, /verified:\s*false/);
  assert.match(hiSource, /hiReviewedBy:\s*null/);
  assert.match(hiSource, /dictionary:\s*hiDictionaryStructure/);
});

test('reviewed Hindi fixture is complete, clearly test-only and never shipped', () => {
  assert.equal(fixture.verified, true);
  assert.equal(typeof fixture.hiReviewedBy, 'string');
  assert.ok(fixture.hiReviewedBy.trim().length > 0);
  assert.doesNotMatch(fixture.hiReviewedBy, /[\[\]]/);
  assert.deepEqual(
    Object.keys(fixture.dictionary).sort(),
    Object.keys(enDictionary).sort(),
  );
  for (const key of Object.keys(enDictionary)) {
    assert.equal(typeof fixture.dictionary[key], 'string', `fixture value type: ${key}`);
    assert.ok(fixture.dictionary[key].trim().length > 0, `fixture value empty: ${key}`);
  }
  assert.match(FIXTURE_SENTINEL, /SYNTHETIC-HINDI-FIXTURE-NOT-FOR-PRODUCTION/);

  const publicFiles = walk(path.join(root, 'public'));
  for (const file of publicFiles) {
    assert.equal(
      readFileSync(file, 'utf8').includes(FIXTURE_SENTINEL),
      false,
      `fixture leaked into public: ${path.relative(root, file)}`,
    );
  }
  for (const file of walk(path.join(root, 'src'))) {
    assert.equal(
      readFileSync(file, 'utf8').includes(FIXTURE_SENTINEL),
      false,
      `fixture leaked into src: ${path.relative(root, file)}`,
    );
  }
});

test('review gate requires verified flag, complete named review and full dictionary', () => {
  const gate = read('src/i18n/gate.ts');
  assert.match(gate, /candidate\.verified !== true/);
  assert.match(gate, /typeof candidate\.hiReviewedBy !== 'string'/);
  assert.match(gate, /BRACKET_TOKEN\.test\(reviewer\)/);
  assert.match(gate, /isCompleteDictionary\(candidate\.dictionary\)/);
  assert.match(gate, /Object\.keys\(enDictionary\)\.every/);
  assert.match(gate, /entry\.trim\(\)\.length > 0/);

  const bridge = read('src/i18n/test-bridge.ts');
  assert.match(bridge, /navigator\.webdriver/);
  assert.match(bridge, /isReviewedHiBundle\(candidate\)/);
  assert.match(bridge, /__SAMJHO_TEST_HI_BUNDLE__/);

  const bundle = read('src/i18n/bundle.ts');
  assert.match(bundle, /isReviewedHiBundle\(productionHiBundle\)/);
  assert.match(bundle, /isProductionHiBundleAvailable/);
  assert.match(read('src/app/layout.tsx'), /isProductionHiBundleAvailable\(\)/);
});

test('locale helpers validate en-IN and hi-IN, read samjho:lang and update html lang', () => {
  const types = read('src/i18n/types.ts');
  assert.match(types, /export type Locale = 'en-IN' \| 'hi-IN'/);
  assert.match(types, /DEFAULT_LOCALE: Locale = 'en-IN'/);
  assert.match(types, /value === 'en-IN' \|\| value === 'hi-IN'/);
  assert.match(types, /locale === 'hi-IN' \? 'hi' : 'en'/);

  const storage = read('src/i18n/storage.ts');
  assert.match(storage, /LANG_STORAGE_KEY = 'samjho:lang'/);
  assert.match(storage, /window\.localStorage\.getItem\(LANG_STORAGE_KEY\)/);
  assert.match(storage, /window\.localStorage\.setItem\(LANG_STORAGE_KEY, locale\)/);
  assert.match(storage, /catch/);
  assert.match(storage, /isLocale\(value\) \? value : null/);

  const boot = read('src/i18n/boot.ts');
  assert.match(boot, /localStorage\.getItem\('\$\{LANG_STORAGE_KEY\}'\)/);
  assert.match(boot, /stored==='hi-IN'&&doc\.getAttribute\('data-hi-available'\)==='true'/);
  assert.match(boot, /stored==='en-IN'/);
  assert.match(boot, /doc\.lang=locale==='hi-IN'\?'hi':'en'/);
  assert.match(boot, /data-locale-booting/);
  assert.match(boot, /setTimeout/);
  assert.match(read('src/app/layout.tsx'), /LOCALE_BOOT_SCRIPT/);
  assert.match(read('src/app/layout.tsx'), /data-hi-available=/);

  const provider = read('src/i18n/I18nProvider.tsx');
  assert.match(provider, /readStoredLocale\(\)/);
  assert.match(provider, /writeStoredLocale\(next\)/);
  assert.match(provider, /stopPlayingAudio\(\)/);
  assert.match(provider, /document\.documentElement\.lang = htmlLang\(locale\)/);
  assert.match(provider, /role="status"/);
  assert.match(provider, /aria-live="polite"/);
  assert.match(provider, /if \(locale === 'hi-IN' && hiBundle\) return hiBundle\.dictionary;/);
});

test('language toggle is gated, keyboard accessible, labelled and hides when unavailable', () => {
  const toggle = read('src/components/LanguageToggle.tsx');
  assert.match(toggle, /if \(!hiAvailable\) return null;/);
  assert.match(toggle, /role="group"/);
  assert.match(toggle, /aria-label=\{t\('languageGroupLabel'\)\}/);
  assert.match(toggle, /aria-pressed=\{locale === 'en-IN'\}/);
  assert.match(toggle, /aria-pressed=\{locale === 'hi-IN'\}/);
  assert.match(toggle, /<button/);
  assert.match(toggle, /lang="en"/);
  assert.match(toggle, /lang="hi"/);
  assert.match(toggle, /changeLocale\('en-IN'\)/);
  assert.match(toggle, /changeLocale\('hi-IN'\)/);
  assert.equal(enDictionary.languageGroupLabel, 'Language');
  assert.equal(enDictionary.languageEnglish, 'English');
  assert.equal(enDictionary.languageHindi, 'हिंदी');
  assert.equal(enDictionary.languageStatus, 'Language: English');

  const css = read('src/app/globals.css');
  assert.match(css, /\.lang-toggle__option\[aria-pressed="true"\]\s*\{[^}]*text-decoration:\s*underline/);
  assert.match(css, /\.lang-toggle__option\[aria-pressed="true"\]\s*\{[^}]*font-weight:\s*var\(--fp-fw-semibold\)/);
  assert.match(css, /:where\(a, button, summary, input, select, textarea, \[tabindex\]\):focus-visible\s*\{[^}]*outline:\s*3px solid var\(--fp-focus\)/);
});

test('only samjho:lang and checklist ticks storage keys are used, with no other browser storage', () => {
  const srcFiles = walk(path.join(root, 'src')).filter((file) =>
    /\.(ts|tsx|js|jsx|mjs|css|json)$/.test(file),
  );
  const keys = new Set();
  for (const file of srcFiles) {
    const contents = readFileSync(file, 'utf8');
    for (const match of contents.matchAll(/samjho:[a-z-]+/g)) {
      keys.add(match[0]);
    }
    assert.doesNotMatch(
      contents,
      /sessionStorage|indexedDB|document\.cookie/,
      `${path.relative(root, file)} uses forbidden browser storage`,
    );
    if (/localStorage/.test(contents)) {
      const relative = path.relative(root, file).replaceAll('\\', '/');
      assert.ok(
        [
          'src/i18n/storage.ts',
          'src/i18n/boot.ts',
          'src/lib/checklistTicks.ts',
        ].includes(relative),
        `unexpected localStorage access in ${relative}`,
      );
    }
  }
  assert.deepEqual([...keys].sort(), ['samjho:checklist-ticks', 'samjho:lang']);

  const provider = read('src/i18n/I18nProvider.tsx');
  assert.equal((provider.match(/writeStoredLocale\(/g) ?? []).length, 1);
  assert.match(provider, /stopPlayingAudio\(\);\s*writeStoredLocale\(next\);/);
});

test('built dist ships no unreviewed Hindi copy, fixture data or extra locale storage', () => {
  const distDir = path.join(root, 'dist');
  if (!existsSync(distDir)) return;

  const allowedDevanagari = new Set([brand.nameDevanagari, enDictionary.languageHindi]);
  const extensions = /\.(html|js|css|json|txt)$/;
  const files = walk(distDir).filter((file) => extensions.test(file));
  assert.ok(files.length > 0, 'expected built dist files');

  for (const file of files) {
    const contents = readFileSync(file, 'utf8');
    const relative = path.relative(root, file).replaceAll('\\', '/');
    assert.equal(contents.includes(FIXTURE_SENTINEL), false, `fixture in ${relative}`);
    assert.doesNotMatch(contents, /\[Real Name\]|\[your-real-email\]/, `token in ${relative}`);
    for (const match of contents.matchAll(/[\u0900-\u097F]+/g)) {
      assert.ok(
        allowedDevanagari.has(match[0]),
        `unreviewed Devanagari token in ${relative}: ${match[0]}`,
      );
    }
  }

  const htmlFiles = files.filter((file) => file.endsWith('.html'));
  assert.ok(htmlFiles.length >= 7, 'expected built route HTML files');
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    assert.match(html, /<html[^>]*lang="en"/);
    assert.match(html, /data-hi-available="false"/);
    assert.doesNotMatch(html, /aria-pressed=/);
  }
});
