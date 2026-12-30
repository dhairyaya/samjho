import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  HOME_FEATURE_DEFINITIONS,
  buildHomeEntries,
  resolveHomeEntries,
} from '../../src/lib/homeEntries.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const enDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function avail(...ids) {
  return {
    checklist: { available: ids.includes('checklist') },
    cheque: { available: ids.includes('cheque') },
    schemes: { available: ids.includes('schemes') },
  };
}

test('home feature definitions keep fixed order, routes and required copy keys', () => {
  assert.deepEqual(
    HOME_FEATURE_DEFINITIONS.map((entry) => entry.id),
    ['checklist', 'cheque', 'schemes'],
  );
  assert.deepEqual(
    HOME_FEATURE_DEFINITIONS.map((entry) => entry.href),
    ['/checklist', '/cheque', '/schemes'],
  );
  assert.equal(enDictionary[homeKey('checklist', 'titleKey')], 'First bank account checklist');
  assert.equal(enDictionary[homeKey('cheque', 'titleKey')], 'Cheque walkthrough');
  assert.equal(enDictionary[homeKey('schemes', 'titleKey')], 'Scheme decoder');
});

function homeKey(id, property) {
  return HOME_FEATURE_DEFINITIONS.find((entry) => entry.id === id)[property];
}

test('buildHomeEntries renders 01-03 in fixed order and re-packs numerals for partial visibility', () => {
  const all = buildHomeEntries(avail('checklist', 'cheque', 'schemes'));
  assert.deepEqual(
    all.map((entry) => [entry.id, entry.numeral, entry.href]),
    [
      ['checklist', '01', '/checklist'],
      ['cheque', '02', '/cheque'],
      ['schemes', '03', '/schemes'],
    ],
  );

  const firstAndThird = buildHomeEntries(avail('checklist', 'schemes'));
  assert.deepEqual(
    firstAndThird.map((entry) => [entry.id, entry.numeral]),
    [
      ['checklist', '01'],
      ['schemes', '02'],
    ],
  );

  const onlyCheque = buildHomeEntries(avail('cheque'));
  assert.deepEqual(
    onlyCheque.map((entry) => [entry.id, entry.numeral]),
    [['cheque', '01']],
  );

  const onlySchemes = buildHomeEntries(avail('schemes'));
  assert.deepEqual(
    onlySchemes.map((entry) => [entry.id, entry.numeral]),
    [['schemes', '01']],
  );

  const none = buildHomeEntries(avail());
  assert.deepEqual(none, []);
});

test('home availability fails closed on malformed input and loader errors', () => {
  for (const value of [null, undefined, 'x', 42, [], {}, { checklist: true }]) {
    assert.deepEqual(buildHomeEntries(value), []);
  }
  assert.deepEqual(
    buildHomeEntries({
      checklist: { available: 'true' },
      cheque: { available: 1 },
      schemes: {},
    }),
    [],
  );

  const throwing = {};
  Object.defineProperty(throwing, 'checklist', {
    get() {
      throw new Error('boom');
    },
  });
  assert.deepEqual(buildHomeEntries(throwing), []);

  assert.deepEqual(
    resolveHomeEntries(() => {
      throw new Error('content module failed');
    }),
    [],
  );
  assert.deepEqual(
    resolveHomeEntries(() => avail('cheque')),
    buildHomeEntries(avail('cheque')),
  );
});

test('Home English copy matches the fixed drafts and stays count-agnostic', () => {
  assert.equal(
    enDictionary.homeH1,
    'Plain-language help for your first bank account, a cheque, and the schemes you keep hearing about.',
  );
  assert.equal(enDictionary.homeTrustLine, 'Independent guide. Not a government website.');
  assert.equal(enDictionary.recheckHeading, 'Being re-checked');
  assert.equal(
    enDictionary.recheckCopy,
    'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.',
  );
  assert.equal(
    enDictionary.homeChecklistOneLiner,
    "Here's what to carry. Tick it off as you pack.",
  );
  assert.equal(
    enDictionary.homeChecklistWhatYouGet,
    'What to carry, what it costs, what to watch for',
  );
  assert.equal(
    enDictionary.homeChequeOneLiner,
    'Tap a field on the cheque. The tip opens below, with audio.',
  );
  assert.equal(
    enDictionary.homeChequeWhatYouGet,
    'Tap any field to see what goes there; listen in English or Hinglish',
  );
  assert.equal(
    enDictionary.homeSchemesOneLiner,
    'Every scheme has a catch. It stays on the card — not hidden in the fine print.',
  );
  assert.equal(
    enDictionary.homeSchemesWhatYouGet,
    'Verified schemes, with the catch on every card',
  );
  assert.equal(enDictionary.homeHowWeCheckHeading, "How we check what's here");
  assert.equal(
    enDictionary.homeHowWeCheckBody,
    "Every fact here has a source link and the date it was last checked. If we can't check something — or a check is overdue — we hide it.",
  );
  assert.equal(enDictionary.homeHowWeCheckLink, "How we check what's here");

  const homeCopy = Object.entries(enDictionary)
    .filter(([key]) => key.startsWith('home') || key.startsWith('recheck'))
    .map(([, value]) => value)
    .join('\n');
  assert.doesNotMatch(homeCopy, /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i);
  assert.doesNotMatch(homeCopy, /\b\d+\s+(?:schemes|fields|steps|cards|sources)\b/i);
  assert.doesNotMatch(enDictionary.homeHowWeCheckBody, /UNVERIFIED/i);
});

test('Home source implements one link per entry, decorative numerals and icons, and fixed states', () => {
  const home = read('src/components/HomeContent.tsx');
  assert.match(home, /<section className="home-intro"/);
  assert.match(home, /data-testid="home-trust-line"/);
  assert.match(home, /<h1 className="home-title">\{t\('homeH1'\)\}<\/h1>/);
  assert.match(home, /<ol className="home-features"/);
  assert.ok((home.match(/<a\b/g) ?? []).length >= 3);
  assert.match(home, /data-testid="home-entry"/);
  assert.match(home, /<span className="home-feature__num" aria-hidden="true">/);
  assert.match(home, /<HomeFeaturePictogram/);
  assert.match(home, /<h2 className="home-feature__title">\{t\(entry\.titleKey\)\}<\/h2>/);
  assert.doesNotMatch(home, /<button\b/i);
  assert.match(home, /data-testid="home-recheck-notice"/);
  assert.match(home, /\{t\('recheckCopy'\)\}/);
  assert.doesNotMatch(home, /<h1[^>]*>\{t\('recheckHeading'\)\}/);
  assert.match(home, /data-testid="home-how-we-check"/);
  assert.match(home, /\{t\('homeHowWeCheckBody'\)\}/);
  assert.match(home, /href="\/about#verification"/);
  assert.match(home, /\{t\('homeHowWeCheckLink'\)\}/);
  assert.match(home, /data-testid="not-found-home-link"/);
  assert.match(home, /initialEntries/);
  assert.doesNotMatch(home, /skeleton|spinner|loading/i);
  assert.doesNotMatch(home, /homeKicker|homeNote|info-note/);

  const pictogram = read('src/components/HomeFeaturePictogram.tsx');
  assert.match(pictogram, /'aria-hidden': true/);
  assert.match(pictogram, /focusable: 'false'/);
  assert.match(pictogram, /feature === 'checklist'/);
  assert.match(pictogram, /feature === 'cheque'/);
  assert.match(pictogram, /schemes/);

  const page = read('src/app/page.tsx');
  assert.match(page, /getHomeFeatureEntries\(\)/);
  assert.match(page, /initialEntries=\{initialEntries\}/);
  const notFound = read('src/app/not-found.tsx');
  assert.match(notFound, /getHomeFeatureEntries\(\)/);
  assert.match(notFound, /<HomeContent\s+showHomeLink\b/);
});

test('Home CSS keeps flat notebook entries, readable targets and no shadows or load animation', () => {
  const css = read('src/app/globals.css');
  const homeRules = css.slice(css.indexOf('/* Home intro */'), css.indexOf('/* About sections */'));
  assert.ok(homeRules.length > 0, 'expected Home CSS section');

  assert.match(homeRules, /\.home-features\s*\{[^}]*background:\s*var\(--fp-surface\)/);
  assert.match(homeRules, /\.home-features\s*\{[^}]*border:\s*1px solid var\(--fp-border\)/);
  assert.match(homeRules, /\.home-features\s*\{[^}]*border-radius:\s*var\(--fp-radius-card\)/);
  assert.match(homeRules, /\.home-feature \+ \.home-feature\s*\{[^}]*border-top:\s*1px solid var\(--fp-border\)/);
  assert.match(homeRules, /\.home-feature__link\s*\{[^}]*min-height:\s*96px/);
  assert.match(homeRules, /\.home-feature__link\s*\{[^}]*touch-action:\s*manipulation/);
  assert.match(homeRules, /\.home-feature__num\s*\{[^}]*var\(--fp-highlight\)/);
  assert.match(homeRules, /\.home-feature__num\s*\{[^}]*font-variant-numeric:\s*tabular-nums/);
  assert.match(homeRules, /\.home-how__link\s*\{[^}]*min-height:\s*var\(--fp-touch-min\)/);
  assert.doesNotMatch(homeRules, /box-shadow|text-shadow|animation:|@keyframes|transition:/);
});
