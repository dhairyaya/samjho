import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileContent } from '../../scripts/compile-content.mjs';
import {
  APPROVED_SCHEME_IDS,
  RUNTIME_FLOORS,
  selectSchemesRuntime,
} from '../../src/lib/featureAvailability.ts';
import { sanitizeSchemesContent } from '../../src/lib/schemeContent.ts';
import { SCHEME_TEST_STATE_KEY } from '../../src/lib/schemeTestBridge.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const verifiedFixture = path.join(root, 'tests', 'fixtures', 'content-verified');
const FIXED_NOW = '2026-12-30';
const BOUNDARY = '2027-02-15';
const AFTER_BOUNDARY = '2027-02-16';
const AFTER_EXPIRY = '2027-02-16';

const enDictionary = JSON.parse(
  fs.readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);
const hiDictionary = JSON.parse(
  fs.readFileSync(path.join(root, 'src/i18n/locales/hi-IN.json'), 'utf8'),
);
const hiFixture = JSON.parse(
  fs.readFileSync(path.join(root, 'tests/fixtures/hindi-reviewed-bundle.json'), 'utf8'),
);

const compiledFixture = compileContent({ root: verifiedFixture, now: FIXED_NOW }).compiled;

function clone(value) {
  return structuredClone(value);
}

function fixtureSelection(now = FIXED_NOW, mutate) {
  const data = clone(compiledFixture);
  mutate?.(data);
  return selectSchemesRuntime(data, now);
}

test('scheme card copy keys exist in English, stay empty in production Hindi and are filled in the synthetic fixture', () => {
  assert.equal(enDictionary.schemesResultsHeading, 'Schemes');
  assert.equal(enDictionary.schemeWhoLabel, 'Who it helps');
  assert.equal(enDictionary.schemeCatchLabel, 'The catch');
  assert.equal(enDictionary.schemeBenefitLabel, 'Actual benefit');
  assert.equal(enDictionary.schemeChecked, 'Checked {date}');

  for (const key of [
    'schemesResultsHeading',
    'schemeWhoLabel',
    'schemeCatchLabel',
    'schemeBenefitLabel',
    'schemeChecked',
  ]) {
    assert.equal(hiDictionary[key], '', `production Hindi must stay empty: ${key}`);
    assert.equal(typeof hiFixture.dictionary[key], 'string', `fixture type: ${key}`);
    assert.ok(hiFixture.dictionary[key].trim().length > 0, `fixture empty: ${key}`);
  }
});

test('scheme render guard keeps verified cards in content order with resolved sources', () => {
  const selection = fixtureSelection();
  assert.equal(selection.available, true);
  const content = sanitizeSchemesContent(selection.content, FIXED_NOW);
  assert.ok(content);
  assert.deepEqual(
    content.schemes.map((scheme) => scheme.id),
    [...APPROVED_SCHEME_IDS],
  );
  assert.equal(content.schemes.length, 5);
  assert.equal(content.sources.sourceCount, 1);
  assert.equal(content.sources.entries[0].id, 'src-fixture-scheme');
  for (const scheme of content.schemes) {
    assert.equal(scheme.verifiedOn, '2026-12-28');
    assert.equal(scheme.officialUrl, 'https://www.myscheme.gov.in/fixture-test-page');
  }

  const reordered = clone(selection.content);
  reordered.schemes.reverse();
  const reversed = sanitizeSchemesContent(reordered, FIXED_NOW);
  assert.ok(reversed);
  assert.deepEqual(
    reversed.schemes.map((scheme) => scheme.id),
    [...APPROVED_SCHEME_IDS].reverse(),
  );
});

test('scheme render guard drops unknown, unverified, malformed and expired records then enforces the floor', () => {
  const selection = fixtureSelection();
  assert.equal(selection.available, true);

  for (const mutate of [
    (scheme) => {
      scheme.id = 'pm-vidyalaxmi';
    },
    (scheme) => {
      scheme.status = 'unverified';
    },
    (scheme) => {
      scheme.name['en-IN'] = 'Malformed [Real Name]';
    },
    (scheme) => {
      scheme.officialUrl = 'http://www.myscheme.gov.in/fixture-test-page';
    },
    (scheme) => {
      scheme.recheckBy = '2026-12-29';
    },
    (scheme) => {
      scheme.fit.gender = 'kids';
    },
  ]) {
    const content = clone(selection.content);
    mutate(content.schemes[0]);
    const sanitized = sanitizeSchemesContent(content, FIXED_NOW);
    assert.ok(sanitized);
    assert.equal(sanitized.schemes.length, 4);
    assert.equal(
      sanitized.schemes.some((scheme) => scheme.id === content.schemes[0].id),
      false,
    );
  }

  const twoDropped = clone(selection.content);
  twoDropped.schemes[0].status = 'unverified';
  twoDropped.schemes[1].id = 'unknown-card';
  const remaining = sanitizeSchemesContent(twoDropped, FIXED_NOW);
  assert.ok(remaining);
  assert.equal(remaining.schemes.length, 3);

  const belowFloor = clone(selection.content);
  belowFloor.schemes[0].status = 'unverified';
  belowFloor.schemes[1].status = 'unverified';
  belowFloor.schemes[2].status = 'unverified';
  assert.equal(sanitizeSchemesContent(belowFloor, FIXED_NOW), null);
  assert.equal(RUNTIME_FLOORS.schemes.minCards, 3);

  const badSource = clone(selection.content);
  badSource.sources.entries[0].url = 'https://www.india.gov.in/unbacked';
  assert.equal(sanitizeSchemesContent(badSource, FIXED_NOW), null);
});

test('scheme runtime selection expires cards individually and hides below three', () => {
  const earlier = (data, count) => {
    for (let index = 0; index < data.schemes.length; index += 1) {
      data.schemes[index].recheckBy =
        index < count ? BOUNDARY : '2027-03-15';
    }
  };

  const four = fixtureSelection(AFTER_BOUNDARY, (data) => earlier(data, 1));
  assert.equal(four.available, true);
  assert.equal(four.content.schemes.length, 4);
  const sanitizedFour = sanitizeSchemesContent(four.content, AFTER_BOUNDARY);
  assert.ok(sanitizedFour);
  assert.equal(sanitizedFour.schemes.length, 4);
  assert.equal(
    sanitizedFour.schemes.some((scheme) => scheme.id === compiledFixture.schemes[0].id),
    false,
  );

  const three = fixtureSelection(AFTER_BOUNDARY, (data) => earlier(data, 2));
  assert.equal(three.available, true);
  assert.equal(three.content.schemes.length, 3);
  assert.ok(sanitizeSchemesContent(three.content, AFTER_BOUNDARY));

  const two = fixtureSelection(AFTER_BOUNDARY, (data) => earlier(data, 3));
  assert.equal(two.available, false);
  assert.equal(two.reason, 'below-runtime-floor');

  const hidden = fixtureSelection(AFTER_EXPIRY);
  assert.equal(hidden.available, false);
  assert.equal(hidden.content, null);
  assert.equal(hidden.reason, 'below-runtime-floor');
});

test('scheme availability snapshot, gate and test bridge stay wired behind webdriver', () => {
  const availability = fs.readFileSync(path.join(root, 'src/lib/schemeAvailability.ts'), 'utf8');
  assert.match(availability, /getFeatureAvailability/);
  assert.match(availability, /getCompiledContent\(\)/);
  assert.match(availability, /getSchemeSelectionSnapshot/);
  assert.match(availability, /below-launch-floor|HIDDEN_NOTICE/);

  const bridge = fs.readFileSync(path.join(root, 'src/lib/schemeTestBridge.ts'), 'utf8');
  assert.match(bridge, /navigator\.webdriver/);
  assert.match(bridge, /__SAMJHO_TEST_SCHEME_STATE__/);
  assert.match(bridge, /normalizeSelection/);
  assert.equal(SCHEME_TEST_STATE_KEY, '__SAMJHO_TEST_SCHEME_STATE__');

  const gate = fs.readFileSync(path.join(root, 'src/components/SchemeAvailabilityGate.tsx'), 'utf8');
  assert.match(gate, /getTestInjectedSchemeSelection/);
  assert.match(gate, /RecheckNotice/);

  const routing = fs.readFileSync(path.join(root, 'src/components/FeatureGate.tsx'), 'utf8');
  assert.match(routing, /SchemeAvailabilityGate/);
  const page = fs.readFileSync(path.join(root, 'src/app/schemes/page.tsx'), 'utf8');
  assert.match(page, /getSchemeSelectionSnapshot/);
  assert.match(page, /SchemeAvailabilityGate|FeatureGate/);

  const card = fs.readFileSync(path.join(root, 'src/components/SchemeCard.tsx'), 'utf8');
  assert.match(card, /<details/);
  assert.match(card, /<summary/);
  assert.match(card, /data-testid={`scheme-card-/);
  assert.match(card, /data-testid={`scheme-summary-/);
  assert.match(card, /data-testid={`scheme-catch-/);
  assert.match(card, /data-testid={`scheme-benefit-/);
  assert.match(card, /testId={`scheme-link-/);
  assert.match(card, /offlineTestId="link-offline-notice"/);
  assert.match(card, /data-testid={`scheme-checked-/);
  assert.doesNotMatch(card, /localStorage|sessionStorage|indexedDB|document\.cookie/);
  assert.doesNotMatch(card, /audio/i);
});
