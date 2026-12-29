import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { compileContent } from '../../scripts/compile-content.mjs';
import { isVerifiedRecord, VerifiedOnly } from '../../src/lib/contentGuard.ts';
import {
  APPROVED_CHEQUE_FIELDS,
  APPROVED_SCHEME_IDS,
  HIDDEN_NOTICE,
  P1_CHEQUE_FIELDS,
  RUNTIME_FLOORS,
  WAIVER_IDS,
  evaluateLaunchFloors,
  getFeatureAvailability,
  getFeatureSelection,
  selectChecklistRuntime,
  selectChequeRuntime,
  selectSchemesRuntime,
} from '../../src/lib/featureAvailability.ts';
import {
  isExpiredOn,
  isFreshOn,
  isVerifiedFreshRecord,
  normalizeNow,
  todayIso,
} from '../../src/lib/freshness.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const contentRoot = path.join(root, 'content');
const verifiedFixture = path.join(root, 'tests', 'fixtures', 'content-verified');
const mixedFixture = path.join(root, 'tests', 'fixtures', 'content-mixed');
const enDictionary = JSON.parse(
  fs.readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);

const FIXED_NOW = '2026-12-30';
const BOUNDARY = '2027-01-10';
const AFTER_BOUNDARY = '2027-01-11';
const EXPIRY = '2027-02-15';
const AFTER_EXPIRY = '2027-02-16';

const compiledFixture = compileContent({ root: verifiedFixture, now: FIXED_NOW }).compiled;
const mixedCompiled = compileContent({ root: mixedFixture, now: FIXED_NOW }).compiled;
const draftCompiled = compileContent({ root: contentRoot, now: FIXED_NOW }).compiled;

// Serialized JSON naturally contains arrays and objects, so the textual marker
// check covers banned words while bracket placeholders are exercised separately.
const FORBIDDEN_OUTPUT =
  /unverified|\btodo\b|\btbd\b|lorem|placeholder|coming\s+soon/i;

function clone(value) {
  return structuredClone(value);
}

function assertHidden(selection, expectedReason) {
  assert.equal(selection.available, false);
  assert.equal(selection.content, null);
  assert.equal(selection.reason, expectedReason);
  assert.equal(selection.notice, HIDDEN_NOTICE);
  assert.equal(selection.notice.copy, enDictionary.recheckCopy);
  assert.equal(selection.notice.homeHref, '/');
  const serialized = JSON.stringify(selection);
  assert.doesNotMatch(serialized, /unverified/i);
  assert.equal(selection.feature in { checklist: 1, cheque: 1, schemes: 1 }, true);
}

function findById(items, id) {
  return items.find((item) => item.id === id);
}

function withBoundaryChecklist(mutator) {
  const data = clone(compiledFixture);
  mutator(data.checklist);
  return data;
}

function makeP1Compiled({ withWaiver = true, fields = P1_CHEQUE_FIELDS } = {}) {
  const data = clone(compiledFixture);
  data.cheque.fields = data.cheque.fields.filter((field) => fields.includes(field.id));
  const ids = new Set(data.cheque.fields.map((field) => field.id));
  data.audio = data.audio.filter((entry) => ids.has(entry.fieldId));
  data.waivers = withWaiver
    ? [
        {
          id: WAIVER_IDS.p1ChequeSixFields,
          recordedBy: 'Fixture Owner (test only)',
          recordedOn: '2026-12-29',
          note: 'Fixture P1 waiver for tests',
        },
      ]
    : [];
  return data;
}

function makeD5Compiled({ p1 = false, withWaiver = true } = {}) {
  const data = clone(compiledFixture);
  if (p1) {
    data.cheque.fields = data.cheque.fields.filter((field) =>
      P1_CHEQUE_FIELDS.includes(field.id),
    );
  }
  data.audio = [];
  const waivers = [];
  if (p1) {
    waivers.push({
      id: WAIVER_IDS.p1ChequeSixFields,
      recordedBy: 'Fixture Owner (test only)',
      recordedOn: '2026-12-29',
      note: 'Fixture P1 waiver for tests',
    });
  }
  if (withWaiver) {
    waivers.push({
      id: WAIVER_IDS.d5TextOnlyAudio,
      recordedBy: 'Fixture Owner (test only)',
      recordedOn: '2026-12-29',
      note: 'Fixture D5 waiver for tests',
    });
  }
  data.waivers = waivers;
  return data;
}

// ---------------------------------------------------------------------------
// Notice state and compiled current drafts
// ---------------------------------------------------------------------------

test('neutral notice state reuses the existing RecheckNotice copy and has no counts', () => {
  assert.equal(HIDDEN_NOTICE.copy, enDictionary.recheckCopy);
  assert.equal(
    HIDDEN_NOTICE.copy,
    'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.',
  );
  assert.equal(enDictionary[HIDDEN_NOTICE.headingKey], 'Being re-checked');
  assert.equal(enDictionary[HIDDEN_NOTICE.copyKey], HIDDEN_NOTICE.copy);
  assert.equal(enDictionary[HIDDEN_NOTICE.homeLabelKey], 'Home');
  assert.equal(HIDDEN_NOTICE.homeHref, '/');
  assert.doesNotMatch(HIDDEN_NOTICE.copy, /\d/);
  assert.doesNotMatch(HIDDEN_NOTICE.copy, /unverified|coming soon|todo/i);
  assert.deepEqual(HIDDEN_NOTICE, {
    headingKey: 'recheckHeading',
    copyKey: 'recheckCopy',
    homeLabelKey: 'navHome',
    copy: enDictionary.recheckCopy,
    homeHref: '/',
  });
});

test('current all-draft compiled content hides all three features with the neutral notice', () => {
  const launch = evaluateLaunchFloors(draftCompiled);
  assert.equal(launch.checklist.available, false);
  assert.equal(launch.cheque.available, false);
  assert.equal(launch.schemes.available, false);

  const availability = getFeatureAvailability(draftCompiled, FIXED_NOW);
  for (const feature of ['checklist', 'cheque', 'schemes']) {
    assertHidden(availability[feature], 'below-launch-floor');
    assert.equal(getFeatureSelection(feature, draftCompiled, FIXED_NOW).available, false);
  }
  assertHidden(selectChecklistRuntime(draftCompiled, FIXED_NOW), 'below-runtime-floor');
  assertHidden(selectChequeRuntime(draftCompiled, FIXED_NOW), 'below-runtime-floor');
  assertHidden(selectSchemesRuntime(draftCompiled, FIXED_NOW), 'below-runtime-floor');

  const serialized = JSON.stringify(availability);
  for (const leaked of [
    'step.confirm-documents',
    'bag.aadhaar',
    'fee.account-opening',
    'flag.otp-pin-cvv',
    'complaint.bank-grievance',
    'pm-usp-csss',
    'https://www.rbi.org.in/',
    'Aadhaar card',
  ]) {
    assert.equal(serialized.includes(leaked), false, `notice state leaked: ${leaked}`);
  }
});

// ---------------------------------------------------------------------------
// Verified fixture positive path and source footers
// ---------------------------------------------------------------------------

test('verified fixture is available with guarded selected content and retained source footers', () => {
  const launch = evaluateLaunchFloors(compiledFixture);
  assert.deepEqual(launch, {
    checklist: { available: true, issues: [] },
    cheque: { available: true, issues: [] },
    schemes: { available: true, issues: [] },
  });

  const availability = getFeatureAvailability(compiledFixture, FIXED_NOW);
  const { checklist, cheque, schemes } = availability;
  assert.equal(checklist.available, true);
  assert.equal(cheque.available, true);
  assert.equal(schemes.available, true);
  for (const selection of [checklist, cheque, schemes]) {
    assert.equal(selection.reason, null);
    assert.equal(selection.notice, null);
  }

  // Checklist selection and retained sources.
  assert.ok(checklist.content.realityCheck);
  assert.equal(checklist.content.steps.length, 6);
  assert.equal(checklist.content.bagItems.length, 8);
  assert.equal(checklist.content.fees.length, 2);
  assert.equal(checklist.content.redFlags.length, 3);
  assert.equal(checklist.content.complaintLinks.length, 2);
  const checklistItems = [
    checklist.content.realityCheck,
    ...checklist.content.steps,
    ...checklist.content.bagItems,
    ...checklist.content.fees,
    ...checklist.content.redFlags,
    ...checklist.content.complaintLinks,
  ];
  for (const item of checklistItems) {
    assert.equal(isVerifiedRecord(item), true, `selector returned invalid record ${item.id}`);
    assert.match(item.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
  }
  const checklistSources = checklist.content.sources;
  assert.equal(checklistSources.checkedOn, '2026-12-27');
  assert.equal(checklistSources.sourceCount, checklistSources.entries.length);
  assert.deepEqual(
    checklistSources.entries.map((entry) => entry.id).sort(),
    ['src-fixture-cyber', 'src-fixture-india', 'src-fixture-rbi'],
  );
  assert.equal(checklistSources.entries.some((entry) => entry.id === 'src-fixture-scheme'), false);
  for (const entry of checklistSources.entries) {
    assert.equal(entry.latestVerifiedOn, '2026-12-28');
    assert.ok(entry.itemIds.length > 0);
    for (const itemId of entry.itemIds) {
      assert.ok(checklistItems.some((item) => item.id === itemId));
    }
  }

  // Cheque selection, audio subset and sources.
  const chequeContent = cheque.content;
  assert.equal(chequeContent.fields.length, 8);
  assert.equal(chequeContent.audio.length, 16);
  assert.equal(chequeContent.audioMode, 'active');
  assert.equal(chequeContent.listenAvailable, true);
  assert.deepEqual(chequeContent.waivers, { p1: false, d5: false });
  assert.deepEqual(
    chequeContent.fields.map((field) => field.id),
    [...APPROVED_CHEQUE_FIELDS],
  );
  const audioPairs = new Set(
    chequeContent.audio.map((entry) => `${entry.fieldId}:${entry.lang}`),
  );
  assert.equal(audioPairs.size, 16);
  for (const field of chequeContent.fields) {
    assert.ok(audioPairs.has(`${field.id}:en`));
    assert.ok(audioPairs.has(`${field.id}:hi`));
    assert.equal(isVerifiedRecord(field), true);
  }
  assert.deepEqual(
    chequeContent.sources.entries.map((entry) => entry.id),
    ['src-fixture-rbi'],
  );
  assert.equal(chequeContent.sources.sourceCount, 1);

  // Schemes selection and sources.
  const schemesContent = schemes.content;
  assert.equal(schemesContent.schemes.length, 5);
  assert.deepEqual(
    schemesContent.schemes.map((scheme) => scheme.id),
    [...APPROVED_SCHEME_IDS],
  );
  for (const scheme of schemesContent.schemes) assert.equal(isVerifiedRecord(scheme), true);
  assert.deepEqual(
    schemesContent.sources.entries.map((entry) => entry.id),
    ['src-fixture-scheme'],
  );
  assert.equal(schemesContent.sources.sourceCount, 1);

  // Selected data stays clean and renders only through the existing guard.
  assert.doesNotMatch(JSON.stringify(availability), FORBIDDEN_OUTPUT);
  const markup = renderToStaticMarkup(
    createElement(
      VerifiedOnly,
      { record: checklist.content.steps[0] },
      createElement('p', null, 'Verified selector content'),
    ),
  );
  assert.equal(markup, '<p>Verified selector content</p>');
});

// ---------------------------------------------------------------------------
// Freshness boundaries
// ---------------------------------------------------------------------------

test('freshness helper keeps recheckBy date valid and expires the next day', () => {
  assert.equal(isFreshOn(BOUNDARY, BOUNDARY), true);
  assert.equal(isFreshOn(BOUNDARY, AFTER_BOUNDARY), false);
  assert.equal(isExpiredOn(BOUNDARY, BOUNDARY), false);
  assert.equal(isExpiredOn(BOUNDARY, AFTER_BOUNDARY), true);
  assert.equal(isFreshOn('not-a-date', BOUNDARY), false);
  assert.equal(isFreshOn(null, BOUNDARY), false);

  const step = compiledFixture.checklist.steps[0];
  assert.equal(isVerifiedFreshRecord(step, BOUNDARY), true);
  assert.equal(isVerifiedFreshRecord({ ...step, recheckBy: BOUNDARY }, AFTER_BOUNDARY), false);
  assert.equal(isVerifiedFreshRecord({ ...step, status: 'unverified' }, BOUNDARY), false);

  const allAtExpiry = getFeatureAvailability(compiledFixture, EXPIRY);
  assert.equal(allAtExpiry.checklist.available, true);
  assert.equal(allAtExpiry.cheque.available, true);
  assert.equal(allAtExpiry.schemes.available, true);
  assert.equal(allAtExpiry.checklist.content.steps.length, 6);

  const allAfterExpiry = getFeatureAvailability(compiledFixture, AFTER_EXPIRY);
  assertHidden(allAfterExpiry.checklist, 'below-runtime-floor');
  assertHidden(allAfterExpiry.cheque, 'below-runtime-floor');
  assertHidden(allAfterExpiry.schemes, 'below-runtime-floor');
  const expiredJson = JSON.stringify(allAfterExpiry);
  for (const leaked of [
    'step.fixture-1',
    'Fixture step body 1',
    'Fixture tip 1 for the date field',
    'Fixture catch:',
    'Fixture RBI official page',
  ]) {
    assert.equal(expiredJson.includes(leaked), false, `expired selection leaked: ${leaked}`);
  }
});

test('each checklist item type stays valid on recheckBy and disappears the next day', () => {
  // Steps
  {
    const data = withBoundaryChecklist((checklist) => {
      checklist.steps[0].recheckBy = BOUNDARY;
    });
    const expiredItem = data.checklist.steps[0];
    const atBoundary = selectChecklistRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.steps.length, 6);
    assert.ok(findById(atBoundary.content.steps, expiredItem.id));
    const after = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assertHidden(after, 'below-runtime-floor');
    assert.equal(JSON.stringify(after).includes(expiredItem.id), false);
    assert.equal(JSON.stringify(after).includes(expiredItem.text['en-IN']), false);
  }
  // Bag items
  {
    const data = withBoundaryChecklist((checklist) => {
      checklist.bagItems[0].recheckBy = BOUNDARY;
    });
    const expiredItem = data.checklist.bagItems[0];
    const atBoundary = selectChecklistRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.bagItems.length, 8);
    assert.ok(findById(atBoundary.content.bagItems, expiredItem.id));
    const after = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assertHidden(after, 'below-runtime-floor');
    assert.equal(JSON.stringify(after).includes(expiredItem.id), false);
    assert.equal(JSON.stringify(after).includes(expiredItem.text['en-IN']), false);
  }
  // Fee rows
  {
    const data = withBoundaryChecklist((checklist) => {
      checklist.fees[0].recheckBy = BOUNDARY;
    });
    const expiredItem = data.checklist.fees[0];
    const atBoundary = selectChecklistRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.fees.length, 2);
    assert.ok(findById(atBoundary.content.fees, expiredItem.id));
    const after = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assertHidden(after, 'below-runtime-floor');
    assert.equal(JSON.stringify(after).includes(expiredItem.id), false);
    assert.equal(JSON.stringify(after).includes(expiredItem.text['en-IN']), false);
  }
  // Red flags
  {
    const data = withBoundaryChecklist((checklist) => {
      checklist.redFlags[0].recheckBy = BOUNDARY;
    });
    const expiredItem = data.checklist.redFlags[0];
    const atBoundary = selectChecklistRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.redFlags.length, 3);
    assert.ok(findById(atBoundary.content.redFlags, expiredItem.id));
    const after = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assertHidden(after, 'below-runtime-floor');
    assert.equal(JSON.stringify(after).includes(expiredItem.id), false);
    assert.equal(JSON.stringify(after).includes(expiredItem.text['en-IN']), false);
  }
  // Complaint links: one may expire while the route remains; all missing hides.
  {
    const data = withBoundaryChecklist((checklist) => {
      checklist.complaintLinks[1].recheckBy = BOUNDARY;
    });
    const expiredItem = data.checklist.complaintLinks[1];
    const atBoundary = selectChecklistRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.complaintLinks.length, 2);
    assert.ok(findById(atBoundary.content.complaintLinks, expiredItem.id));
    const after = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assert.equal(after.available, true);
    assert.equal(after.content.complaintLinks.length, 1);
    assert.equal(findById(after.content.complaintLinks, expiredItem.id), undefined);
    assert.equal(JSON.stringify(after).includes(expiredItem.id), false);
    assert.equal(JSON.stringify(after).includes(expiredItem.text['en-IN']), false);
    // The expired complaint's URL is still legitimately retained via its other
    // source-backed item (red flags), but no complaint item points at it now.
    assert.equal(
      after.content.complaintLinks.some((link) => link.url === expiredItem.url),
      false,
    );

    data.checklist.complaintLinks[0].recheckBy = BOUNDARY;
    const noneLeft = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assertHidden(noneLeft, 'below-runtime-floor');
  }
  // Reality check expires independently and its source leaves the footer.
  {
    const data = withBoundaryChecklist((checklist) => {
      checklist.realityCheck.recheckBy = BOUNDARY;
    });
    const expiredCheck = data.checklist.realityCheck;
    const atBoundary = selectChecklistRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.ok(atBoundary.content.realityCheck);
    assert.ok(
      atBoundary.content.sources.entries.some((entry) => entry.id === 'src-fixture-india'),
    );
    const after = selectChecklistRuntime(data, AFTER_BOUNDARY);
    assert.equal(after.available, true);
    assert.equal(after.content.realityCheck, null);
    assert.equal(
      after.content.sources.entries.some((entry) => entry.id === 'src-fixture-india'),
      false,
    );
    const afterJson = JSON.stringify(after);
    assert.equal(afterJson.includes(expiredCheck.text['en-IN']), false);
    assert.equal(afterJson.includes('src-fixture-india'), false);
    assert.equal(afterJson.includes('https://www.india.gov.in/fixture-test-page'), false);
  }
});

test('cheque fields and scheme cards expire individually at recheckBy boundary', () => {
  // One cheque field expires: 7 fields remain and its audio pair is withheld.
  {
    const data = clone(compiledFixture);
    data.cheque.fields[0].recheckBy = BOUNDARY;
    const field = data.cheque.fields[0];
    const atBoundary = selectChequeRuntime(data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.fields.length, 8);
    assert.equal(atBoundary.content.audio.length, 16);
    assert.ok(findById(atBoundary.content.fields, field.id));

    const after = selectChequeRuntime(data, AFTER_BOUNDARY);
    assert.equal(after.available, true);
    assert.equal(after.content.fields.length, 7);
    assert.equal(findById(after.content.fields, field.id), undefined);
    assert.equal(after.content.audio.length, 14);
    assert.equal(
      after.content.audio.some((entry) => entry.fieldId === field.id),
      false,
    );
    const afterJson = JSON.stringify(after);
    assert.equal(afterJson.includes(`/audio/fixture-${field.id}-en.mp3`), false);
    assert.equal(afterJson.includes(field.text['en-IN']), false);
  }

  // One scheme card expires: 4 remain and a unique source disappears.
  {
    const data = clone(compiledFixture);
    const lastScheme = data.schemes[data.schemes.length - 1];
    lastScheme.sourceIds = ['src-fixture-india'];
    lastScheme.officialUrl = 'https://www.india.gov.in/fixture-test-page';
    lastScheme.recheckBy = BOUNDARY;
    const atBoundary = getFeatureSelection('schemes', data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.schemes.length, 5);
    assert.ok(findById(atBoundary.content.schemes, lastScheme.id));
    assert.ok(
      atBoundary.content.sources.entries.some((entry) => entry.id === 'src-fixture-india'),
    );

    const after = getFeatureSelection('schemes', data, AFTER_BOUNDARY);
    assert.equal(after.available, true);
    assert.equal(after.content.schemes.length, 4);
    assert.equal(findById(after.content.schemes, lastScheme.id), undefined);
    assert.equal(
      after.content.sources.entries.some((entry) => entry.id === 'src-fixture-india'),
      false,
    );
    const afterJson = JSON.stringify(after);
    assert.equal(afterJson.includes(lastScheme.id), false);
    assert.equal(afterJson.includes(lastScheme.name['en-IN']), false);
    assert.equal(afterJson.includes('src-fixture-india'), false);
    assert.equal(afterJson.includes('https://www.india.gov.in/fixture-test-page'), false);
  }
});

// ---------------------------------------------------------------------------
// Checklist runtime floor breaches
// ---------------------------------------------------------------------------

test('each checklist floor breach hides the feature and leaks nothing', () => {
  const breaches = [
    {
      name: 'steps below 6',
      mutate: (data) => {
        data.checklist.steps = data.checklist.steps.slice(0, 5);
        return data.checklist.steps;
      },
      removedText: compiledFixture.checklist.steps[5].text['en-IN'],
      removedId: compiledFixture.checklist.steps[5].id,
    },
    {
      name: 'bag items below 8',
      mutate: (data) => {
        data.checklist.bagItems = data.checklist.bagItems.slice(0, 7);
        return data.checklist.bagItems;
      },
      removedText: compiledFixture.checklist.bagItems[7].text['en-IN'],
      removedId: compiledFixture.checklist.bagItems[7].id,
    },
    {
      name: 'fee rows below 2',
      mutate: (data) => {
        data.checklist.fees = data.checklist.fees.slice(0, 1);
        return data.checklist.fees;
      },
      removedText: compiledFixture.checklist.fees[1].text['en-IN'],
      removedId: compiledFixture.checklist.fees[1].id,
    },
    {
      name: 'red flags below 3',
      mutate: (data) => {
        data.checklist.redFlags = data.checklist.redFlags.slice(0, 2);
        return data.checklist.redFlags;
      },
      removedText: compiledFixture.checklist.redFlags[2].text['en-IN'],
      removedId: compiledFixture.checklist.redFlags[2].id,
    },
    {
      name: 'complaint route missing',
      mutate: (data) => {
        data.checklist.complaintLinks = [];
        return data.checklist.complaintLinks;
      },
      removedText: compiledFixture.checklist.complaintLinks[0].text['en-IN'],
      removedId: compiledFixture.checklist.complaintLinks[0].id,
    },
  ];

  assert.equal(RUNTIME_FLOORS.checklist.steps, 6);
  assert.equal(RUNTIME_FLOORS.checklist.bagItems, 8);
  assert.equal(RUNTIME_FLOORS.checklist.fees, 2);
  assert.equal(RUNTIME_FLOORS.checklist.redFlags, 3);
  assert.equal(RUNTIME_FLOORS.checklist.complaintLinks, 1);

  for (const breach of breaches) {
    const data = clone(compiledFixture);
    breach.mutate(data);
    const runtime = selectChecklistRuntime(data, FIXED_NOW);
    assertHidden(runtime, 'below-runtime-floor');
    const serialized = JSON.stringify(runtime);
    assert.equal(serialized.includes(breach.removedId), false, `${breach.name} leaked id`);
    assert.equal(serialized.includes(breach.removedText), false, `${breach.name} leaked text`);
    assert.equal(serialized.includes('https://'), false, `${breach.name} leaked url`);
    assert.equal(serialized.includes('Fixture RBI'), false, `${breach.name} leaked source`);

    const combined = getFeatureAvailability(data, FIXED_NOW).checklist;
    assertHidden(combined, 'below-launch-floor');
  }

  // Removing the source for a retained item withholds that item as well.
  {
    const data = clone(compiledFixture);
    data.sources = data.sources.filter((source) => source.id !== 'src-fixture-rbi');
    const runtime = selectChecklistRuntime(data, FIXED_NOW);
    assertHidden(runtime, 'below-runtime-floor');
    assert.equal(JSON.stringify(runtime).includes('src-fixture-rbi'), false);
  }
});

// ---------------------------------------------------------------------------
// Cheque floors, waivers and audio
// ---------------------------------------------------------------------------

test('cheque P1 waiver accepts 6 fields at build while 5 fields stay hidden', () => {
  const p1 = makeP1Compiled();
  assert.equal(evaluateLaunchFloors(p1).cheque.available, true);
  const combined = getFeatureSelection('cheque', p1, FIXED_NOW);
  assert.equal(combined.available, true);
  assert.equal(combined.content.fields.length, 6);
  assert.equal(combined.content.audio.length, 12);
  assert.deepEqual(combined.content.waivers, { p1: true, d5: false });
  assert.deepEqual(
    combined.content.fields.map((field) => field.id),
    [...P1_CHEQUE_FIELDS],
  );
  const pairs = new Set(combined.content.audio.map((e) => `${e.fieldId}:${e.lang}`));
  assert.equal(pairs.size, 12);
  for (const field of combined.content.fields) {
    assert.ok(pairs.has(`${field.id}:en`));
    assert.ok(pairs.has(`${field.id}:hi`));
  }

  // Six fields without the recorded P1 waiver fail the launch floor.
  const noWaiver = makeP1Compiled({ withWaiver: false });
  assert.equal(evaluateLaunchFloors(noWaiver).cheque.available, false);
  assertHidden(getFeatureSelection('cheque', noWaiver, FIXED_NOW), 'below-launch-floor');
  // Runtime alone uses the 6-field floor from the spec.
  const noWaiverRuntime = selectChequeRuntime(noWaiver, FIXED_NOW);
  assert.equal(noWaiverRuntime.available, true);
  assert.equal(noWaiverRuntime.content.fields.length, 6);

  // Five fields under P1 still hide at runtime and build.
  const five = makeP1Compiled({ fields: P1_CHEQUE_FIELDS.slice(0, 5) });
  assert.equal(evaluateLaunchFloors(five).cheque.available, false);
  assertHidden(selectChequeRuntime(five, FIXED_NOW), 'below-runtime-floor');
  assertHidden(getFeatureSelection('cheque', five, FIXED_NOW), 'below-launch-floor');

  // P1 field set must be the approved six when 6 are built.
  const wrongSix = clone(compiledFixture);
  wrongSix.cheque.fields = wrongSix.cheque.fields.filter(
    (field) => field.id !== 'crossing' && field.id !== 'micr-band',
  );
  wrongSix.audio = wrongSix.audio.filter((entry) =>
    wrongSix.cheque.fields.some((field) => field.id === entry.fieldId),
  );
  wrongSix.waivers = [
    {
      id: WAIVER_IDS.p1ChequeSixFields,
      recordedBy: 'Fixture Owner (test only)',
      recordedOn: '2026-12-29',
    },
  ];
  assert.equal(evaluateLaunchFloors(wrongSix).cheque.available, false);

  // Seven or eight-minus-three fields: build needs 8, runtime needs 6.
  const seven = clone(compiledFixture);
  seven.cheque.fields = seven.cheque.fields.slice(0, 7);
  seven.audio = seven.audio.filter((entry) =>
    seven.cheque.fields.some((field) => field.id === entry.fieldId),
  );
  assert.equal(evaluateLaunchFloors(seven).cheque.available, false);
  assertHidden(getFeatureSelection('cheque', seven, FIXED_NOW), 'below-launch-floor');
  assertHidden(selectChequeRuntime({ ...seven, audio: [] }, FIXED_NOW), 'below-runtime-floor');

  // Two stale fields leave 6 and stay available; three stale fields hide.
  const twoStale = clone(compiledFixture);
  twoStale.cheque.fields[0].recheckBy = BOUNDARY;
  twoStale.cheque.fields[1].recheckBy = BOUNDARY;
  const twoStaleAfter = getFeatureSelection('cheque', twoStale, AFTER_BOUNDARY);
  assert.equal(twoStaleAfter.available, true);
  assert.equal(twoStaleAfter.content.fields.length, 6);
  assert.equal(twoStaleAfter.content.audio.length, 12);

  const threeStale = clone(twoStale);
  threeStale.cheque.fields[2].recheckBy = BOUNDARY;
  assertHidden(
    getFeatureSelection('cheque', threeStale, AFTER_BOUNDARY),
    'below-runtime-floor',
  );
});

test('cheque audio pairs are required per field unless D5 is recorded', () => {
  // Missing one field's audio pair: runtime withholds that field; launch fails.
  {
    const data = clone(compiledFixture);
    data.audio = data.audio.filter((entry) => entry.fieldId !== 'date');
    assert.equal(evaluateLaunchFloors(data).cheque.available, false);
    assertHidden(getFeatureSelection('cheque', data, FIXED_NOW), 'below-launch-floor');
    const runtime = selectChequeRuntime(data, FIXED_NOW);
    assert.equal(runtime.available, true);
    assert.equal(runtime.content.fields.length, 7);
    assert.equal(runtime.content.audio.length, 14);
    assert.equal(findById(runtime.content.fields, 'date'), undefined);
    assert.equal(JSON.stringify(runtime).includes('/audio/fixture-date-'), false);
  }

  // Invalid QA metadata withholds only the affected field at runtime.
  {
    const data = clone(compiledFixture);
    const hiEntry = data.audio.find(
      (entry) => entry.fieldId === 'payee' && entry.lang === 'hi',
    );
    hiEntry.qaOn = 'not-a-date';
    assert.equal(evaluateLaunchFloors(data).cheque.available, false);
    const runtime = selectChequeRuntime(data, FIXED_NOW);
    assert.equal(runtime.available, true);
    assert.equal(runtime.content.fields.length, 7);
    assert.equal(runtime.content.audio.length, 14);
    assert.equal(findById(runtime.content.fields, 'payee'), undefined);
    const serialized = JSON.stringify(runtime);
    assert.equal(serialized.includes(hiEntry.src), false);
    assert.equal(serialized.includes('/audio/fixture-payee-en.mp3'), false);
  }

  // Missing pairs for three fields leaves fewer than 6 fields and hides.
  {
    const data = clone(compiledFixture);
    const missing = new Set(['date', 'payee', 'crossing']);
    data.audio = data.audio.filter((entry) => !missing.has(entry.fieldId));
    assertHidden(selectChequeRuntime(data, FIXED_NOW), 'below-runtime-floor');
  }

  // Missing pairs for two fields still leaves 6 and stays available at runtime.
  {
    const data = clone(compiledFixture);
    const missing = new Set(['date', 'payee']);
    data.audio = data.audio.filter((entry) => !missing.has(entry.fieldId));
    const runtime = selectChequeRuntime(data, FIXED_NOW);
    assert.equal(runtime.available, true);
    assert.equal(runtime.content.fields.length, 6);
    assert.equal(runtime.content.audio.length, 12);
  }

  // Empty audio without D5 is hidden at both stages.
  {
    const data = clone(compiledFixture);
    data.audio = [];
    assert.equal(evaluateLaunchFloors(data).cheque.available, false);
    assertHidden(selectChequeRuntime(data, FIXED_NOW), 'below-runtime-floor');
    assertHidden(getFeatureSelection('cheque', data, FIXED_NOW), 'below-launch-floor');
  }

  // D5 with empty audio keeps 8 fields as text-only and hides Listen.
  {
    const d5 = makeD5Compiled();
    assert.equal(evaluateLaunchFloors(d5).cheque.available, true);
    const combined = getFeatureSelection('cheque', d5, FIXED_NOW);
    assert.equal(combined.available, true);
    assert.equal(combined.content.fields.length, 8);
    assert.deepEqual(combined.content.audio, []);
    assert.equal(combined.content.audioMode, 'text-only');
    assert.equal(combined.content.listenAvailable, false);
    assert.deepEqual(combined.content.waivers, { p1: false, d5: true });
    assert.equal(combined.content.sources.sourceCount, 1);
  }

  // D5 plus P1 accepts 6 fields with empty audio.
  {
    const d5p1 = makeD5Compiled({ p1: true });
    assert.equal(evaluateLaunchFloors(d5p1).cheque.available, true);
    const combined = getFeatureSelection('cheque', d5p1, FIXED_NOW);
    assert.equal(combined.available, true);
    assert.equal(combined.content.fields.length, 6);
    assert.equal(combined.content.audioMode, 'text-only');
    assert.equal(combined.content.listenAvailable, false);
    assert.deepEqual(combined.content.waivers, { p1: true, d5: true });
  }

  // D5 does not bypass the 6-field floor.
  {
    const d5five = makeD5Compiled();
    d5five.cheque.fields = d5five.cheque.fields.slice(0, 5);
    assert.equal(evaluateLaunchFloors(d5five).cheque.available, false);
    assertHidden(selectChequeRuntime(d5five, FIXED_NOW), 'below-runtime-floor');
  }

  // Unknown or incomplete waivers are ignored.
  {
    const unknown = makeD5Compiled();
    unknown.waivers = [
      { id: 'unknown-waiver', recordedBy: 'Fixture Owner (test only)', recordedOn: '2026-12-29' },
    ];
    assert.equal(evaluateLaunchFloors(unknown).cheque.available, false);
    assertHidden(getFeatureSelection('cheque', unknown, FIXED_NOW), 'below-launch-floor');

    const missingSigner = makeP1Compiled();
    delete missingSigner.waivers[0].recordedBy;
    assert.equal(evaluateLaunchFloors(missingSigner).cheque.available, false);

    const futureWaiver = makeP1Compiled();
    futureWaiver.waivers[0].recordedOn = '2027-01-05';
    assert.equal(evaluateLaunchFloors(futureWaiver).cheque.available, false);

    const markerWaiver = makeP1Compiled();
    markerWaiver.waivers[0].recordedBy = 'Fixture [Real Name]';
    assert.equal(evaluateLaunchFloors(markerWaiver).cheque.available, false);
  }
});

// ---------------------------------------------------------------------------
// Scheme floors
// ---------------------------------------------------------------------------

test('scheme launch floor is exactly 5 approved cards while runtime hides below 3', () => {
  assert.equal(APPROVED_SCHEME_IDS.includes('pm-usp-csss'), true);
  assert.equal(APPROVED_SCHEME_IDS.length, 5);

  for (const count of [2, 3, 4]) {
    const data = clone(compiledFixture);
    data.schemes = data.schemes.slice(0, count);
    const launch = evaluateLaunchFloors(data);
    assert.equal(launch.schemes.available, false, `launch accepted ${count} schemes`);
    const combined = getFeatureSelection('schemes', data, FIXED_NOW);
    assertHidden(combined, 'below-launch-floor');
    const runtime = selectSchemesRuntime(data, FIXED_NOW);
    if (count < RUNTIME_FLOORS.schemes.minCards) {
      assertHidden(runtime, 'below-runtime-floor');
    } else {
      assert.equal(runtime.available, true, `runtime rejected ${count} schemes`);
      assert.equal(runtime.content.schemes.length, count);
      assert.equal(runtime.content.sources.sourceCount, 1);
    }
  }

  // A compiled 5-card set losing 2 cards at runtime stays available with 3.
  {
    const data = clone(compiledFixture);
    data.schemes[0].recheckBy = BOUNDARY;
    data.schemes[1].recheckBy = BOUNDARY;
    assert.equal(evaluateLaunchFloors(data).schemes.available, true);
    const atBoundary = getFeatureSelection('schemes', data, BOUNDARY);
    assert.equal(atBoundary.available, true);
    assert.equal(atBoundary.content.schemes.length, 5);
    const after = getFeatureSelection('schemes', data, AFTER_BOUNDARY);
    assert.equal(after.available, true);
    assert.equal(after.content.schemes.length, 3);
    assert.equal(
      after.content.schemes.some((scheme) => scheme.id === data.schemes[0].id),
      false,
    );
    assert.equal(JSON.stringify(after).includes(data.schemes[0].name['en-IN']), false);
  }

  // Losing 3 cards at runtime drops to 2 and hides.
  {
    const data = clone(compiledFixture);
    data.schemes[0].recheckBy = BOUNDARY;
    data.schemes[1].recheckBy = BOUNDARY;
    data.schemes[2].recheckBy = BOUNDARY;
    const after = getFeatureSelection('schemes', data, AFTER_BOUNDARY);
    assertHidden(after, 'below-runtime-floor');
  }

  // Launch floor needs the exact approved id set (including pm-usp-csss).
  {
    const data = clone(compiledFixture);
    data.schemes = data.schemes.filter((scheme) => scheme.id !== 'pm-usp-csss');
    const replacement = clone(compiledFixture.schemes[0]);
    replacement.id = 'aicte-pragati';
    data.schemes.push(replacement);
    assert.equal(evaluateLaunchFloors(data).schemes.available, false);
  }
});

// ---------------------------------------------------------------------------
// Mixed fixture, guard defence and no leaks
// ---------------------------------------------------------------------------

test('mixed fixture and tampered records hide safely without leaking content', () => {
  const launch = evaluateLaunchFloors(mixedCompiled);
  assert.equal(launch.checklist.available, false);
  assert.equal(launch.cheque.available, false);
  assert.equal(launch.schemes.available, false);

  const availability = getFeatureAvailability(mixedCompiled, FIXED_NOW);
  assertHidden(availability.checklist, 'below-launch-floor');
  assertHidden(availability.cheque, 'below-launch-floor');
  assertHidden(availability.schemes, 'below-launch-floor');
  assertHidden(selectChecklistRuntime(mixedCompiled, FIXED_NOW), 'below-runtime-floor');
  assertHidden(selectChequeRuntime(mixedCompiled, FIXED_NOW), 'below-runtime-floor');
  assertHidden(selectSchemesRuntime(mixedCompiled, FIXED_NOW), 'below-runtime-floor');

  const serialized = JSON.stringify(availability);
  for (const leaked of [
    'step.fixture-1',
    'Fixture step body 1',
    'MIXED-DROP',
    'mixed-unchecked-page',
    'src-mixed-unchecked',
    'TODO',
    '[MIXED-TOKEN]',
    'coming soon',
    'step.mixed-draft',
    'step.mixed-expired',
    'step.mixed-no-hi',
    'bag.mixed-draft',
    'bag.mixed-expired',
    'bag.mixed-banned',
    'fee.mixed-draft',
    'flag.mixed-bracket',
    'complaint.mixed-draft',
  ]) {
    assert.equal(serialized.includes(leaked), false, `mixed selection leaked: ${leaked}`);
  }

  // Missing or malformed build clock fails closed for every feature.
  {
    const noClock = clone(compiledFixture);
    delete noClock.compiledOn;
    const launch = evaluateLaunchFloors(noClock);
    for (const feature of ['checklist', 'cheque', 'schemes']) {
      assert.equal(launch[feature].available, false);
      assert.deepEqual(launch[feature].issues, ['compiledOn']);
      assertHidden(getFeatureSelection(feature, noClock, FIXED_NOW), 'below-launch-floor');
    }
  }

  // Non-verified and forbidden-marker records are filtered by runtime selectors.
  {
    const data = clone(compiledFixture);
    data.checklist.steps.push({
      ...clone(compiledFixture.checklist.steps[0]),
      id: 'step.injected',
      status: 'unverified',
      text: {
        'en-IN': 'Injected non-verified sentence.',
        'hi-IN': 'Injected non-verified sentence.',
      },
    });
    const runtime = selectChecklistRuntime(data, FIXED_NOW);
    assert.equal(runtime.available, true);
    assert.equal(runtime.content.steps.length, 6);
    assert.equal(JSON.stringify(runtime).includes('step.injected'), false);

    const marker = clone(compiledFixture.schemes);
    marker[0].name['en-IN'] = `${marker[0].name['en-IN']} placeholder`;
    const tampered = clone(compiledFixture);
    tampered.schemes = marker;
    const markerRuntime = selectSchemesRuntime(tampered, FIXED_NOW);
    assert.equal(markerRuntime.available, true);
    assert.equal(markerRuntime.content.schemes.length, 4);
    assert.equal(
      markerRuntime.content.schemes.some((scheme) => scheme.id === tampered.schemes[0].id),
      false,
    );
    assert.doesNotMatch(JSON.stringify(markerRuntime), /placeholder/i);
    // Launch floor sees 4 usable schemes and hides the feature.
    assert.equal(evaluateLaunchFloors(tampered).schemes.available, false);
    assertHidden(getFeatureSelection('schemes', tampered, FIXED_NOW), 'below-launch-floor');

    const bracket = clone(compiledFixture);
    bracket.schemes[0].catch['en-IN'] = 'Catch [Real Name]';
    const bracketRuntime = selectSchemesRuntime(bracket, FIXED_NOW);
    assert.equal(bracketRuntime.available, true);
    assert.equal(bracketRuntime.content.schemes.length, 4);
    assert.equal(JSON.stringify(bracketRuntime).includes('[Real Name]'), false);

    const badSource = clone(compiledFixture);
    badSource.sources.find((source) => source.id === 'src-fixture-scheme').title =
      'placeholder source title';
    const sourceRuntime = selectSchemesRuntime(badSource, FIXED_NOW);
    assertHidden(sourceRuntime, 'below-runtime-floor');
    assert.doesNotMatch(JSON.stringify(sourceRuntime), /placeholder/i);

    const unbacked = clone(compiledFixture);
    unbacked.checklist.complaintLinks[0].url =
      'https://www.india.gov.in/fixture-test-page';
    const unbackedRuntime = selectChecklistRuntime(unbacked, FIXED_NOW);
    assert.equal(unbackedRuntime.available, true);
    assert.equal(unbackedRuntime.content.complaintLinks.length, 1);
    assert.equal(
      unbackedRuntime.content.complaintLinks.some((link) => link.id === unbacked.checklist.complaintLinks[0].id),
      false,
    );
  }
});

// ---------------------------------------------------------------------------
// Device clock injection and wiring seam
// ---------------------------------------------------------------------------

test('selectors accept an injected device clock and normalize dates consistently', () => {
  assert.equal(todayIso(new Date('2027-02-16T00:00:00Z')), '2027-02-16');
  assert.equal(todayIso(new Date('2027-02-16T23:59:59Z')), '2027-02-16');
  assert.equal(normalizeNow(BOUNDARY), BOUNDARY);
  assert.equal(normalizeNow(new Date('2027-02-15T23:59:59Z')), EXPIRY);
  assert.equal(normalizeNow(), todayIso());
  assert.throws(() => normalizeNow('2027-99-99'), RangeError);
  assert.throws(() => normalizeNow(new Date('not-valid')), RangeError);
  assert.throws(() => todayIso(new Date('not-valid')), RangeError);

  const lastValidMoment = getFeatureAvailability(
    compiledFixture,
    new Date(`${EXPIRY}T23:59:59Z`),
  );
  assert.equal(lastValidMoment.schemes.available, true);
  assert.equal(lastValidMoment.cheque.available, true);
  assert.equal(lastValidMoment.checklist.available, true);

  const firstExpiredMoment = getFeatureAvailability(
    compiledFixture,
    new Date(`${AFTER_EXPIRY}T00:00:00Z`),
  );
  assertHidden(firstExpiredMoment.schemes, 'below-runtime-floor');
  assertHidden(firstExpiredMoment.cheque, 'below-runtime-floor');
  assertHidden(firstExpiredMoment.checklist, 'below-runtime-floor');
  assert.throws(() => selectSchemesRuntime(compiledFixture, '2027-99-99'), RangeError);
});

test('availability seam delegates to selectors and keeps a fail-closed fallback', () => {
  const availability = fs.readFileSync(path.join(root, 'src/lib/availability.ts'), 'utf8');
  assert.match(availability, /getFeatureAvailability/);
  assert.match(availability, /getCompiledContent\(\)/);
  assert.match(availability, /getFeatureSelectionSnapshot/);
  assert.match(availability, /getCompiledContentSnapshot/);
  assert.match(availability, /checklist:\s*false/);
  assert.match(availability, /catch/);

  const gate = fs.readFileSync(path.join(root, 'src/components/FeatureGate.tsx'), 'utf8');
  assert.match(gate, /isFeatureAvailable\(feature\)/);
  assert.match(gate, /<RecheckNotice\s*\/>/);

  const compiled = fs.readFileSync(path.join(root, 'src/lib/compiledContent.ts'), 'utf8');
  assert.match(compiled, /getCompiledWaivers/);
});
