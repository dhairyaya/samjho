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

function formatEn(key) {
  return enDictionary[key].replace(/\{appName\}/g, brand.name);
}

test('five routes and the 404 page exist with distinct titles from brand config', () => {
  const routes = [
    { file: 'src/app/page.tsx', key: 'homeTitle', title: `Home — ${brand.name}` },
    {
      file: 'src/app/checklist/page.tsx',
      key: 'checklistTitle',
      title: `First bank account checklist — ${brand.name}`,
    },
    {
      file: 'src/app/cheque/page.tsx',
      key: 'chequeTitle',
      title: `Cheque walkthrough — ${brand.name}`,
    },
    {
      file: 'src/app/schemes/page.tsx',
      key: 'schemesTitle',
      title: `Scheme decoder — ${brand.name}`,
    },
    { file: 'src/app/about/page.tsx', key: 'aboutTitle', title: `About — ${brand.name}` },
  ];

  const titles = new Set();
  for (const route of routes) {
    assert.ok(existsSync(path.join(root, route.file)), `missing route: ${route.file}`);
    const source = read(route.file);
    assert.match(source, /from ['"]@\/i18n\/en['"]/);
    assert.match(source, /from ['"]@\/i18n\/format['"]/);
    assert.match(
      source,
      new RegExp(`title:\\s*\\{\\s*absolute:\\s*formatMessage\\(enDictionary\\.${route.key}\\)\\s*\\}`),
    );
    assert.equal(formatEn(route.key), route.title);
    titles.add(route.title);
  }
  assert.equal(titles.size, 5, 'route titles must be distinct');

  const format = read('src/i18n/format.ts');
  assert.match(format, /from ['"]@\/config\/brand\.json['"]/);

  const notFound = read('src/app/not-found.tsx');
  assert.match(notFound, /formatMessage\(enDictionary\.homeTitle\)/);
  assert.match(notFound, /<HomeContent\s+showHomeLink\b/);
  assert.match(notFound, /initialEntries=\{initialEntries\}/);
  const homeContent = read('src/components/HomeContent.tsx');
  assert.match(homeContent, /data-testid="not-found-home-link"/);
  assert.match(homeContent, /href="\/"/);
  assert.match(homeContent, /\{t\('navHome'\)\}/);
});

test('root layout provides one shell with landmarks, skip link, header, banner and footer', () => {
  const layout = read('src/app/layout.tsx');
  assert.match(layout, /<SkipLink\s*\/>/);
  assert.match(layout, /<Header\s*\/>/);
  assert.match(layout, /<BannerRegion\s*\/>/);
  assert.match(layout, /<main\s+id="main"\s+tabIndex=\{-1\}/);
  assert.match(layout, /<Footer\s*\/>/);
  assert.match(layout, /<LocaleProvider>/);
  assert.match(layout, /<DocumentTitle\s*\/>/);
  assert.match(layout, /LOCALE_BOOT_SCRIPT/);
  assert.match(layout, /data-hi-available=/);

  assert.ok(layout.indexOf('<SkipLink') < layout.indexOf('<Header'), 'skip link must precede header');
  assert.ok(layout.indexOf('<Header') < layout.indexOf('<BannerRegion'));
  assert.ok(layout.indexOf('<BannerRegion') < layout.indexOf('<main'));
  assert.ok(layout.indexOf('<main') < layout.indexOf('<Footer'));

  const skip = read('src/components/SkipLink.tsx');
  assert.match(skip, /<a[^>]*href="#main"/);
  assert.match(skip, /\{t\('skipToContent'\)\}/);
  assert.equal(enDictionary.skipToContent, 'Skip to content');

  const header = read('src/components/Header.tsx');
  assert.match(header, /<header\b/);
  assert.ok((header.match(/<header\b/g) ?? []).length === 1);
  assert.match(header, /<BrandLink\s*\/>/);
  assert.match(header, /<PrimaryNav\s*\/>/);

  const nav = read('src/components/PrimaryNav.tsx');
  assert.match(nav, /<nav[^>]*aria-label=\{t\('navLabel'\)\}/);
  assert.match(nav, /aria-current=\{active \? 'page' : undefined\}/);
  assert.match(nav, /href:\s*'\/'/);
  assert.match(nav, /href:\s*'\/about'/);
  assert.match(nav, /labelKey:\s*'navHome'/);
  assert.match(nav, /labelKey:\s*'navAbout'/);
  assert.match(nav, /<LanguageToggle\s*\/>/);
  assert.equal(enDictionary.navLabel, 'Primary');
  assert.equal(enDictionary.navHome, 'Home');
  assert.equal(enDictionary.navAbout, 'About');

  const brandLink = read('src/components/BrandLink.tsx');
  assert.match(brandLink, /from ['"]@\/config\/brand\.json['"]/);
  assert.match(brandLink, /brand\.nameDevanagari/);
  assert.match(brandLink, /locale === 'hi-IN'/);
  assert.match(brandLink, /lang=\{isHindi \? 'hi' : undefined\}/);
  assert.match(brandLink, /t\('brandHomeLabel', \{ appName: wordmark, home: homeLabel \}\)/);
  assert.match(brandLink, /<ClearedTick\b/);
  assert.equal(enDictionary.brandHomeLabel, '{appName} — {home}');

  const mark = read('src/components/ClearedTick.tsx');
  assert.match(mark, /aria-hidden="true"/);
  assert.match(mark, /strokeWidth="2"/);
  assert.match(mark, /strokeLinecap="round"/);
  assert.match(mark, /strokeLinejoin="round"/);
  assert.match(mark, /currentColor/);

  const footer = read('src/components/Footer.tsx');
  assert.match(footer, /<footer\b/);
  assert.ok((footer.match(/<footer\b/g) ?? []).length === 1);
  assert.match(footer, /\{t\('footerTrustLine'\)\}/);
  assert.match(footer, /href="\/about"/);
  assert.match(footer, /href="\/about#corrections"/);
  assert.match(footer, /\{t\('navAbout'\)\}/);
  assert.match(footer, /\{t\('footerReportCorrection'\)\}/);
  assert.doesNotMatch(footer, /mailto:|[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  assert.equal(enDictionary.footerTrustLine, 'Independent guide. Not a government website.');
  assert.equal(enDictionary.footerReportCorrection, 'Report a correction');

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
  assert.match(css, /\.lang-toggle__option\s*\{[^}]*min-height:\s*var\(--fp-touch-min\)/);
  assert.match(css, /\.lang-toggle\s*\{[^}]*gap:\s*var\(--fp-touch-gap\)/);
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
  assert.match(notice, /\{t\('recheckHeading'\)\}/);
  assert.match(notice, /\{t\('recheckCopy'\)\}/);
  assert.match(notice, /href="\/"/);
  assert.match(notice, /\{t\('navHome'\)\}/);
  assert.equal(enDictionary.recheckHeading, 'Being re-checked');
  assert.equal(
    enDictionary.recheckCopy,
    'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.',
  );

  for (const [feature, file] of [
    ['checklist', 'src/app/checklist/page.tsx'],
    ['cheque', 'src/app/cheque/page.tsx'],
    ['schemes', 'src/app/schemes/page.tsx'],
  ]) {
    const source = read(file);
    assert.match(source, /<FeatureGate\s+feature="[a-z]+">/);
    assert.match(source, new RegExp(`<FeatureGate\\s+feature="${feature}">`));
  }

  const aboutPage = read('src/app/about/page.tsx');
  assert.match(aboutPage, /<AboutView\s*\/>/);
  const aboutView = read('src/components/AboutView.tsx');
  assert.match(aboutView, /id="corrections"/);
  assert.match(aboutView, /\{t\('aboutHeading'\)\}/);
  assert.match(aboutView, /\{t\('aboutCorrectionsHeading'\)\}/);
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
