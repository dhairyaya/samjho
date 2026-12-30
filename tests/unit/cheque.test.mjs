import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { compileContent } from '../../scripts/compile-content.mjs';
import {
  P1_CHEQUE_FIELDS,
  WAIVER_IDS,
  selectChequeRuntime,
} from '../../src/lib/featureAvailability.ts';
import { sanitizeChequeContent } from '../../src/lib/chequeContent.ts';
import {
  CHEQUE_BOARD_HEIGHT,
  CHEQUE_BOARD_HEIGHT_WITHOUT_MICR,
  CHEQUE_GEOMETRY,
  CHEQUE_SLOT_MAX,
  CHEQUE_SLOT_MIN,
  getChequeBoardHeight,
  getChequeGeometry,
  layoutChequeLabel,
  rectsOverlap,
} from '../../src/lib/chequeDiagram.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const enDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);
const chequeFixture = JSON.parse(
  readFileSync(
    path.join(root, 'tests/fixtures/content-verified/cheque.json'),
    'utf8',
  ),
);
const FIXED_NOW = '2026-12-30';
const EXPECTED_FIELD_IDS = [
  'date',
  'payee',
  'amount-figures',
  'amount-words',
  'crossing',
  'signature',
  'cheque-number',
  'micr-band',
];
const compiledFixture = compileContent({
  root: path.join(root, 'tests', 'fixtures', 'content-verified'),
  now: FIXED_NOW,
}).compiled;

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function selectFixture(compiled = compiledFixture, now = FIXED_NOW) {
  const selection = selectChequeRuntime(compiled, now);
  assert.equal(selection.available, true);
  return selection;
}

function makeP1Compiled() {
  const data = structuredClone(compiledFixture);
  data.cheque.fields = data.cheque.fields.filter((field) =>
    P1_CHEQUE_FIELDS.includes(field.id),
  );
  const ids = new Set(data.cheque.fields.map((field) => field.id));
  data.audio = data.audio.filter((entry) => ids.has(entry.fieldId));
  data.waivers = [
    {
      id: WAIVER_IDS.p1ChequeSixFields,
      recordedBy: 'Fixture Owner (test only)',
      recordedOn: '2026-12-29',
      note: 'Fixture P1 waiver for tests',
    },
  ];
  return data;
}

test('cheque English UI copy matches the fixed labels without counts', () => {
  assert.equal(enDictionary.chequeSampleLabel, 'Sample — not a real cheque');
  assert.equal(enDictionary.chequeSampleMark, 'SAMPLE');
  assert.equal(
    enDictionary.chequeSvgTitle,
    'Blank sample cheque diagram — not a real cheque',
  );
  assert.equal(
    enDictionary.chequeSvgDesc,
    'Schematic layout of a typical Indian cheque with the fields labelled, drawn blank with fictional numbers, no real bank details.',
  );
  assert.equal(
    enDictionary.chequeDisclaimer,
    "This is a drawing to learn from. It is not a real cheque or a bank's form. Layout varies by bank.",
  );
  assert.equal(enDictionary.chequeFieldsHeading, 'Fields on a cheque');
  assert.equal(
    enDictionary.chequeListHint,
    'Tap a field on the cheque or choose one from the list.',
  );
  assert.equal(enDictionary.chequeSelectedLabel, 'Selected');

  for (const key of [
    'chequeSampleLabel',
    'chequeSampleMark',
    'chequeSvgTitle',
    'chequeSvgDesc',
    'chequeDisclaimer',
    'chequeFieldsHeading',
    'chequeListHint',
    'chequeSelectedLabel',
    'chequeLead',
  ]) {
    assert.doesNotMatch(enDictionary[key], /\b\d+\b/, `${key} must not contain counts`);
    assert.doesNotMatch(
      enDictionary[key],
      /unverified|\btodo\b|\btbd\b|lorem|placeholder|coming soon/i,
    );
  }
});

test('cheque hotspots cover 44 px targets, never overlap and keep amount fields apart', () => {
  assert.equal(CHEQUE_SLOT_MIN, 1);
  assert.equal(CHEQUE_SLOT_MAX, 8);
  assert.deepEqual(Object.keys(CHEQUE_GEOMETRY), [
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
  ]);

  // At 320 px the page has 16 px gutters, so the drawing is 288 px wide.
  const drawingWidth = 320 - 32;
  const scale = drawingWidth / 640;
  const entries = Object.entries(CHEQUE_GEOMETRY);
  assert.equal(entries.length, 8);
  for (const [slotText, geometry] of entries) {
    const slot = Number(slotText);
    assert.equal(getChequeGeometry(slot), geometry);
    assert.ok(geometry.hotspot.w * scale >= 44 - 0.05, `slot ${slot} hotspot width`);
    assert.ok(geometry.hotspot.h * scale >= 44 - 0.05, `slot ${slot} hotspot height`);
    assert.ok(geometry.hotspot.x >= 0);
    assert.ok(geometry.hotspot.x + geometry.hotspot.w <= 640);
    assert.ok(geometry.hotspot.y >= 0);
    assert.ok(geometry.hotspot.y + geometry.hotspot.h <= CHEQUE_BOARD_HEIGHT);
  }

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      assert.equal(
        rectsOverlap(entries[i][1].hotspot, entries[j][1].hotspot),
        false,
        `slot ${entries[i][0]} overlaps slot ${entries[j][0]}`,
      );
    }
  }

  const words = getChequeGeometry(4).hotspot;
  const figures = getChequeGeometry(3).hotspot;
  assert.ok(words.x + words.w < figures.x, 'amount words and figures are separated');

  const micr = getChequeGeometry(8).hotspot;
  assert.ok(micr.y + micr.h <= CHEQUE_BOARD_HEIGHT);
  assert.ok(micr.y + micr.h > CHEQUE_BOARD_HEIGHT - 20, 'MICR sits at the bottom edge');
  assert.equal(getChequeBoardHeight([1, 8]), CHEQUE_BOARD_HEIGHT);
  assert.equal(getChequeBoardHeight([1, 2, 3, 4, 5, 6]), CHEQUE_BOARD_HEIGHT_WITHOUT_MICR);
  assert.equal(getChequeBoardHeight([]), CHEQUE_BOARD_HEIGHT_WITHOUT_MICR);
  assert.equal(getChequeGeometry(0), null);
  assert.equal(getChequeGeometry(9), null);
  assert.equal(getChequeGeometry('unknown-field'), null);
  assert.deepEqual(
    chequeFixture.fields.map((field) => field.id),
    EXPECTED_FIELD_IDS,
  );
  assert.deepEqual(
    chequeFixture.fields.map((field) => field.order),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
});

test('drawn field labels fit their field areas for verified English and Hindi names', () => {
  for (const field of chequeFixture.fields) {
    const geometry = getChequeGeometry(field.order);
    assert.ok(geometry);
    for (const locale of ['en-IN', 'hi-IN']) {
      const layout = layoutChequeLabel(field.name[locale], geometry);
      assert.ok(layout.lines.length >= 1, `${field.id} ${locale} has label lines`);
      assert.ok(
        layout.lines.length <= geometry.label.maxLines,
        `${field.id} ${locale} produced too many lines`,
      );
      assert.equal(layout.lines.join(' '), field.name[locale].trim());
      assert.ok(layout.width <= geometry.label.maxWidth);
      assert.ok(layout.highlight.x >= geometry.outline.x);
      assert.ok(layout.highlight.x + layout.highlight.w <= geometry.outline.x + geometry.outline.w);
      assert.ok(layout.highlight.y >= geometry.outline.y);
      assert.ok(layout.highlight.y + layout.highlight.h <= geometry.outline.y + geometry.outline.h);
    }
  }
});

test('sanitizeChequeContent accepts verified 8-field and P1 6-field selections in fixed order', () => {
  const full = selectFixture();
  assert.deepEqual(
    full.content.fields.map((field) => field.id),
    [...EXPECTED_FIELD_IDS],
  );
  const sanitized = sanitizeChequeContent(full.content, FIXED_NOW);
  assert.ok(sanitized);
  assert.deepEqual(
    sanitized.fields.map((field) => field.id),
    [...EXPECTED_FIELD_IDS],
  );
  assert.equal(sanitized.sources.sourceCount, 1);
  assert.equal(sanitized.audioMode, 'active');

  const p1Selection = selectFixture(makeP1Compiled());
  assert.deepEqual(
    p1Selection.content.fields.map((field) => field.id),
    [...P1_CHEQUE_FIELDS],
  );
  assert.equal(p1Selection.content.waivers.p1, true);
  const p1 = sanitizeChequeContent(p1Selection.content, FIXED_NOW);
  assert.ok(p1);
  assert.deepEqual(
    p1.fields.map((field) => field.id),
    [...P1_CHEQUE_FIELDS],
  );
  assert.equal(getChequeBoardHeight(p1.fields.map((field) => field.order)), 448);
  assert.equal(
    sanitized.fields.some((field) => !P1_CHEQUE_FIELDS.includes(field.id)),
    true,
  );
});

test('sanitizeChequeContent drops expired, unverified, unknown and unsupported records', () => {
  const base = selectFixture().content;

  // One expired field is removed while seven remain available.
  {
    const content = structuredClone(base);
    content.fields.find((field) => field.id === 'micr-band').recheckBy = '2027-01-10';
    const kept = sanitizeChequeContent(content, '2027-01-11');
    assert.ok(kept);
    assert.equal(kept.fields.length, 7);
    assert.equal(kept.fields.some((field) => field.id === 'micr-band'), false);
  }
  // On the recheck date itself the field is still available.
  {
    const content = structuredClone(base);
    content.fields.find((field) => field.id === 'micr-band').recheckBy = '2027-01-10';
    const kept = sanitizeChequeContent(content, '2027-01-10');
    assert.ok(kept);
    assert.equal(kept.fields.length, 8);
  }
  // Below the 6-field runtime floor the guard returns nothing.
  {
    const content = structuredClone(base);
    content.fields = content.fields.slice(0, 5);
    assert.equal(sanitizeChequeContent(content, FIXED_NOW), null);
  }
  // Unverified and unknown records never reach the drawing or list.
  {
    const content = structuredClone(base);
    content.fields[0].status = 'unverified';
    const kept = sanitizeChequeContent(content, FIXED_NOW);
    assert.ok(kept);
    assert.equal(kept.fields.length, 7);
    assert.equal(kept.fields.some((field) => field.id === 'date'), false);
  }
  {
    const content = structuredClone(base);
    content.fields[0].id = 'account-number';
    const kept = sanitizeChequeContent(content, FIXED_NOW);
    assert.ok(kept);
    assert.equal(kept.fields.length, 7);
    assert.equal(kept.fields.some((field) => field.id === 'account-number'), false);
  }
  // Invalid source URLs fail closed.
  {
    const content = structuredClone(base);
    content.sources.entries[0].url = 'http://www.rbi.org.in/fixture-test-page';
    assert.equal(sanitizeChequeContent(content, FIXED_NOW), null);
  }
  // Empty and malformed inputs fail closed.
  for (const value of [null, undefined, 'x', 42, [], {}]) {
    assert.equal(sanitizeChequeContent(value, FIXED_NOW), null);
  }
});

test('runtime expiry hides the field before sanitizing; selector hides below the floor', () => {
  const data = structuredClone(compiledFixture);
  data.cheque.fields.find((field) => field.id === 'micr-band').recheckBy = '2027-01-10';
  const selection = selectChequeRuntime(data, '2027-01-11');
  assert.equal(selection.available, true);
  assert.equal(selection.content.fields.length, 7);
  assert.equal(selection.content.fields.some((field) => field.id === 'micr-band'), false);

  data.cheque.fields.find((field) => field.id === 'cheque-number').recheckBy = '2027-01-10';
  const afterTwo = selectChequeRuntime(data, '2027-01-11');
  assert.equal(afterTwo.available, true);
  assert.equal(afterTwo.content.fields.length, 6);

  data.cheque.fields.find((field) => field.id === 'signature').recheckBy = '2027-01-10';
  const belowFloor = selectChequeRuntime(data, '2027-01-11');
  assert.equal(belowFloor.available, false);
  assert.equal(belowFloor.content, null);
});

test('cheque drawing source is an original blank schematic with no links, audio or bank names', () => {
  const view = read('src/components/ChequeView.tsx');
  assert.match(view, /role="img"/);
  assert.match(view, /aria-labelledby="cheque-title cheque-desc"/);
  assert.match(view, /className="cheque-svg__sample-mark"[\s\S]*aria-hidden="true"/);
  assert.match(view, /t\('chequeSampleMark'\)/);
  assert.match(view, /t\('chequeDisclaimer'\)/);
  assert.match(view, /t\('chequeFieldsHeading'\)/);
  assert.match(view, /t\('chequeListHint'\)/);
  assert.match(view, /t\('chequeSelectedLabel'\)/);
  assert.match(view, /CHEQUE_BOARD_WIDTH/);
  assert.match(view, /getChequeBoardHeight/);
  assert.match(view, /aria-controls="tip-panel"/);
  assert.match(view, /id={`field-btn-\$\{field.id\}`}/);
  assert.match(view, /aria-hidden="true"[\s\S]*onClick=\{\(\) => selectField\(field.id\)\}/);
  assert.match(view, /stopPlayingAudio\(\)/);
  assert.doesNotMatch(view, /<a[\s>]|href=|onKeyDown|tabIndex/);
  assert.doesNotMatch(view, /<audio|new Audio\(|fetch\(|\.play\(/);
  assert.doesNotMatch(
    view,
    /\b(?:SBI|HDFC|ICICI|Axis Bank|Kotak|Punjab National|State Bank|Reserve Bank)\b/,
  );
  assert.doesNotMatch(view, /\b\d+\s+(?:fields|clips)\b/i);

  const bridge = read('src/lib/chequeTestBridge.ts');
  assert.match(bridge, /if \(!navigator\.webdriver\) return null;/);
  assert.match(bridge, /__SAMJHO_TEST_CHEQUE_STATE__/);

  const css = read('src/app/globals.css');
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*\.cheque-hotspot:hover\s*\{[^}]*outline:\s*1px dashed/,
  );
});
