import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { compileContent } from '../../scripts/compile-content.mjs';
import {
  RUNTIME_FLOORS,
  selectChecklistRuntime,
} from '../../src/lib/featureAvailability.ts';
import {
  formatDisplayDate,
  pickLocalizedText,
  sanitizeChecklistContent,
  sourceForRecord,
} from '../../src/lib/checklistContent.ts';
import {
  CHECKLIST_TICKS_STORAGE_KEY,
  clearStoredChecklistTicks,
  orderTickedIds,
  parseStoredChecklistTicks,
  readStoredChecklistTicks,
  sanitizeTickedIds,
  writeStoredChecklistTicks,
} from '../../src/lib/checklistTicks.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const enDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);
const verifiedFixture = path.join(root, 'tests', 'fixtures', 'content-verified');
const FIXED_NOW = '2026-12-30';
const compiledFixture = compileContent({ root: verifiedFixture, now: FIXED_NOW }).compiled;

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function fixtureContent() {
  const selection = selectChecklistRuntime(compiledFixture, FIXED_NOW);
  assert.equal(selection.available, true);
  return structuredClone(selection.content);
}

test('checklist English copy matches the fixed headings, labels and outbound notes', () => {
  assert.equal(enDictionary.checklistHeading, 'First bank account checklist');
  assert.equal(
    enDictionary.checklistLead,
    'For your first bank account in your own name — what to carry, what happens at the bank, and what it should cost.',
  );
  assert.equal(enDictionary.checklistRealityHeading, 'Before you start');
  assert.equal(enDictionary.checklistStepsHeading, 'Steps');
  assert.equal(enDictionary.checklistPhaseBefore, 'Before you go');
  assert.equal(enDictionary.checklistPhaseAt, 'At the bank');
  assert.equal(enDictionary.checklistPhaseAfter, 'After you leave');
  assert.equal(enDictionary.checklistBagHeading, 'Bag Check (KYC)');
  assert.equal(enDictionary.checklistResetTicks, 'Reset ticks');
  assert.equal(
    enDictionary.checklistTicksNote,
    'Ticks stay on this device. Reset them before handing the phone to someone else.',
  );
  assert.equal(enDictionary.checklistTicksCleared, 'Ticks cleared');
  assert.equal(enDictionary.checklistBagGroupMustCarry, 'Must carry');
  assert.equal(enDictionary.checklistBagGroupCarryIfYouHave, 'Carry if you have it');
  assert.equal(enDictionary.checklistBagGroupPhotos, 'Photos');
  assert.deepEqual(
    [
      enDictionary.checklistDocTagOriginal,
      enDictionary.checklistDocTagSelfAttested,
      enDictionary.checklistDocTagPhotocopy,
      enDictionary.checklistDocTagPhoto,
      enDictionary.checklistDocTagOptional,
    ],
    ['Original', 'Self-attested', 'Photocopy', 'Photo', 'Optional'],
  );
  assert.equal(enDictionary.checklistFeesHeading, 'Official fees');
  assert.equal(enDictionary.checklistFeeColFee, 'Fee');
  assert.equal(enDictionary.checklistFeeColKnow, 'What to know');
  assert.equal(enDictionary.checklistFeeColSource, 'Source');
  assert.equal(enDictionary.checklistFeeColChecked, 'Checked');
  assert.deepEqual(
    [
      enDictionary.checklistFeeKindFree,
      enDictionary.checklistFeeKindOfficialFee,
      enDictionary.checklistFeeKindVaries,
      enDictionary.checklistFeeKindNotOfficial,
    ],
    ['Free', 'Official fee', 'Official amount varies', 'Not an official fee'],
  );
  assert.equal(enDictionary.checklistRedFlagsHeading, 'Scam and OTP red flags');
  assert.equal(enDictionary.checklistIfWrongHeading, 'If it goes wrong');
  assert.equal(enDictionary.checklistSourcesHeading, 'Sources');
  assert.equal(enDictionary.checklistSourcesFrom, 'from {count} official sources');
  assert.equal(enDictionary.checklistViewSources, 'View sources');
  assert.equal(enDictionary.outboundNote, 'opens the official portal in a new tab');
  assert.equal(
    enDictionary.outboundLeavingNotice,
    'You are leaving {appName} — an official portal opens in a new tab.',
  );
  assert.equal(
    enDictionary.outboundOfflineNotice,
    "You're offline — this link needs internet",
  );

  // Feature copy stays count-agnostic; only the source line takes a live count.
  const checklistCopy = Object.entries(enDictionary).filter(([key]) =>
    /^(checklist|outbound)/.test(key),
  );
  for (const [key, value] of checklistCopy) {
    if (key === 'checklistSourcesFrom') continue;
    assert.doesNotMatch(value, /\b\d+\b/, `${key} must not contain counts`);
  }
});

test('sanitizeChecklistContent accepts the verified fixture and retained sources only', () => {
  const content = fixtureContent();
  const sanitized = sanitizeChecklistContent(content, FIXED_NOW);
  assert.ok(sanitized);
  assert.equal(sanitized.realityCheck?.id, 'checklist.reality-check');
  assert.equal(sanitized.steps.length, 6);
  assert.equal(sanitized.bagItems.length, 8);
  assert.equal(sanitized.fees.length, 2);
  assert.equal(sanitized.redFlags.length, 3);
  assert.equal(sanitized.complaintLinks.length, 2);
  assert.equal(sanitized.sources.checkedOn, '2026-12-27');
  assert.equal(sanitized.sources.sourceCount, 3);
  assert.deepEqual(
    sanitized.sources.entries.map((entry) => entry.id).sort(),
    ['src-fixture-cyber', 'src-fixture-india', 'src-fixture-rbi'],
  );
  assert.equal(
    sanitized.sources.entries.some((entry) => entry.id === 'src-fixture-scheme'),
    false,
  );

  assert.equal(pickLocalizedText(content.realityCheck.text, 'en-IN'), content.realityCheck.text['en-IN']);
  assert.match(pickLocalizedText(content.realityCheck.text, 'hi-IN') ?? '', /[\u0900-\u097F]/);
  assert.equal(
    sourceForRecord(content.complaintLinks[0], sanitized.sources)?.url,
    content.complaintLinks[0].url,
  );

  assert.deepEqual(RUNTIME_FLOORS.checklist, {
    steps: 6,
    bagItems: 8,
    fees: 2,
    redFlags: 3,
    complaintLinks: 1,
  });
});

test('sanitizeChecklistContent drops invalid, expired and unbacked records at the render boundary', () => {
  // A record that is not verified renders nothing and its exclusive source leaves.
  {
    const content = fixtureContent();
    content.realityCheck.status = 'draft';
    const sanitized = sanitizeChecklistContent(content, FIXED_NOW);
    assert.ok(sanitized);
    assert.equal(sanitized.realityCheck, null);
    assert.equal(sanitized.steps.length, 6);
    assert.equal(
      sanitized.sources.entries.some((entry) => entry.id === 'src-fixture-india'),
      false,
    );
  }

  // A status that is not verified hides the route once a floor fails.
  {
    const content = fixtureContent();
    content.redFlags[0].status = 'unverified';
    assert.equal(sanitizeChecklistContent(content, FIXED_NOW), null);
  }

  // Expired records drop out on the day after recheckBy.
  {
    const content = fixtureContent();
    content.complaintLinks[1].recheckBy = '2027-01-10';
    content.realityCheck.recheckBy = '2027-01-10';
    const atBoundary = sanitizeChecklistContent(content, '2027-01-10');
    assert.ok(atBoundary);
    assert.equal(atBoundary.complaintLinks.length, 2);
    assert.ok(atBoundary.realityCheck);
    const after = sanitizeChecklistContent(content, '2027-01-11');
    assert.ok(after);
    assert.equal(after.complaintLinks.length, 1);
    assert.equal(after.realityCheck, null);
    assert.equal(after.sources.entries.some((entry) => entry.id === 'src-fixture-india'), false);
    assert.equal(after.sources.sourceCount, 2);
    assert.equal(after.sources.checkedOn, '2026-12-27');
  }

  // Invalid source URLs, mismatched complaint URLs and unknown enums fail closed.
  {
    const content = fixtureContent();
    content.sources.entries[0].url = 'http://www.rbi.org.in/fixture-test-page';
    assert.equal(sanitizeChecklistContent(content, FIXED_NOW), null);
  }
  {
    const content = fixtureContent();
    content.complaintLinks[0].url = 'https://www.rbi.org.in/other-page';
    const sanitized = sanitizeChecklistContent(content, FIXED_NOW);
    assert.ok(sanitized);
    assert.equal(sanitized.complaintLinks.length, 1);
  }
  {
    const content = fixtureContent();
    content.bagItems[0].group = 'unknown-group';
    assert.equal(sanitizeChecklistContent(content, FIXED_NOW), null);
  }
  {
    const content = fixtureContent();
    content.bagItems[0].docTag = 'unknown-tag';
    assert.equal(sanitizeChecklistContent(content, FIXED_NOW), null);
  }
  {
    const content = fixtureContent();
    content.fees[0].kind = 'unknown-kind';
    assert.equal(sanitizeChecklistContent(content, FIXED_NOW), null);
  }
  for (const value of [null, undefined, 'x', 42, [], {}]) {
    assert.equal(sanitizeChecklistContent(value, FIXED_NOW), null);
  }
});

test('checklist tick parsing keeps only valid ids in item order and repairs bad values', () => {
  const validIds = ['bag.a', 'bag.b', 'bag.c', 'bag.d'];

  assert.deepEqual(parseStoredChecklistTicks('["bag.a","bag.c"]', validIds), {
    ids: ['bag.a', 'bag.c'],
    action: 'keep',
  });
  assert.deepEqual(parseStoredChecklistTicks('["bag.c","bag.a","bag.c"]', validIds), {
    ids: ['bag.a', 'bag.c'],
    action: 'rewrite',
  });
  assert.deepEqual(
    parseStoredChecklistTicks('["bag.d","bag.expired",42,null,"bag.a","bag.a"]', validIds),
    { ids: ['bag.a', 'bag.d'], action: 'rewrite' },
  );
  assert.deepEqual(parseStoredChecklistTicks('["bag.expired"]', validIds), {
    ids: [],
    action: 'remove',
  });
  assert.deepEqual(parseStoredChecklistTicks('[]', validIds), {
    ids: [],
    action: 'remove',
  });
  for (const raw of ['not json', '{"bag.a":true}', '"bag.a"', '42', 'null', 'true']) {
    assert.deepEqual(parseStoredChecklistTicks(raw, validIds), {
      ids: [],
      action: 'remove',
    });
  }

  assert.deepEqual(sanitizeTickedIds(['bag.b', 42, 'bag.a', 'bag.b'], validIds), [
    'bag.a',
    'bag.b',
  ]);
  assert.deepEqual(
    orderTickedIds(validIds, new Set(['bag.d', 'bag.b', 'bag.unknown'])),
    ['bag.b', 'bag.d'],
  );
});

test('checklist tick storage adapter reads, rewrites, removes and tolerates blocked storage', () => {
  const ids = ['bag.a', 'bag.b', 'bag.c'];
  const originalWindow = globalThis.window;
  const memory = new Map();
  const touchedKeys = new Set();
  const storage = {
    getItem(key) {
      touchedKeys.add(key);
      return memory.has(key) ? memory.get(key) : null;
    },
    setItem(key, value) {
      touchedKeys.add(key);
      memory.set(key, String(value));
    },
    removeItem(key) {
      touchedKeys.add(key);
      memory.delete(key);
    },
  };

  globalThis.window = { localStorage: storage };
  try {
    assert.equal(CHECKLIST_TICKS_STORAGE_KEY, 'samjho:checklist-ticks');
    assert.deepEqual(readStoredChecklistTicks(ids), []);

    memory.set(
      CHECKLIST_TICKS_STORAGE_KEY,
      JSON.stringify(['bag.c', 'bag.expired', 'bag.a', 'bag.a', 7]),
    );
    assert.deepEqual(readStoredChecklistTicks(ids), ['bag.a', 'bag.c']);
    assert.equal(
      memory.get(CHECKLIST_TICKS_STORAGE_KEY),
      JSON.stringify(['bag.a', 'bag.c']),
    );

    writeStoredChecklistTicks(['bag.a', 'bag.b']);
    assert.equal(
      memory.get(CHECKLIST_TICKS_STORAGE_KEY),
      JSON.stringify(['bag.a', 'bag.b']),
    );
    writeStoredChecklistTicks([]);
    assert.equal(memory.has(CHECKLIST_TICKS_STORAGE_KEY), false);

    memory.set(CHECKLIST_TICKS_STORAGE_KEY, '{bad json');
    assert.deepEqual(readStoredChecklistTicks(ids), []);
    assert.equal(memory.has(CHECKLIST_TICKS_STORAGE_KEY), false);

    memory.set(CHECKLIST_TICKS_STORAGE_KEY, '{"ids":["bag.a"]}');
    assert.deepEqual(readStoredChecklistTicks(ids), []);
    assert.equal(memory.has(CHECKLIST_TICKS_STORAGE_KEY), false);

    memory.set(CHECKLIST_TICKS_STORAGE_KEY, JSON.stringify(['bag.a']));
    clearStoredChecklistTicks();
    assert.equal(memory.has(CHECKLIST_TICKS_STORAGE_KEY), false);
    assert.deepEqual([...touchedKeys], [CHECKLIST_TICKS_STORAGE_KEY]);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }

  globalThis.window = {
    get localStorage() {
      throw new Error('blocked');
    },
  };
  try {
    assert.deepEqual(readStoredChecklistTicks(ids), []);
    assert.doesNotThrow(() => writeStoredChecklistTicks(['bag.a']));
    assert.doesNotThrow(() => clearStoredChecklistTicks());
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test('formatDisplayDate renders UTC dates in the active locale', () => {
  assert.equal(formatDisplayDate('2027-01-03', 'en-IN'), '3 Jan 2027');
  assert.equal(formatDisplayDate('2026-12-27', 'en-IN'), '27 Dec 2026');
  assert.match(formatDisplayDate('2026-12-27', 'hi-IN') ?? '', /[\u0900-\u097F]/);
  assert.equal(formatDisplayDate('not-a-date', 'en-IN'), null);
  assert.equal(formatDisplayDate(null, 'en-IN'), null);
});

test('checklist components and CSS encode the fixed semantics, tick persistence and reset', () => {
  const view = read('src/components/ChecklistView.tsx');
  const sourcesFooter = read('src/components/SourcesFooter.tsx');
  const outbound = read('src/components/OutboundLink.tsx');
  const bridge = read('src/lib/checklistTestBridge.ts');
  const ticks = read('src/lib/checklistTicks.ts');
  const css = read('src/app/globals.css');

  // Fixed section order and headings.
  assert.match(view, /id="reality"[\s\S]*id="steps"[\s\S]*id="bag-check"[\s\S]*id="fees"[\s\S]*id="red-flags"/);
  assert.match(view, /<SourcesFooter sources=\{content\.sources\} locale=\{locale\} \/>/);
  assert.match(view, /t\('checklistRealityHeading'\)/);
  assert.match(view, /t\('checklistStepsHeading'\)/);
  assert.match(view, /t\('checklistBagHeading'\)/);
  assert.match(view, /t\('checklistFeesHeading'\)/);
  assert.match(view, /t\('checklistRedFlagsHeading'\)/);
  assert.match(view, /t\('checklistIfWrongHeading'\)/);
  assert.match(view, /<h4 className="step-item__title">/);
  assert.match(view, /aria-hidden="true"/);
  assert.match(view, /<fieldset/);
  assert.match(view, /<legend/);
  assert.match(view, /<table/);
  assert.match(view, /<caption/);
  assert.match(view, /<th scope="col">/);
  assert.match(view, /<time dateTime=/);
  assert.match(view, /type="checkbox"/);
  assert.match(view, /data-testid="reality-check"/);
  assert.match(view, /data-testid="steps-section"/);
  assert.match(view, /data-testid="bag-section"/);
  assert.match(view, /data-testid="fees-table"/);
  assert.match(view, /data-testid="redflags-list"/);
  assert.match(view, /data-testid="complaint-block"/);

  // The shared sources footer keeps the checklist footer semantics.
  assert.match(sourcesFooter, /id="sources"/);
  assert.match(sourcesFooter, /className="checklist-section sources-footer"/);
  assert.match(sourcesFooter, /data-testid="sources-footer"/);
  assert.match(sourcesFooter, /t\('checklistSourcesHeading'\)/);
  assert.match(sourcesFooter, /t\('checklistCheckedPrefix'\)/);
  assert.match(sourcesFooter, /t\('checklistSourcesFrom', \{ count: String\(entries\.length\) \}\)/);
  assert.match(sourcesFooter, /<time dateTime=/);
  assert.match(sourcesFooter, /<details/);
  assert.match(sourcesFooter, /<summary/);
  assert.match(sourcesFooter, /data-testid="source-entry"/);

  // Tick persistence lives in one storage module; the view stays storage-free.
  assert.doesNotMatch(view, /localStorage|sessionStorage/);
  assert.doesNotMatch(outbound, /localStorage|sessionStorage/);
  assert.match(view, /readStoredChecklistTicks\(/);
  assert.match(view, /writeStoredChecklistTicks\(/);
  assert.match(view, /clearStoredChecklistTicks\(/);
  assert.match(view, /orderTickedIds\(/);
  assert.match(view, /useLayoutEffect\(/);
  assert.match(view, /<button/);
  assert.match(view, /type="button"/);
  assert.match(view, /t\('checklistResetTicks'\)/);
  assert.match(view, /t\('checklistTicksNote'\)/);
  assert.match(view, /t\('checklistTicksCleared'\)/);
  assert.match(view, /aria-disabled=\{hasTicks \? undefined : 'true'\}/);
  assert.match(view, /role="status"/);
  assert.match(view, /aria-live="polite"/);
  assert.match(view, /data-testid="reset-ticks"/);
  assert.match(view, /data-testid="ticks-note"/);
  assert.match(view, /data-testid="ticks-status"/);
  assert.match(view, /event\.currentTarget\.focus\(\)/);

  assert.match(ticks, /CHECKLIST_TICKS_STORAGE_KEY = 'samjho:checklist-ticks'/);
  assert.match(ticks, /window\.localStorage\.getItem\(CHECKLIST_TICKS_STORAGE_KEY\)/);
  assert.match(ticks, /window\.localStorage\.setItem\(CHECKLIST_TICKS_STORAGE_KEY/);
  assert.match(ticks, /window\.localStorage\.removeItem\(CHECKLIST_TICKS_STORAGE_KEY\)/);
  assert.match(ticks, /catch/);
  assert.doesNotMatch(ticks, /sessionStorage|indexedDB|document\.cookie/);
  assert.doesNotMatch(ticks, /samjho:(?!checklist-ticks)/);

  // Outbound links: new tab, safe rel, visible domain/note, offline interception.
  assert.match(outbound, /target="_blank"/);
  assert.match(outbound, /rel="noopener noreferrer"/);
  assert.match(outbound, /navigator\.onLine === false/);
  assert.match(outbound, /data-online/);
  assert.match(outbound, /event\.preventDefault\(\)/);
  assert.match(outbound, /role="status"/);
  assert.match(outbound, /t\('outboundOfflineNotice'\)/);
  assert.match(outbound, /t\('outboundNote'\)/);
  assert.match(outbound, /outboundDomain/);

  // Test bridge is webdriver gated and carries no fixture content.
  assert.match(bridge, /navigator\.webdriver/);
  assert.match(bridge, /__SAMJHO_TEST_CHECKLIST_STATE__/);
  assert.doesNotMatch(bridge, /Fixture|fixture/i);

  // CSS reflects the approved patterns without forbidden effects.
  assert.match(css, /\.bag-row\s*\{[\s\S]*?min-height:\s*var\(--fp-checkbox-row-min\)/);
  assert.match(css, /\.bag-row--must\s*\{[\s\S]*?border:\s*2px solid var\(--fp-text\)/);
  assert.match(css, /\.bag-toolbar\s*\{/);
  assert.match(css, /\.bag-reset\s*\{[\s\S]*?min-height:\s*var\(--fp-touch-min\)/);
  assert.match(css, /\.bag-reset\[aria-disabled="true"\]\s*\{/);
  assert.doesNotMatch(css, /\.bag-reset[^}]*--fp-danger/);
  assert.match(css, /\.bag-toolbar__note\s*\{/);
  assert.match(css, /\.fees-table__amount\s*\{[\s\S]*?font-size:\s*var\(--fp-fs-number\)/);
  assert.match(css, /\.redflags-list\s*\{[\s\S]*?border-left:\s*3px solid var\(--fp-danger\)/);
  assert.match(css, /@media\s*\(max-width:\s*479px\)/);
  assert.match(css, /\.fees-table__row td\s*\{/);
  assert.doesNotMatch(css, /line-through/);
});
