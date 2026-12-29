import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const brand = JSON.parse(readFileSync(path.join(root, 'src/config/brand.json'), 'utf8'));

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

function extractAbsoluteTitle(source) {
  const match = source.match(/title:\s*\{\s*absolute:\s*`([^`]+)`\s*\}/);
  assert.ok(match, 'expected a metadata title absolute template literal');
  return match[1].replace(/\$\{brand\.name\}/g, brand.name);
}

test('five routes and the 404 page exist with distinct titles from brand config', () => {
  const routes = [
    { file: 'src/app/page.tsx', title: `Home — ${brand.name}` },
    { file: 'src/app/checklist/page.tsx', title: `First bank account checklist — ${brand.name}` },
    { file: 'src/app/cheque/page.tsx', title: `Cheque walkthrough — ${brand.name}` },
    { file: 'src/app/schemes/page.tsx', title: `Scheme decoder — ${brand.name}` },
    { file: 'src/app/about/page.tsx', title: `About — ${brand.name}` },
  ];

  const titles = new Set();
  for (const route of routes) {
    assert.ok(existsSync(path.join(root, route.file)), `missing route: ${route.file}`);
    const source = read(route.file);
    assert.match(source, /from ['"]@\/config\/brand\.json['"]/);
    const title = extractAbsoluteTitle(source);
    assert.equal(title, route.title);
    titles.add(title);
  }
  assert.equal(titles.size, 5, 'route titles must be distinct');

  const notFound = read('src/app/not-found.tsx');
  assert.equal(extractAbsoluteTitle(notFound), `Home — ${brand.name}`);
  assert.match(notFound, /href="\/"/);
  assert.match(notFound, />\s*Home\s*</);
  assert.match(notFound, /from ['"]@\/config\/brand\.json['"]/);
});

test('root layout provides one shell with landmarks, skip link, header, banner and footer', () => {
  const layout = read('src/app/layout.tsx');
  assert.match(layout, /<SkipLink\s*\/>/);
  assert.match(layout, /<Header\s*\/>/);
  assert.match(layout, /<BannerRegion\s*\/>/);
  assert.match(layout, /<main\s+id="main"\s+tabIndex=\{-1\}/);
  assert.match(layout, /<Footer\s*\/>/);

  assert.ok(layout.indexOf('<SkipLink') < layout.indexOf('<Header'), 'skip link must precede header');
  assert.ok(layout.indexOf('<Header') < layout.indexOf('<BannerRegion'));
  assert.ok(layout.indexOf('<BannerRegion') < layout.indexOf('<main'));
  assert.ok(layout.indexOf('<main') < layout.indexOf('<Footer'));

  const skip = read('src/components/SkipLink.tsx');
  assert.match(skip, /<a[^>]*href="#main"/);
  assert.match(skip, />\s*Skip to content\s*</);

  const header = read('src/components/Header.tsx');
  assert.match(header, /<header\b/);
  assert.ok((header.match(/<header\b/g) ?? []).length === 1);
  assert.match(header, /<BrandLink\s*\/>/);
  assert.match(header, /<PrimaryNav\s*\/>/);

  const nav = read('src/components/PrimaryNav.tsx');
  assert.match(nav, /<nav[^>]*aria-label="Primary"/);
  assert.match(nav, /aria-current=\{active \? 'page' : undefined\}/);
  assert.match(nav, /href:\s*'\/'/);
  assert.match(nav, /href:\s*'\/about'/);
  assert.match(nav, /label:\s*'Home'/);
  assert.match(nav, /label:\s*'About'/);

  const brandLink = read('src/components/BrandLink.tsx');
  assert.match(brandLink, /from ['"]@\/config\/brand\.json['"]/);
  assert.match(brandLink, /brand\.nameDevanagari/);
  assert.match(brandLink, /lang=\{isHindi \? 'hi' : undefined\}/);
  assert.match(brandLink, /aria-label=\{`\$\{wordmark\} — \$\{homeLabel\}`\}/);
  assert.match(brandLink, /<ClearedTick\b/);

  const mark = read('src/components/ClearedTick.tsx');
  assert.match(mark, /aria-hidden="true"/);
  assert.match(mark, /strokeWidth="2"/);
  assert.match(mark, /strokeLinecap="round"/);
  assert.match(mark, /strokeLinejoin="round"/);
  assert.match(mark, /currentColor/);

  const footer = read('src/components/Footer.tsx');
  assert.match(footer, /<footer\b/);
  assert.ok((footer.match(/<footer\b/g) ?? []).length === 1);
  assert.match(footer, /Independent guide\. Not a government website\./);
  assert.match(footer, /href="\/about"/);
  assert.match(footer, /href="\/about#corrections"/);
  assert.match(footer, />\s*Report a correction\s*</);
  assert.doesNotMatch(footer, /mailto:|@/);

  const banner = read('src/components/BannerRegion.tsx');
  assert.match(banner, /banner-region/);
});

test('shell stays light-only, non-sticky and free of forbidden chrome', () => {
  const header = read('src/components/Header.tsx');
  const nav = read('src/components/PrimaryNav.tsx');
  const layout = read('src/app/layout.tsx');
  const css = read('src/app/globals.css');

  for (const source of [header, nav, layout]) {
    assert.doesNotMatch(source, /<input\b/i);
    assert.doesNotMatch(source, /type="search"/i);
    assert.doesNotMatch(source, /theme/i);
    assert.doesNotMatch(source, /share/i);
    assert.doesNotMatch(source, /install/i);
    assert.doesNotMatch(source, /account|login/i);
    assert.doesNotMatch(source, /hamburger/i);
  }

  assert.doesNotMatch(css, /prefers-color-scheme/i);
  assert.doesNotMatch(css, /data-theme/i);
  assert.doesNotMatch(css, /color-scheme:\s*dark/i);
  assert.doesNotMatch(css, /\.site-header\s*\{[^}]*position:\s*(sticky|fixed)/i);
  assert.match(css, /color-scheme:\s*light/);
  assert.match(css, /--fp-z-skip/);
  assert.match(css, /safe-area-inset-top/);
  assert.match(css, /safe-area-inset-left/);
  assert.match(css, /safe-area-inset-right/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /@media\s*\(max-width:\s*359px\)/);
});

test('feature routes are gated and hidden state renders only the neutral notice', () => {
  const availability = read('src/lib/availability.ts');
  assert.match(availability, /checklist:\s*false/);
  assert.match(availability, /cheque:\s*false/);
  assert.match(availability, /schemes:\s*false/);

  const gate = read('src/components/FeatureGate.tsx');
  assert.match(gate, /isFeatureAvailable\(feature\)/);
  assert.match(gate, /<RecheckNotice\s*\/>/);

  const notice = read('src/components/RecheckNotice.tsx');
  assert.match(
    notice,
    /Some details are being re-checked, so they are hidden until verified\.\s*Check the official source or come back later\./,
  );
  assert.match(notice, /href="\/"/);
  assert.match(notice, />\s*Home\s*</);

  for (const [feature, file] of [
    ['checklist', 'src/app/checklist/page.tsx'],
    ['cheque', 'src/app/cheque/page.tsx'],
    ['schemes', 'src/app/schemes/page.tsx'],
  ]) {
    const source = read(file);
    assert.match(source, /<FeatureGate\s+feature="[a-z]+">/);
    assert.match(source, new RegExp(`<FeatureGate\\s+feature="${feature}">`));
  }

  assert.match(read('src/app/about/page.tsx'), /id="corrections"/);
});

test('app source contains no banned status strings', () => {
  const banned = [/UNVERIFIED/i, /\bTODO\b/i, /\bTBD\b/i, /\blorem\b/i, /placeholder/i, /coming soon/i];
  for (const file of walk(path.join(root, 'src'))) {
    if (!/\.(ts|tsx|js|jsx|mjs|css|json)$/.test(file)) continue;
    const contents = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.doesNotMatch(
        contents,
        pattern,
        `${path.relative(root, file)} contains banned string ${pattern}`,
      );
    }
  }
});
