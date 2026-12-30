import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  compileContent,
  CompileError,
  COMPILED_SCHEMA_VERSION,
} from '../../scripts/compile-content.mjs';
import { scanDist, formatScanReport } from '../../scripts/scan-dist.mjs';
import {
  isVerifiedRecord,
  guardVerifiedRecords,
  VerifiedOnly,
} from '../../src/lib/contentGuard.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const compileScript = path.join(root, 'scripts', 'compile-content.mjs');
const scanScript = path.join(root, 'scripts', 'scan-dist.mjs');
const contentRoot = path.join(root, 'content');
const verifiedFixture = path.join(root, 'tests', 'fixtures', 'content-verified');
const mixedFixture = path.join(root, 'tests', 'fixtures', 'content-mixed');
const fixturePublicRoot = path.join(root, 'tests', 'fixtures', 'public');
const generatedPath = path.join(root, 'src', 'generated', 'content.json');
const FIXED_NOW = '2026-12-30';

const BANNED_SHIPPED = /unverified|\btodo\b|\btbd\b|lorem|placeholder|coming\s+soon/i;
const BRACKET_TOKEN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const DEVANAGARI = /[\u0900-\u097F]/;

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function copyFixture(sourceDir = verifiedFixture) {
  const base = tmpDir('samjho-compile-src-');
  const dir = path.join(base, 'content');
  fs.cpSync(sourceDir, dir, { recursive: true });
  fs.cpSync(fixturePublicRoot, path.join(base, 'public'), { recursive: true });
  return dir;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
}

function withFixtureCopy(mutator, callback) {
  const dir = copyFixture();
  const api = {
    dir,
    read(name) {
      return readJson(path.join(dir, name));
    },
    write(name, value) {
      writeJson(path.join(dir, name), value);
    },
  };
  try {
    if (mutator) mutator(api);
    return callback(dir, api);
  } finally {
    fs.rmSync(path.dirname(dir), { recursive: true, force: true });
  }
}

function runCompile(args) {
  return spawnSync(process.execPath, [compileScript, ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

function runScan(args) {
  return spawnSync(process.execPath, [scanScript, ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

function makeTempDist(files) {
  const dir = tmpDir('samjho-dist-');
  for (const [relative, contents] of Object.entries(files)) {
    const file = path.join(dir, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents, 'utf8');
  }
  return dir;
}

function makeEmptyGeneratedFile(dir) {
  const file = path.join(dir, 'generated-content.json');
  writeJson(file, {
    schemaVersion: COMPILED_SCHEMA_VERSION,
    compiledOn: FIXED_NOW,
    sources: [],
    checklist: {
      realityCheck: null,
      steps: [],
      bagItems: [],
      fees: [],
      redFlags: [],
      complaintLinks: [],
    },
    cheque: { fields: [] },
    schemes: [],
    audio: [],
    waivers: [],
  });
  return file;
}

function collectStrings(value, out = []) {
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collectStrings(entry, out);
    return out;
  }
  if (value && typeof value === 'object') {
    for (const entry of Object.values(value)) collectStrings(entry, out);
  }
  return out;
}

function assertNoShippedLeaks(compiled) {
  assert.equal(JSON.stringify(compiled).includes('"status":"unverified"'), false);
  for (const text of collectStrings(compiled)) {
    assert.doesNotMatch(
      text,
      BANNED_SHIPPED,
      `compiled string contains a banned shipped string: ${text}`,
    );
    assert.doesNotMatch(
      text,
      BRACKET_TOKEN,
      `compiled string contains a bracketed token: ${text}`,
    );
  }
}

// ---------------------------------------------------------------------------
// Build-time allowlist compiler
// ---------------------------------------------------------------------------

test('compiler emits empty features for the current all-draft content', () => {
  const result = compileContent({ root: contentRoot, now: FIXED_NOW });
  const { compiled, stats } = result;

  assert.equal(compiled.schemaVersion, COMPILED_SCHEMA_VERSION);
  assert.equal(compiled.compiledOn, FIXED_NOW);
  assert.deepEqual(compiled.sources, []);
  assert.equal(compiled.checklist.realityCheck, null);
  assert.deepEqual(compiled.checklist.steps, []);
  assert.deepEqual(compiled.checklist.bagItems, []);
  assert.deepEqual(compiled.checklist.fees, []);
  assert.deepEqual(compiled.checklist.redFlags, []);
  assert.deepEqual(compiled.checklist.complaintLinks, []);
  assert.deepEqual(compiled.cheque.fields, []);
  assert.deepEqual(compiled.schemes, []);
  assert.deepEqual(compiled.audio, []);

  assert.equal(stats.sources.compiled, 0);
  assert.equal(stats.sources.raw, 4);
  assert.equal(stats.checklist.steps.compiled, 0);
  assert.equal(stats.checklist.steps.raw, 6);
  assert.equal(stats.checklist.bagItems.raw, 8);
  assert.equal(stats.checklist.fees.raw, 2);
  assert.equal(stats.checklist.redFlags.raw, 3);
  assert.equal(stats.checklist.complaintLinks.raw, 2);
  assert.equal(stats.chequeFields.compiled, 0);
  assert.equal(stats.chequeFields.raw, 8);
  assert.equal(stats.schemes.compiled, 0);
  assert.equal(stats.schemes.raw, 5);
  assert.equal(stats.audio.compiled, 0);
  assert.equal(stats.audio.raw, 16);

  const json = JSON.stringify(compiled);
  for (const leaked of [
    'unverified',
    'step.confirm-documents',
    'bag.aadhaar',
    'fee.account-opening',
    'flag.otp-pin-cvv',
    'complaint.bank-grievance',
    'pm-usp-csss',
    'https://www.rbi.org.in/',
    'Aadhaar card',
    'This guide is for opening your first bank account',
  ]) {
    assert.equal(json.includes(leaked), false, `compiled draft output leaked: ${leaked}`);
  }
  assertNoShippedLeaks(compiled);
});

test('compiler CLI writes the compiled content and is deterministic for --now', () => {
  const outDir = tmpDir('samjho-compile-out-');
  const outFile = path.join(outDir, 'nested', 'content.json');
  try {
    const first = runCompile([
      '--root=content',
      `--out=${outFile}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /sources: 0 kept \/ 4 read/);
    assert.match(first.stdout, /cheque fields: 0 kept \/ 8 read/);
    assert.match(first.stdout, /schemes: 0 kept \/ 5 read/);
    assert.match(first.stdout, /audio: 0 kept \/ 16 read/);
    assert.equal(first.stdout.includes('step.confirm-documents'), false);
    assert.equal(first.stdout.includes('https://www.rbi.org.in/'), false);

    const written = readJson(outFile);
    const expected = compileContent({ root: contentRoot, now: FIXED_NOW }).compiled;
    assert.deepEqual(written, expected);

    const second = runCompile([
      '--root=content',
      `--out=${outFile}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(second.status, 0, second.stderr);
    assert.deepEqual(readJson(outFile), written);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('compiler keeps the fully verified fixture intact', () => {
  const result = compileContent({ root: verifiedFixture, now: FIXED_NOW });
  const { compiled } = result;

  assert.equal(compiled.sources.length, 4);
  assert.deepEqual(
    compiled.sources.map((source) => source.id),
    ['src-fixture-rbi', 'src-fixture-cyber', 'src-fixture-scheme', 'src-fixture-india'],
  );
  assert.ok(compiled.checklist.realityCheck);
  assert.equal(compiled.checklist.steps.length, 6);
  assert.equal(compiled.checklist.bagItems.length, 8);
  assert.equal(compiled.checklist.fees.length, 2);
  assert.equal(compiled.checklist.redFlags.length, 3);
  assert.equal(compiled.checklist.complaintLinks.length, 2);
  assert.equal(compiled.cheque.fields.length, 8);
  assert.equal(compiled.schemes.length, 5);
  assert.equal(compiled.audio.length, 16);
  assert.deepEqual(compiled.waivers, []);

  const allItems = [
    compiled.checklist.realityCheck,
    ...compiled.checklist.steps,
    ...compiled.checklist.bagItems,
    ...compiled.checklist.fees,
    ...compiled.checklist.redFlags,
    ...compiled.checklist.complaintLinks,
    ...compiled.cheque.fields,
    ...compiled.schemes,
  ];
  for (const item of allItems) {
    assert.equal(item.status, 'verified');
    assert.ok(item.sourceIds.length > 0);
    assert.ok(item.verifiedBy);
    assert.ok(item.verifiedOn);
    assert.ok(item.recheckBy);
    assert.ok(item.hiReviewedBy);
    assert.ok(item.hiReviewedOn);
    assert.equal(isVerifiedRecord(item), true, `guard rejected compiled item ${item.id}`);
  }
  for (const step of compiled.checklist.steps) {
    assert.match(step.text['hi-IN'], DEVANAGARI);
    assert.match(step.title['hi-IN'], DEVANAGARI);
  }
  for (const scheme of compiled.schemes) {
    for (const key of ['name', 'who', 'benefit', 'catch']) {
      assert.match(scheme[key]['hi-IN'], DEVANAGARI);
    }
  }
  assert.equal(compiled.schemes[0].catch['en-IN'].includes('eligible'), true);
  assertNoShippedLeaks(compiled);

  const audioPairs = new Set(compiled.audio.map((entry) => `${entry.fieldId}:${entry.lang}`));
  assert.equal(audioPairs.size, 16);
  for (const field of compiled.cheque.fields) {
    assert.ok(audioPairs.has(`${field.id}:en`));
    assert.ok(audioPairs.has(`${field.id}:hi`));
  }

  const again = compileContent({ root: verifiedFixture, now: FIXED_NOW });
  assert.deepEqual(again.compiled, compiled, 'compiled output must be deterministic');

  const outDir = tmpDir('samjho-fixture-out-');
  const outFile = path.join(outDir, 'content.json');
  try {
    const run = runCompile([
      '--root=tests/fixtures/content-verified',
      `--out=${outFile}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /sources: 4 kept \/ 4 read/);
    assert.match(run.stdout, /schemes: 5 kept \/ 5 read/);
    assert.deepEqual(readJson(outFile), compiled);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('compiler carries only sanitized recorded waivers', () => {
  withFixtureCopy(
    ({ write }) => {
      write('waivers.json', {
        schemaVersion: 1,
        waivers: [
          {
            id: 'p1-cheque-six-fields',
            recordedBy: 'Fixture Owner (test only)',
            recordedOn: '2026-12-29',
            note: 'Recorded fixture waiver',
          },
          {
            id: 'd5-text-only-audio',
            recordedBy: 'Fixture Owner (test only)',
            recordedOn: '2026-12-30',
          },
          // Invalid entries below must be dropped without leaking their text.
          { id: 'unknown-waiver', recordedBy: 'Fixture Owner', recordedOn: '2026-12-29' },
          { id: 'p1-cheque-six-fields', recordedBy: 'Duplicate', recordedOn: '2026-12-29' },
          { id: 'd5-text-only-audio', recordedOn: '2026-12-29' },
          { id: 'd5-text-only-audio', recordedBy: 'Future', recordedOn: '2027-01-05' },
          {
            id: 'd5-text-only-audio',
            recordedBy: 'Future',
            recordedOn: 'not-a-date',
          },
          {
            id: 'p1-cheque-six-fields',
            recordedBy: 'Bracket [Name]',
            recordedOn: '2026-12-29',
          },
          {
            id: 'd5-text-only-audio',
            recordedBy: 'Note Owner',
            recordedOn: '2026-12-29',
            note: 'placeholder note',
          },
          {
            id: 'd5-text-only-audio',
            recordedBy: 'Number Note',
            recordedOn: '2026-12-29',
            note: 42,
          },
          'not-an-object',
        ],
      });
    },
    (dir) => {
      const { compiled, stats } = compileContent({ root: dir, now: FIXED_NOW });
      assert.deepEqual(compiled.waivers, [
        {
          id: 'p1-cheque-six-fields',
          recordedBy: 'Fixture Owner (test only)',
          recordedOn: '2026-12-29',
          note: 'Recorded fixture waiver',
        },
        {
          id: 'd5-text-only-audio',
          recordedBy: 'Fixture Owner (test only)',
          recordedOn: '2026-12-30',
        },
      ]);
      assert.deepEqual(stats.waivers, { raw: 11, compiled: 2 });
      assertNoShippedLeaks(compiled);
      const json = JSON.stringify(compiled);
      for (const leaked of ['unknown-waiver', 'Bracket [Name]', 'placeholder', 'Future']) {
        assert.equal(json.includes(leaked), false, `compiled waivers leaked: ${leaked}`);
      }

      const outDir = tmpDir('samjho-waiver-out-');
      const outFile = path.join(outDir, 'content.json');
      try {
        const run = runCompile([
          `--root=${dir}`,
          `--out=${outFile}`,
          `--now=${FIXED_NOW}`,
        ]);
        assert.equal(run.status, 0, run.stderr);
        assert.match(run.stdout, /waivers: 2 kept \/ 11 read/);
        assert.deepEqual(readJson(outFile).waivers, compiled.waivers);
      } finally {
        fs.rmSync(outDir, { recursive: true, force: true });
      }
    },
  );
});

test('mixed fixture compiles only verified records and leaks no omitted ids, urls or text', () => {
  const result = compileContent({ root: mixedFixture, now: FIXED_NOW });
  const { compiled } = result;

  assert.deepEqual(
    compiled.sources.map((source) => source.id),
    ['src-fixture-rbi', 'src-fixture-cyber', 'src-fixture-scheme', 'src-fixture-india'],
  );
  assert.ok(compiled.checklist.realityCheck);
  assert.deepEqual(
    compiled.checklist.steps.map((step) => step.id),
    ['step.fixture-1', 'step.fixture-2', 'step.fixture-3'],
  );
  assert.equal(compiled.checklist.bagItems.length, 5);
  assert.equal(compiled.checklist.fees.length, 1);
  assert.equal(compiled.checklist.redFlags.length, 2);
  assert.equal(compiled.checklist.complaintLinks.length, 1);
  assert.deepEqual(
    compiled.cheque.fields.map((field) => field.id),
    ['date', 'payee', 'amount-figures', 'amount-words'],
  );
  assert.deepEqual(
    compiled.schemes.map((scheme) => scheme.id),
    ['pm-usp-csss', 'aicte-pragati'],
  );
  assert.equal(compiled.audio.length, 8);
  const keptFieldIds = new Set(compiled.cheque.fields.map((field) => field.id));
  for (const entry of compiled.audio) {
    assert.equal(keptFieldIds.has(entry.fieldId), true);
  }

  const json = JSON.stringify(compiled);
  for (const leaked of [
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
    assert.equal(json.includes(leaked), false, `mixed fixture leaked omitted content: ${leaked}`);
  }
  assertNoShippedLeaks(compiled);

  const keptItems = [
    compiled.checklist.realityCheck,
    ...compiled.checklist.steps,
    ...compiled.checklist.bagItems,
    ...compiled.checklist.fees,
    ...compiled.checklist.redFlags,
    ...compiled.checklist.complaintLinks,
    ...compiled.cheque.fields,
    ...compiled.schemes,
  ];
  for (const item of keptItems) {
    assert.equal(isVerifiedRecord(item), true, `guard rejected mixed survivor ${item.id}`);
  }
});

test('compiler drops items past recheckBy or with future verification dates at the build clock', () => {
  const full = compileContent({ root: verifiedFixture, now: '2027-02-15' });
  assert.equal(full.compiled.checklist.steps.length, 6);
  assert.equal(full.compiled.cheque.fields.length, 8);
  assert.equal(full.compiled.schemes.length, 5);
  assert.equal(full.compiled.audio.length, 16);

  const expired = compileContent({ root: verifiedFixture, now: '2027-02-16' });
  assert.deepEqual(expired.compiled.sources, []);
  assert.equal(expired.compiled.checklist.realityCheck, null);
  assert.deepEqual(expired.compiled.checklist.steps, []);
  assert.deepEqual(expired.compiled.checklist.bagItems, []);
  assert.deepEqual(expired.compiled.checklist.fees, []);
  assert.deepEqual(expired.compiled.checklist.redFlags, []);
  assert.deepEqual(expired.compiled.checklist.complaintLinks, []);
  assert.deepEqual(expired.compiled.cheque.fields, []);
  assert.deepEqual(expired.compiled.schemes, []);
  assert.deepEqual(expired.compiled.audio, []);
  assert.equal(expired.stats.chequeFields.compiled, 0);

  const beforeVerification = compileContent({ root: verifiedFixture, now: '2026-12-27' });
  assert.equal(beforeVerification.compiled.checklist.steps.length, 0);
  assert.equal(beforeVerification.compiled.cheque.fields.length, 0);
  assert.equal(beforeVerification.compiled.schemes.length, 0);

  const outDir = tmpDir('samjho-expired-out-');
  const outFile = path.join(outDir, 'content.json');
  try {
    const run = runCompile([
      '--root=tests/fixtures/content-verified',
      `--out=${outFile}`,
      '--now=2027-02-16',
    ]);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(readJson(outFile).cheque.fields.length, 0);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('compiler drops individual records that fail verification, review, source, text or string rules', () => {
  const cases = [
    {
      label: 'status draft',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        Object.assign(data.steps[0], {
          status: 'unverified',
          verifiedBy: null,
          verifiedOn: null,
          recheckBy: null,
          hiReviewedBy: null,
          hiReviewedOn: null,
          title: { 'en-IN': data.steps[0].title['en-IN'], 'hi-IN': null },
          text: { 'en-IN': data.steps[0].text['en-IN'], 'hi-IN': null },
        });
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'missing verifiedBy',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        delete data.steps[0].verifiedBy;
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'missing hiReviewedBy',
      mutate: ({ read, write }) => {
        const data = read('cheque.json');
        data.fields[0].hiReviewedBy = null;
        write('cheque.json', data);
      },
      check: (compiled) => {
        assert.equal(compiled.cheque.fields.length, 7);
        assert.equal(compiled.cheque.fields.some((field) => field.id === 'date'), false);
      },
      leakedId: 'date',
    },
    {
      label: 'expired record',
      mutate: ({ read, write }) => {
        const data = read('schemes.json');
        data.schemes[0].recheckBy = '2026-12-29';
        write('schemes.json', data);
      },
      check: (compiled) => assert.equal(compiled.schemes.length, 4),
      leakedId: 'pm-usp-csss',
    },
    {
      label: 'future verifiedOn',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.fees[0].verifiedOn = '2027-01-05';
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.fees.length, 1),
      leakedId: 'fee.fixture-1',
    },
    {
      label: 'future hiReviewedOn',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.redFlags[0].hiReviewedOn = '2027-01-05';
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.redFlags.length, 2),
      leakedId: 'flag.fixture-1',
    },
    {
      label: 'missing Hindi text',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.steps[0].text['hi-IN'] = null;
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'Hindi text not Devanagari',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.steps[0].title['hi-IN'] = 'Latin only';
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'unresolved source id',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.steps[0].sourceIds = ['src-missing'];
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'bracket token',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.steps[0].text['en-IN'] += ' [Real Name]';
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'banned shipped token',
      mutate: ({ read, write }) => {
        const data = read('checklist.json');
        data.steps[0].text['en-IN'] += ' TODO';
        write('checklist.json', data);
      },
      check: (compiled) => assert.equal(compiled.checklist.steps.length, 5),
      leakedId: 'step.fixture-1',
    },
    {
      label: 'trust claim',
      mutate: ({ read, write }) => {
        const data = read('schemes.json');
        data.schemes[0].catch['en-IN'] += ' This is the official Samjho government app.';
        write('schemes.json', data);
      },
      check: (compiled) => assert.equal(compiled.schemes.length, 4),
      leakedId: 'pm-usp-csss',
    },
    {
      label: 'verdict word in structured name',
      mutate: ({ read, write }) => {
        const data = read('schemes.json');
        data.schemes[0].name['en-IN'] = 'Fixture eligible scheme';
        write('schemes.json', data);
      },
      check: (compiled) => assert.equal(compiled.schemes.length, 4),
      leakedId: 'pm-usp-csss',
    },
    {
      label: 'audio QA mismatch',
      mutate: ({ read, write }) => {
        const data = read('audio/manifest.json');
        const hiEntry = data.find((entry) => entry.fieldId === 'date' && entry.lang === 'hi');
        hiEntry.qaBy = 'Different Reviewer';
        write('audio/manifest.json', data);
      },
      check: (compiled) => {
        assert.equal(compiled.cheque.fields.length, 8);
        assert.equal(compiled.audio.length, 15);
      },
    },
  ];

  for (const testCase of cases) {
    withFixtureCopy(testCase.mutate, (dir) => {
      const result = compileContent({ root: dir, now: FIXED_NOW });
      testCase.check(result.compiled);
      assertNoShippedLeaks(result.compiled);
      const json = JSON.stringify(result.compiled);
      if (testCase.leakedId) {
        assert.equal(
          json.includes(testCase.leakedId),
          false,
          `${testCase.label} leaked omitted id ${testCase.leakedId}`,
        );
      }
      if (testCase.label === 'bracket token') assert.equal(json.includes('[Real Name]'), false);
      if (testCase.label === 'banned shipped token') assert.equal(/\bTODO\b/.test(json), false);
      if (testCase.label === 'trust claim') assert.equal(json.includes('official Samjho'), false);
      if (testCase.label === 'verdict word in structured name') {
        assert.equal(json.includes('eligible scheme'), false);
      }
    });
  }

  // Verdict wording remains allowed in scheme catch prose, where it describes a rule.
  withFixtureCopy(
    ({ read, write }) => {
      const data = read('schemes.json');
      data.schemes[0].catch['en-IN'] += ' Make sure you are eligible before applying.';
      write('schemes.json', data);
    },
    (dir) => {
      const result = compileContent({ root: dir, now: FIXED_NOW });
      assert.equal(result.compiled.schemes.length, 5);
    },
  );
});

test('an invalid source drops dependent items and never ships the source itself', () => {
  withFixtureCopy(
    ({ read, write }) => {
      const data = read('sources.json');
      data.sources.find((source) => source.id === 'src-fixture-rbi').checkedOn = null;
      write('sources.json', data);
    },
    (dir) => {
      const result = compileContent({ root: dir, now: FIXED_NOW });
      const { compiled } = result;
      assert.equal(compiled.sources.some((source) => source.id === 'src-fixture-rbi'), false);
      assert.equal(compiled.checklist.steps.length, 0);
      assert.equal(compiled.checklist.bagItems.length, 0);
      assert.equal(compiled.checklist.fees.length, 0);
      assert.equal(compiled.cheque.fields.length, 0);
      assert.equal(compiled.audio.length, 0);
      assert.equal(compiled.checklist.complaintLinks.length, 1);
      assert.equal(
        compiled.checklist.complaintLinks[0].id,
        'complaint.fixture-2',
      );
      const json = JSON.stringify(compiled);
      assert.equal(json.includes('rbi.org.in/fixture-test-page'), false);
      assert.equal(json.includes('src-fixture-rbi'), false);
      assert.equal(json.includes('Fixture RBI official page'), false);
    },
  );

  withFixtureCopy(
    ({ read, write }) => {
      const data = read('sources.json');
      data.sources[0].url = 'http://www.rbi.org.in/fixture-test-page';
      write('sources.json', data);
    },
    (dir) => {
      const result = compileContent({ root: dir, now: FIXED_NOW });
      assert.equal(result.compiled.sources.some((source) => source.id === 'src-fixture-rbi'), false);
      assert.equal(result.compiled.cheque.fields.length, 0);
    },
  );
});

test('malformed or invalid content fails readably without overwriting output; bad usage exits 2', () => {
  const outDir = tmpDir('samjho-compile-bad-');
  const outFile = path.join(outDir, 'content.json');
  try {
    // Missing required file.
    withFixtureCopy(
      ({ dir }) => fs.rmSync(path.join(dir, 'checklist.json')),
      (dir) => {
        fs.writeFileSync(outFile, 'KEEP-ME', 'utf8');
        const run = runCompile([
          `--root=${dir}`,
          `--out=${outFile}`,
          `--now=${FIXED_NOW}`,
        ]);
        assert.equal(run.status, 1);
        assert.match(run.stderr, /missing required file: checklist\.json/);
        assert.equal(fs.readFileSync(outFile, 'utf8'), 'KEEP-ME');
      },
    );

    // Malformed JSON.
    withFixtureCopy(
      ({ dir }) => fs.writeFileSync(path.join(dir, 'schemes.json'), '{ not json', 'utf8'),
      (dir) => {
        fs.rmSync(outFile, { force: true });
        const run = runCompile([
          `--root=${dir}`,
          `--out=${outFile}`,
          `--now=${FIXED_NOW}`,
        ]);
        assert.equal(run.status, 1);
        assert.match(run.stderr, /malformed JSON in schemes\.json/);
        assert.equal(fs.existsSync(outFile), false);
      },
    );

    // Invalid top-level shape.
    withFixtureCopy(
      ({ dir }) => writeJson(path.join(dir, 'sources.json'), { schemaVersion: 1, sources: {} }),
      (dir) => {
        const run = runCompile([
          `--root=${dir}`,
          `--out=${outFile}`,
          `--now=${FIXED_NOW}`,
        ]);
        assert.equal(run.status, 1);
        assert.match(run.stderr, /sources\.json "sources" must be an array/);
      },
    );

    // Wrong schema version.
    withFixtureCopy(
      ({ dir }) => writeJson(path.join(dir, 'cheque.json'), { schemaVersion: 2, fields: [] }),
      (dir) => {
        const run = runCompile([
          `--root=${dir}`,
          `--out=${outFile}`,
          `--now=${FIXED_NOW}`,
        ]);
        assert.equal(run.status, 1);
        assert.match(run.stderr, /cheque\.json schemaVersion must be 1/);
      },
    );

    // Missing root directory.
    const missingRoot = runCompile([
      `--root=${path.join(outDir, 'does-not-exist')}`,
      `--out=${outFile}`,
    ]);
    assert.equal(missingRoot.status, 1);
    assert.match(missingRoot.stderr, /missing required file: sources\.json/);

    // Usage errors exit 2.
    for (const args of [
      ['--now=2026-99-99'],
      ['--now=not-a-date'],
      ['--wat'],
      ['--out'],
    ]) {
      const run = runCompile(args);
      assert.equal(run.status, 2, `expected usage error for ${args.join(' ')}`);
      assert.match(run.stderr, /compile-content:/);
    }
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }

  assert.throws(
    () => compileContent({ root: verifiedFixture, now: '2026-99-99' }),
    CompileError,
  );
  assert.throws(() => compileContent(), /root is required/);
  assert.throws(() => compileContent({ now: FIXED_NOW }), /root is required/);
});

// ---------------------------------------------------------------------------
// Runtime render guard
// ---------------------------------------------------------------------------

test('render guard rejects non-verified or incomplete records and renders verified ones only', () => {
  const { compiled } = compileContent({ root: verifiedFixture, now: FIXED_NOW });
  const step = compiled.checklist.steps[0];
  const scheme = compiled.schemes[0];
  const field = compiled.cheque.fields[0];

  assert.equal(isVerifiedRecord(step), true);
  assert.equal(isVerifiedRecord(scheme), true);
  assert.equal(isVerifiedRecord(field), true);

  const invalidRecords = [
    null,
    undefined,
    42,
    'verified',
    [],
    {},
    { ...step, status: 'draft' },
    { ...step, status: undefined },
    { ...step, id: '' },
    { ...step, id: '  ' },
    { ...step, id: '[Real Name]' },
    { ...step, sourceIds: [] },
    { ...step, sourceIds: 'src-fixture-rbi' },
    { ...step, sourceIds: [''] },
    { ...step, verifiedBy: '' },
    { ...step, verifiedBy: '[Real Name]' },
    { ...step, verifiedOn: '' },
    { ...step, verifiedOn: '2026-02-30' },
    { ...step, recheckBy: step.verifiedOn },
    { ...step, recheckBy: '2026-12-27' },
    { ...step, hiReviewedBy: null },
    { ...step, hiReviewedBy: '[Real Name]' },
    { ...step, hiReviewedOn: 'not-a-date' },
    { ...step, text: { 'en-IN': 'Only English', 'hi-IN': null } },
    { ...step, text: { 'en-IN': 'Only English', 'hi-IN': 'Latin only' } },
    { ...step, text: { 'en-IN': '', 'hi-IN': step.text['hi-IN'] } },
    { ...step, text: 'plain string' },
    { ...step, title: { 'en-IN': 'Title', 'hi-IN': 'Latin only' } },
    { ...step, text: { ...step.text, 'en-IN': 'Bracket [Real Name]' } },
    { ...scheme, catch: { 'en-IN': 'Catch [TODO]', 'hi-IN': scheme.catch['hi-IN'] } },
  ];
  for (const record of invalidRecords) {
    assert.equal(isVerifiedRecord(record), false, `guard accepted invalid record: ${JSON.stringify(record)}`);
  }

  const mixed = [step, { ...step, status: 'draft' }, scheme, null, field, {}];
  assert.deepEqual(guardVerifiedRecords(mixed), [step, scheme, field]);
  assert.deepEqual(guardVerifiedRecords(null), []);
  assert.deepEqual(guardVerifiedRecords([{ status: 'unverified' }]), []);

  const verifiedMarkup = renderToStaticMarkup(
    createElement(VerifiedOnly, { record: step }, createElement('p', null, 'Verified content')),
  );
  assert.equal(verifiedMarkup, '<p>Verified content</p>');

  const invalidSamples = [
    { ...step, status: 'unverified' },
    { ...step, status: 'draft' },
    { ...step, verifiedBy: null },
    { ...step, hiReviewedBy: '' },
    { ...step, sourceIds: [] },
    { ...step, recheckBy: '2026-12-27' },
    { ...step, text: { 'en-IN': 'English', 'hi-IN': null } },
    null,
    undefined,
    {},
  ];
  for (const record of invalidSamples) {
    const markup = renderToStaticMarkup(
      createElement(VerifiedOnly, { record }, createElement('p', null, 'Should not render')),
    );
    assert.equal(markup, '', `guard rendered a rejected record: ${markup}`);
    assert.equal(markup.includes('Should not render'), false);
  }

  // A list path: only verified records appear, and a rejected record contributes no DOM.
  const listMarkup = renderToStaticMarkup(
    createElement(
      'ul',
      null,
      mixed.map((record, index) =>
        createElement(
          VerifiedOnly,
          { key: index, record },
          createElement('li', { 'data-testid': `row-${index}` }, `BODY-${index}`),
        ),
      ),
    ),
  );
  assert.match(listMarkup, /BODY-0/);
  assert.match(listMarkup, /BODY-2/);
  assert.match(listMarkup, /BODY-4/);
  assert.equal(listMarkup.includes('BODY-1'), false);
  assert.equal(listMarkup.includes('BODY-3'), false);
  assert.equal(listMarkup.includes('BODY-5'), false);
  assert.doesNotMatch(listMarkup, /unverified|badge|placeholder/i);
});

test('guard accepts compiled mixed-fixture survivors and rejects raw omitted records', () => {
  const compiled = compileContent({ root: mixedFixture, now: FIXED_NOW }).compiled;
  const rawSteps = readJson(path.join(mixedFixture, 'checklist.json')).steps;
  const kept = guardVerifiedRecords(compiled.checklist.steps);
  assert.equal(kept.length, 3);
  assert.equal(isVerifiedRecord(rawSteps[3]), false);
  // rawSteps[4] is metadata-complete but expired: compile-time filtering drops it
  // (runtime freshness is left to T-007), so it never reaches the compiled list.
  assert.equal(isVerifiedRecord(rawSteps[5]), false);
  assert.equal(
    compiled.checklist.steps.some((step) => step.id === rawSteps[4].id),
    false,
  );
  assert.equal(isVerifiedRecord(compiled.sources[0]), false);
});

// ---------------------------------------------------------------------------
// Built-bundle scan
// ---------------------------------------------------------------------------

test('dist scan passes a clean bundle and rejects forbidden markers, fixture leaks and unshipped content', () => {
  const safeDir = makeTempDist({
    'index.html': '<!doctype html><html><body>Safe app shell</body></html>',
    'assets/app.js': 'console.log("safe");',
  });
  const generatedDir = tmpDir('samjho-scan-generated-');
  const generated = makeEmptyGeneratedFile(generatedDir);
  try {
    const clean = scanDist({ distDir: safeDir, contentRoot, generatedPath: generated });
    assert.equal(clean.ok, true, formatScanReport(clean));
    assert.ok(clean.scannedFiles >= 2);
    assert.ok(clean.candidateCount > 0);

    const cliClean = runScan([
      `--dist=${safeDir}`,
      `--content=${contentRoot}`,
      `--generated=${generated}`,
    ]);
    assert.equal(cliClean.status, 0, cliClean.stderr);
    assert.match(cliClean.stdout, /PASS/);
  } finally {
    fs.rmSync(safeDir, { recursive: true, force: true });
  }

  const forbiddenCases = [
    ['{"status":"unverified"}', 'status:unverified'],
    ['{"status": "unverified"}', 'status:unverified'],
    ['<p>UNVERIFIED</p>', 'UNVERIFIED'],
    ['<p>unverified</p>', 'UNVERIFIED'],
    ['<p>TODO</p>', 'TODO'],
    ['<p>TBD</p>', 'TBD'],
    ['<p>Lorem ipsum</p>', 'lorem'],
    ['<p>placeholder content</p>', 'placeholder'],
    ['<p>Coming soon</p>', 'coming soon'],
    ['<p>Coming   soon</p>', 'coming soon'],
    ['<p>Fixture Verifier (test only)</p>', 'fixture-verifier'],
    ['<p>Fixture Reviewer (test only)</p>', 'fixture-reviewer'],
    ['<p>Fixture Owner QA (test only)</p>', 'fixture-qa'],
    ['<a href="https://www.rbi.org.in/fixture-test-page">x</a>', 'fixture-url'],
    ['<p>tests/fixtures/content-verified</p>', 'fixture-dir'],
    ['<p>SYNTHETIC-HINDI-FIXTURE-NOT-FOR-PRODUCTION</p>', 'fixture-hindi-sentinel'],
    ['<p>MIXED-DROP-CONTENT-SENTINEL</p>', 'fixture-mixed-sentinel'],
  ];
  for (const [contents, markerName] of forbiddenCases) {
    const dir = makeTempDist({ 'index.html': contents });
    try {
      const result = scanDist({ distDir: dir, contentRoot, generatedPath: generated });
      assert.equal(result.ok, false, `dist scan missed ${markerName}`);
      assert.ok(
        result.issues.some((issue) => issue.kind === 'forbidden' && issue.message.includes(markerName)),
        `expected forbidden marker ${markerName}: ${formatScanReport(result)}`,
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  // Current draft strings are not cleared by the empty compiled output.
  const draftChecklist = readJson(path.join(contentRoot, 'checklist.json'));
  const draftText = draftChecklist.steps[0].text['en-IN'];
  const leakDir = makeTempDist({ 'assets/app.js': `const x = ${JSON.stringify(draftText)};` });
  try {
    const leak = scanDist({ distDir: leakDir, contentRoot, generatedPath: generated });
    assert.equal(leak.ok, false);
    assert.ok(leak.issues.some((issue) => issue.kind === 'draft-leak'));

    const cliLeak = runScan([
      `--dist=${leakDir}`,
      `--content=${contentRoot}`,
      `--generated=${generated}`,
    ]);
    assert.equal(cliLeak.status, 1);
    assert.match(cliLeak.stdout, /draft-leak|uncompiled content|not cleared/);
  } finally {
    fs.rmSync(leakDir, { recursive: true, force: true });
  }

  // Fixture-only copy from the synthetic fixture directories is flagged even when it
  // is not present in the current draft content.
  const fixtureLeakDir = makeTempDist({
    'index.html': '<p>Fixture step body 1 with a short plain-language sentence.</p>',
  });
  try {
    const fixtureLeak = scanDist({
      distDir: fixtureLeakDir,
      contentRoot,
      generatedPath: generated,
    });
    assert.equal(fixtureLeak.ok, false);
    assert.ok(fixtureLeak.issues.some((issue) => issue.kind === 'fixture-leak'));
  } finally {
    fs.rmSync(fixtureLeakDir, { recursive: true, force: true });
  }

  // Synthetic fixture audio (binary clips) must never ship in dist either.
  const audioFixtureNameDir = tmpDir('samjho-dist-audio-name-');
  const audioFixtureSentinelDir = tmpDir('samjho-dist-audio-sentinel-');
  const audioSafeDir = tmpDir('samjho-dist-audio-safe-');
  try {
    const header = Buffer.alloc(64, 0);
    header.write('ID3', 0, 'ascii');
    header[10] = 0xff;
    header[11] = 0xfb;
    header[12] = 0x90;
    header[13] = 0x64;
    fs.mkdirSync(path.join(audioFixtureNameDir, 'audio'), { recursive: true });
    fs.writeFileSync(
      path.join(audioFixtureNameDir, 'audio', 'fixture-date-en.mp3'),
      header,
    );
    const named = scanDist({
      distDir: audioFixtureNameDir,
      contentRoot,
      generatedPath: generated,
    });
    assert.equal(named.ok, false);
    assert.ok(
      named.issues.some(
        (issue) => issue.kind === 'fixture-leak' && /test fixture audio file/.test(issue.message),
      ),
      formatScanReport(named),
    );

    fs.mkdirSync(path.join(audioFixtureSentinelDir, 'audio'), { recursive: true });
    const sentinelClip = Buffer.concat([
      header,
      Buffer.from('SAMJHO-FIXTURE-AUDIO-TEST-ONLY date en', 'ascii'),
    ]);
    fs.writeFileSync(path.join(audioFixtureSentinelDir, 'audio', 'date-en.mp3'), sentinelClip);
    const sentinel = scanDist({
      distDir: audioFixtureSentinelDir,
      contentRoot,
      generatedPath: generated,
    });
    assert.equal(sentinel.ok, false);
    assert.ok(
      sentinel.issues.some(
        (issue) =>
          issue.kind === 'fixture-leak' && /fixture audio marker/.test(issue.message),
      ),
      formatScanReport(sentinel),
    );

    fs.mkdirSync(path.join(audioSafeDir, 'audio'), { recursive: true });
    const safeClip = Buffer.alloc(64, 0);
    safeClip.write('ID3', 0, 'ascii');
    safeClip[10] = 0xff;
    safeClip[11] = 0xfb;
    safeClip[12] = 0x90;
    safeClip[13] = 0x64;
    fs.writeFileSync(path.join(audioSafeDir, 'audio', 'date-en.mp3'), safeClip);
    const safe = scanDist({
      distDir: audioSafeDir,
      contentRoot,
      generatedPath: generated,
    });
    assert.equal(safe.ok, true, formatScanReport(safe));
  } finally {
    fs.rmSync(audioFixtureNameDir, { recursive: true, force: true });
    fs.rmSync(audioFixtureSentinelDir, { recursive: true, force: true });
    fs.rmSync(audioSafeDir, { recursive: true, force: true });
    fs.rmSync(generatedDir, { recursive: true, force: true });
  }

  // Content present in the compiled output is allowed through the draft-leak check.
  const tmpContent = tmpDir('samjho-scan-content-');
  const tmpGeneratedDir = tmpDir('samjho-scan-compiled-');
  const safeDistDir = makeTempDist({
    'index.html': '<p>VERIFIED-SAFE-CONTENT</p>',
    'app.js': 'const url = "https://www.india.gov.in/verified-safe-path";',
  });
  try {
    writeJson(path.join(tmpContent, 'sources.json'), {
      schemaVersion: 1,
      sources: [
        {
          id: 'src-safe',
          title: 'VERIFIED-SAFE-CONTENT',
          publisher: 'Safe publisher',
          url: 'https://www.india.gov.in/verified-safe-path',
          official: true,
        },
      ],
    });
    const tmpGenerated = path.join(tmpGeneratedDir, 'content.json');
    writeJson(tmpGenerated, {
      schemaVersion: 1,
      compiledOn: FIXED_NOW,
      sources: [
        {
          id: 'src-safe',
          title: 'VERIFIED-SAFE-CONTENT',
          publisher: 'Safe publisher',
          url: 'https://www.india.gov.in/verified-safe-path',
          official: true,
          checkedOn: FIXED_NOW,
          checkedBy: 'Fixture Verifier (test only)',
        },
      ],
    });
    const allowed = scanDist({
      distDir: safeDistDir,
      contentRoot: tmpContent,
      generatedPath: tmpGenerated,
    });
    assert.equal(allowed.ok, true, formatScanReport(allowed));
  } finally {
    fs.rmSync(tmpContent, { recursive: true, force: true });
    fs.rmSync(tmpGeneratedDir, { recursive: true, force: true });
    fs.rmSync(safeDistDir, { recursive: true, force: true });
  }
});

test('dist scan CLI handles missing input and usage errors readably', () => {
  const missing = runScan(['--dist=does-not-exist', '--generated=does-not-exist.json']);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /dist directory not found/);

  const unknown = runScan(['--wat']);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown argument/);

  const missingValue = runScan(['--dist']);
  assert.equal(missingValue.status, 2);
  assert.match(missingValue.stderr, /--dist requires a value/);
});

// ---------------------------------------------------------------------------
// Build wiring and current built output
// ---------------------------------------------------------------------------

test('build scripts wire compile-content before build and dist scan after build', () => {
  const pkg = readJson(path.join(root, 'package.json'));
  assert.match(pkg.scripts.prebuild, /compile-content\.mjs/);
  assert.match(pkg.scripts.postbuild, /scan-dist\.mjs/);
  assert.match(pkg.scripts.predev, /compile-content\.mjs/);
  assert.ok(pkg.scripts['compile:content']);
  assert.ok(pkg.scripts['scan:dist']);

  const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(gitignore, /^src\/generated\/$/m);

  const availability = fs.readFileSync(path.join(root, 'src/lib/availability.ts'), 'utf8');
  assert.match(availability, /checklist:\s*false/);
  assert.match(availability, /cheque:\s*false/);
  assert.match(availability, /schemes:\s*false/);
  assert.match(availability, /getCompiledContent\(\)/);
  assert.match(availability, /getCompiledContentSnapshot/);

  const compiledModule = fs.readFileSync(path.join(root, 'src/lib/compiledContent.ts'), 'utf8');
  assert.match(compiledModule, /@\/generated\/content\.json/);
  assert.match(compiledModule, /getCompiledContent/);

  assert.ok(fs.existsSync(path.join(root, 'src/components/VerifiedOnly.tsx')));
});

test('current built dist, when present, passes the bundle scan', () => {
  const distDir = path.join(root, 'dist');
  if (!fs.existsSync(distDir)) return;
  assert.ok(fs.existsSync(generatedPath), 'prebuild should have generated src/generated/content.json');
  const result = scanDist({ distDir, contentRoot, generatedPath });
  assert.equal(result.ok, true, formatScanReport(result));
});
