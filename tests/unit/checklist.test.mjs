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

test('formatDisplayDate renders UTC dates in the active locale', () => {
  assert.equal(formatDisplayDate('2027-01-03', 'en-IN'), '3 Jan 2027');
  assert.equal(formatDisplayDate('2026-12-27', 'en-IN'), '27 Dec 2026');
  assert.match(formatDisplayDate('2026-12-27', 'hi-IN') ?? '', /[\u0900-\u097F]/);
  assert.equal(formatDisplayDate('not-a-date', 'en-IN'), null);
  assert.equal(formatDisplayDate(null, 'en-IN'), null);
});

test('checklist components and CSS encode the fixed semantics and in-memory ticks only', () => {
  const view = read('src/components/ChecklistView.tsx');
  const outbound = read('src/components/OutboundLink.tsx');
  const bridge = read('src/lib/checklistTestBridge.ts');
  const css = read('src/app/globals.css');

  // Fixed section order and headings.
  assert.match(view, /id="reality"[\s\S]*id="steps"[\s\S]*id="bag-check"[\s\S]*id="fees"[\s\S]*id="red-flags"[\s\S]*id="sources"/);
  assert.match(view, /t\('checklistRealityHeading'\)/);
  assert.match(view, /t\('checklistStepsHeading'\)/);
  assert.match(view, /t\('checklistBagHeading'\)/);
  assert.match(view, /t\('checklistFeesHeading'\)/);
  assert.match(view, /t\('checklistRedFlagsHeading'\)/);
  assert.match(view, /t\('checklistIfWrongHeading'\)/);
  assert.match(view, /t\('checklistSourcesHeading'\)/);
  assert.match(view, /<h4 className="step-item__title">/);
  assert.match(view, /aria-hidden="true"/);
  assert.match(view, /<fieldset/);
  assert.match(view, /<legend/);
  assert.match(view, /<table/);
  assert.match(view, /<caption/);
  assert.match(view, /<th scope="col">/);
  assert.match(view, /<time dateTime=/);
  assert.match(view, /<details/);
  assert.match(view, /<summary/);
  assert.match(view, /type="checkbox"/);
  assert.match(view, /data-testid="reality-check"/);
  assert.match(view, /data-testid="steps-section"/);
  assert.match(view, /data-testid="bag-section"/);
  assert.match(view, /data-testid="fees-table"/);
  assert.match(view, /data-testid="redflags-list"/);
  assert.match(view, /data-testid="complaint-block"/);
  assert.match(view, /data-testid="sources-footer"/);

  // Tick state is in-memory only for T-011; persistence belongs to T-012.
  assert.doesNotMatch(view, /localStorage|sessionStorage/);
  assert.doesNotMatch(outbound, /localStorage|sessionStorage/);
  assert.doesNotMatch(view, /Reset ticks|reset-ticks/);
  assert.doesNotMatch(view, /<button/);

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
  assert.match(css, /\.fees-table__amount\s*\{[\s\S]*?font-size:\s*var\(--fp-fs-number\)/);
  assert.match(css, /\.redflags-list\s*\{[\s\S]*?border-left:\s*3px solid var\(--fp-danger\)/);
  assert.match(css, /@media\s*\(max-width:\s*479px\)/);
  assert.match(css, /\.fees-table__row td\s*\{/);
  assert.doesNotMatch(css, /line-through/);
});
