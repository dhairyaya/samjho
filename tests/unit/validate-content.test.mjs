import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  validateContent,
  formatReport,
  ALL_CHEQUE_FIELDS,
  P1_CHEQUE_FIELDS,
  APPROVED_SCHEME_IDS,
} from '../../scripts/validate-content.mjs';
import { validateAudioContent } from '../../scripts/validate-audio.mjs';
import { classifyContentUrl, isOfficialHost } from '../../scripts/content-allowlist.mjs';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const script = path.join(root, 'scripts', 'validate-content.mjs');
const audioScript = path.join(root, 'scripts', 'validate-audio.mjs');
const fixtureRoot = path.join(root, 'tests', 'fixtures', 'content-verified');
const fixturePublicRoot = path.join(root, 'tests', 'fixtures', 'public');
const FIXED_NOW = '2026-12-30';

const FILE_BY_KEY = {
  sources: 'sources.json',
  checklist: 'checklist.json',
  cheque: 'cheque.json',
  schemes: 'schemes.json',
  waivers: 'waivers.json',
  audio: path.join('audio', 'manifest.json'),
};

function runCli(args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
}

function runAudioCli(args) {
  return spawnSync(process.execPath, [audioScript, ...args], { cwd: root, encoding: 'utf8' });
}

function makeFixture(mutator) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'samjho-content-'));
  fs.cpSync(fixtureRoot, dir, { recursive: true });
  const publicRoot = path.join(dir, 'public');
  fs.cpSync(fixturePublicRoot, publicRoot, { recursive: true });
  if (mutator) {
    const api = {
      dir,
      publicRoot,
      read(key) {
        return JSON.parse(fs.readFileSync(path.join(dir, FILE_BY_KEY[key]), 'utf8'));
      },
      write(key, value) {
        const file = path.join(dir, FILE_BY_KEY[key]);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify(value, null, 2));
      },
    };
    mutator(api);
  }
  return dir;
}

function validateFixture(mutator, { mode = 'release', now = FIXED_NOW, publicRoot } = {}) {
  const dir = makeFixture(mutator);
  try {
    return validateContent({
      root: dir,
      mode,
      now,
      publicRoot: publicRoot ?? path.join(dir, 'public'),
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function expectPass(result, label = '') {
  assert.equal(result.ok, true, `${label}\n${formatReport(result)}`);
}

function expectFailure(result, category, pattern) {
  assert.equal(result.ok, false, `expected a ${category} failure for ${pattern}`);
  const found = result.issues.find((issue) => {
    if (issue.category !== category) return false;
    const text = `${issue.path}: ${issue.message}`;
    return pattern instanceof RegExp ? pattern.test(text) : text.includes(pattern);
  });
  assert.ok(
    found,
    `expected [${category}] issue matching ${pattern}; got:\n${formatReport(result)}`,
  );
}

function addWaiver(waivers, waiver) {
  waivers.waivers.push({ recordedBy: 'Fixture Owner (test only)', recordedOn: '2026-12-29', ...waiver });
}

function applyP1({ read, write }) {
  const cheque = read('cheque');
  cheque.fields = cheque.fields.filter((field) => P1_CHEQUE_FIELDS.includes(field.id));
  write('cheque', cheque);
  const manifest = read('audio');
  write('audio', manifest.filter((entry) => P1_CHEQUE_FIELDS.includes(entry.fieldId)));
  const waivers = read('waivers');
  addWaiver(waivers, { id: 'p1-cheque-six-fields', note: 'Fixture P1 waiver for tests' });
  write('waivers', waivers);
}

function appendToFirstKey(value) {
  // helper for deep cloning fixture nodes
  return JSON.parse(JSON.stringify(value));
}

// ---------------------------------------------------------------------------
// Positive fixtures + CLI behaviour
// ---------------------------------------------------------------------------

test('verified test fixture passes release and draft validation at the fixed clock', () => {
  expectPass(validateFixture(null, { mode: 'release' }), 'fixture release');
  expectPass(validateFixture(null, { mode: 'draft' }), 'fixture draft');
  assert.deepEqual([...ALL_CHEQUE_FIELDS], [
    'date',
    'payee',
    'amount-figures',
    'amount-words',
    'crossing',
    'signature',
    'cheque-number',
    'micr-band',
  ]);
  assert.deepEqual([...P1_CHEQUE_FIELDS], [
    'date',
    'payee',
    'amount-figures',
    'amount-words',
    'crossing',
    'signature',
  ]);
  assert.deepEqual([...APPROVED_SCHEME_IDS], [
    'pm-usp-csss',
    'aicte-pragati',
    'eshram',
    'pm-internship',
    'pmsby',
  ]);
});

test('CLI: fixture passes release, current drafts pass draft mode and fail release mode readably', () => {
  const fixtureRun = runCli([
    '--mode=release',
    `--root=${path.relative(root, fixtureRoot)}`,
    `--now=${FIXED_NOW}`,
  ]);
  assert.equal(fixtureRun.status, 0, fixtureRun.stdout + fixtureRun.stderr);
  assert.match(fixtureRun.stdout, /PASS/);

  const draftRun = runCli(['--mode=draft', `--now=${FIXED_NOW}`]);
  assert.equal(draftRun.status, 0, draftRun.stdout + draftRun.stderr);
  assert.match(draftRun.stdout, /mode: draft/);
  assert.match(draftRun.stdout, /PASS/);

  const releaseRun = runCli(['--mode=release', `--now=${FIXED_NOW}`]);
  assert.equal(releaseRun.status, 1, releaseRun.stdout + releaseRun.stderr);
  assert.match(releaseRun.stdout, /Content validation — mode: release/);
  assert.match(releaseRun.stdout, /FAIL: \d+ issue\(s\) across \d+ categor/);
  assert.match(releaseRun.stdout, /\[status\] \d+ issue\(s\)/);
  assert.match(releaseRun.stdout, /status is "unverified"/);
  assert.match(releaseRun.stdout, /\[sources\] \d+ issue\(s\)/);
  assert.match(releaseRun.stdout, /checkedOn is required in release mode/);
  assert.match(releaseRun.stdout, /\[audio\] \d+ issue\(s\)/);
  assert.match(releaseRun.stdout, /missing or invalid audio metadata/);
  assert.match(releaseRun.stdout, /\[hindi\] \d+ issue\(s\)/);
  assert.match(releaseRun.stdout, /requires hi-IN text/);
});

test('CLI: --public-root/--assets-root aliases and standalone validate-audio', () => {
  const dir = makeFixture();
  const publicRoot = path.join(dir, 'public');
  try {
    const passPublic = runCli([
      '--mode=release',
      `--root=${dir}`,
      `--public-root=${publicRoot}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(passPublic.status, 0, passPublic.stdout + passPublic.stderr);
    const passAssets = runCli([
      '--mode=release',
      `--root=${dir}`,
      `--assets-root=${publicRoot}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(passAssets.status, 0, passAssets.stdout + passAssets.stderr);

    const defaultMissing = runCli([
      '--mode=release',
      `--root=${dir}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(defaultMissing.status, 1);
    assert.match(defaultMissing.stdout, /missing audio file for date \(en\)/);

    const audioPass = runAudioCli([
      '--mode=release',
      `--root=${dir}`,
      `--public-root=${publicRoot}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(audioPass.status, 0, audioPass.stdout + audioPass.stderr);
    assert.match(audioPass.stdout, /PASS/);

    const audioAlias = runAudioCli([
      '--mode=release',
      `--root=${fixtureRoot}`,
      `--assets-root=${fixturePublicRoot}`,
      `--now=${FIXED_NOW}`,
    ]);
    assert.equal(audioAlias.status, 0, audioAlias.stdout + audioAlias.stderr);

    const audioDraft = runAudioCli(['--mode=draft', `--root=${dir}`, `--now=${FIXED_NOW}`]);
    assert.equal(audioDraft.status, 0, audioDraft.stdout + audioDraft.stderr);

    const audioReleaseDraft = runAudioCli(['--mode=release', `--now=${FIXED_NOW}`]);
    assert.equal(audioReleaseDraft.status, 1);
    assert.match(audioReleaseDraft.stdout, /\[audio\]/);
    assert.match(audioReleaseDraft.stdout, /missing audio file|missing or invalid audio metadata/);
    assert.doesNotMatch(audioReleaseDraft.stdout, /\[status\]/);

    const layoutBase = fs.mkdtempSync(path.join(os.tmpdir(), 'samjho-layout-'));
    try {
      const contentDir = path.join(layoutBase, 'content');
      const siblingPublic = path.join(layoutBase, 'public');
      fs.cpSync(fixtureRoot, contentDir, { recursive: true });
      fs.cpSync(fixturePublicRoot, siblingPublic, { recursive: true });
      const layoutRun = runCli([
        '--mode=release',
        `--root=${contentDir}`,
        `--now=${FIXED_NOW}`,
      ]);
      assert.equal(layoutRun.status, 0, layoutRun.stdout + layoutRun.stderr);
      const layoutAudioRun = runAudioCli([
        '--mode=release',
        `--root=${contentDir}`,
        `--now=${FIXED_NOW}`,
      ]);
      assert.equal(layoutAudioRun.status, 0, layoutAudioRun.stdout + layoutAudioRun.stderr);
    } finally {
      fs.rmSync(layoutBase, { recursive: true, force: true });
    }

    assert.equal(runCli(['--public-root']).status, 2);
    assert.equal(runCli(['--assets-root=']).status, 2);
    assert.equal(runAudioCli(['--wat']).status, 2);
    assert.equal(runAudioCli(['--mode=ship']).status, 2);
    assert.equal(runAudioCli(['--public-root']).status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI: --now is deterministic and drives freshness expiry', () => {
  const fixtureArgs = ['--mode=release', `--root=${fixtureRoot}`];
  const passRun = runCli([...fixtureArgs, `--now=${FIXED_NOW}`]);
  assert.equal(passRun.status, 0, passRun.stdout);
  const passAgain = runCli([...fixtureArgs, `--now=${FIXED_NOW}`]);
  assert.equal(passAgain.stdout, passRun.stdout, 'report must be deterministic for the same --now');

  const releaseA = runCli(['--mode=release', `--now=${FIXED_NOW}`]);
  const releaseB = runCli(['--mode=release', `--now=${FIXED_NOW}`]);
  assert.equal(releaseA.status, 1);
  assert.equal(releaseA.stdout, releaseB.stdout, 'release failure report must be deterministic');

  const expiredRun = runCli([...fixtureArgs, '--now=2027-02-16']);
  assert.equal(expiredRun.status, 1, expiredRun.stdout);
  assert.match(expiredRun.stdout, /\[freshness\]/);
  assert.match(expiredRun.stdout, /recheckBy 2027-02-15 is in the past/);
});

test('recheckBy boundary: not expired on recheckBy date, expired the next day', () => {
  const mutate = ({ read, write }) => {
    const checklist = read('checklist');
    checklist.steps[0].recheckBy = '2026-12-29';
    write('checklist', checklist);
  };
  expectPass(validateFixture(mutate, { now: '2026-12-29' }), 'recheckBy day itself is not past');
  const expired = validateFixture(mutate, { now: '2026-12-30' });
  expectFailure(expired, 'freshness', 'recheckBy 2026-12-29 is in the past');
});

test('CLI usage errors exit 2; missing files and malformed JSON exit 1 with a readable report', () => {
  const badMode = runCli(['--mode=ship']);
  assert.equal(badMode.status, 2);
  assert.match(badMode.stderr, /--mode/);

  const badNow = runCli(['--now=2026-99-99']);
  assert.equal(badNow.status, 2);
  assert.match(badNow.stderr, /--now/);

  const unknownArg = runCli(['--wat']);
  assert.equal(unknownArg.status, 2);
  assert.match(unknownArg.stderr, /unknown argument/);

  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'samjho-empty-'));
  try {
    const missing = runCli(['--mode=release', `--root=${emptyDir}`, `--now=${FIXED_NOW}`]);
    assert.equal(missing.status, 1);
    assert.match(missing.stdout, /\[files\]/);
    assert.match(missing.stdout, /missing file: checklist\.json/);
    assert.match(missing.stdout, /missing file: audio\/manifest\.json/);
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }

  const malformedDir = makeFixture(({ dir }) => {
    fs.writeFileSync(path.join(dir, 'checklist.json'), '{ this is not json');
  });
  try {
    const malformed = runCli(['--mode=release', `--root=${malformedDir}`, `--now=${FIXED_NOW}`]);
    assert.equal(malformed.status, 1);
    assert.match(malformed.stdout, /\[files\]/);
    assert.match(malformed.stdout, /malformed JSON in checklist\.json/);
  } finally {
    fs.rmSync(malformedDir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Item status + verification metadata
// ---------------------------------------------------------------------------

test('unverified item fails release, passes draft when metadata is nulled', () => {
  const mutate = ({ read, write }) => {
    const checklist = read('checklist');
    Object.assign(checklist.steps[0], {
      status: 'unverified',
      verifiedBy: null,
      verifiedOn: null,
      recheckBy: null,
      hiReviewedBy: null,
      hiReviewedOn: null,
      title: { 'en-IN': checklist.steps[0].title['en-IN'], 'hi-IN': null },
      text: { 'en-IN': checklist.steps[0].text['en-IN'], 'hi-IN': null },
    });
    write('checklist', checklist);
  };
  const draft = validateFixture(mutate, { mode: 'draft' });
  expectPass(draft, 'draft allows unverified item');
  const release = validateFixture(mutate);
  expectFailure(release, 'status', 'status is "unverified"');
});

test('verified item metadata is required: verifiedBy, sourceIds, dates, hi review, Hindi text', () => {
  const cases = [
    ['verifiedBy missing', ({ read, write }) => {
      const data = read('checklist');
      delete data.steps[0].verifiedBy;
      write('checklist', data);
    }, 'metadata', 'verifiedBy is required'],
    ['verifiedBy placeholder', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].verifiedBy = '[Real Name]';
      write('checklist', data);
    }, 'metadata', 'placeholder token'],
    ['sourceIds empty', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].sourceIds = [];
      write('checklist', data);
    }, 'sources', 'at least one sourceId'],
    ['unresolved source id', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].sourceIds = ['src-does-not-exist'];
      write('checklist', data);
    }, 'sources', 'unresolved source id "src-does-not-exist"'],
    ['invalid verifiedOn date', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].verifiedOn = '2026-02-30';
      write('checklist', data);
    }, 'metadata', 'not a valid ISO date'],
    ['future verifiedOn', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].verifiedOn = '2027-01-05';
      write('checklist', data);
    }, 'metadata', 'is in the future'],
    ['recheckBy before verifiedOn', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].recheckBy = '2026-12-27';
      write('checklist', data);
    }, 'metadata', 'must be after verifiedOn'],
    ['expired recheckBy', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].recheckBy = '2026-12-29';
      write('cheque', data);
    }, 'freshness', 'in the past'],
    ['hiReviewedBy missing', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].hiReviewedBy = null;
      write('cheque', data);
    }, 'hindi', 'hiReviewedBy is required'],
    ['hiReviewedBy placeholder', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].hiReviewedBy = '[Real Name]';
      write('cheque', data);
    }, 'hindi', 'placeholder token'],
    ['hiReviewedOn missing', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].hiReviewedOn = null;
      write('cheque', data);
    }, 'hindi', 'hiReviewedOn is required'],
    ['hiReviewedOn future', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].hiReviewedOn = '2027-01-05';
      write('cheque', data);
    }, 'hindi', 'is in the future'],
    ['Hindi text missing', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].text['hi-IN'] = null;
      write('cheque', data);
    }, 'hindi', 'requires hi-IN text'],
    ['Hindi text empty', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].text['hi-IN'] = '   ';
      write('cheque', data);
    }, 'hindi', 'must not be empty'],
    ['Hindi text not Devanagari', ({ read, write }) => {
      const data = read('cheque');
      data.fields[0].name['hi-IN'] = 'Latin only';
      write('cheque', data);
    }, 'hindi', 'must be Devanagari'],
    ['status enum invalid', ({ read, write }) => {
      const data = read('checklist');
      data.steps[0].status = 'maybe';
      write('checklist', data);
    }, 'status', 'must be "unverified" or "verified"'],
  ];
  for (const [label, mutator, category, pattern] of cases) {
    const result = validateFixture(mutator);
    assert.equal(result.ok, false, label);
    expectFailure(result, category, pattern);
  }
});

// ---------------------------------------------------------------------------
// Source registry + official URL allowlist
// ---------------------------------------------------------------------------

test('source registry rejects non-HTTPS, example, localhost, shorteners, third parties and non-official entries', () => {
  const cases = [
    ['http://www.rbi.org.in/x', 'must be HTTPS'],
    ['https://example.gov.in/x', 'example domains are rejected'],
    ['https://localhost/x', 'localhost'],
    ['https://127.0.0.1/x', 'IP-address'],
    ['https://bit.ly/abcd', 'URL shorteners'],
    ['https://randomblog.com/fees', 'not on the official allowlist'],
    ['https://user:pass@www.rbi.org.in/x', 'must not contain credentials'],
  ];
  for (const [url, pattern] of cases) {
    const result = validateFixture(({ read, write }) => {
      const data = read('sources');
      data.sources[0].url = url;
      write('sources', data);
    });
    expectFailure(result, 'sources', pattern);
  }
  const nonOfficial = validateFixture(({ read, write }) => {
    const data = read('sources');
    data.sources[0].official = false;
    write('sources', data);
  });
  expectFailure(nonOfficial, 'sources', 'official must be true');

  const duplicate = validateFixture(({ read, write }) => {
    const data = read('sources');
    data.sources[1].id = data.sources[0].id;
    write('sources', data);
  });
  expectFailure(duplicate, 'sources', 'duplicate source id');
});

test('source checkedOn/checkedBy required in release, allowed null in draft', () => {
  const mutate = ({ read, write }) => {
    const data = read('sources');
    data.sources[0].checkedOn = null;
    data.sources[0].checkedBy = null;
    write('sources', data);
  };
  const release = validateFixture(mutate);
  expectFailure(release, 'sources', 'checkedOn is required in release mode');
  expectFailure(release, 'sources', 'checkedBy is required in release mode');
  expectPass(validateFixture(mutate, { mode: 'draft' }), 'draft allows unchecked source metadata');
});

test('allowlist helpers accept official Indian domains and reject everything else', () => {
  for (const host of ['www.india.gov.in', 'india.gov.in', 'cybercrime.gov.in', 'myscheme.gov.in', 'rbi.org.in', 'www.rbi.org.in']) {
    assert.equal(isOfficialHost(host), true, host);
  }
  for (const host of ['example.gov.in', 'example.com', 'localhost', '127.0.0.1', 'bit.ly', 'randomblog.com', 'gov.in.evil.com', 'sub.example.ac.in', 'example.ac.in']) {
    assert.equal(isOfficialHost(host), false, host);
  }
  assert.equal(classifyContentUrl('https://www.myscheme.gov.in/scheme').ok, true);
  assert.equal(classifyContentUrl('https://www.myscheme.gov.in/').host, 'www.myscheme.gov.in');
  assert.equal(classifyContentUrl('http://www.myscheme.gov.in/').ok, false);
  assert.equal(classifyContentUrl('https://example.gov.in/').ok, false);
  assert.equal(classifyContentUrl('not a url').ok, false);
});

test('complaint links and scheme officialUrl must match a resolved registry source URL', () => {
  const badComplaint = validateFixture(({ read, write }) => {
    const data = read('checklist');
    data.complaintLinks[0].url = 'https://www.india.gov.in/fixture-test-page';
    write('checklist', data);
  });
  expectFailure(badComplaint, 'sources', 'complaint link URL must equal the URL');

  const badScheme = validateFixture(({ read, write }) => {
    const data = read('schemes');
    data.schemes[0].officialUrl = 'https://www.india.gov.in/fixture-test-page';
    write('schemes', data);
  });
  expectFailure(badScheme, 'sources', 'officialUrl must equal the URL');
});

// ---------------------------------------------------------------------------
// Checklist floors/caps + structure
// ---------------------------------------------------------------------------

test('checklist floors and caps: steps, bag items, fees, red flags, complaint links', () => {
  const mutateCount = (collection, delta) => ({ read, write }) => {
    const data = read('checklist');
    const list = data[collection];
    if (delta < 0) {
      list.splice(delta);
    } else {
      for (let i = 0; i < delta; i += 1) {
        const clone = appendToFirstKey(list[0]);
        clone.id = `${clone.id}.extra-${i}`;
        clone.order = list.length + 1;
        clone.sourceIds = ['src-fixture-rbi'];
        list.push(clone);
      }
    }
    write('checklist', data);
  };
  const expectations = [
    ['steps', -1, 'steps count must be 6–8 (found 5)'],
    ['steps', 3, 'steps count must be 6–8 (found 9)'],
    ['bagItems', -1, 'bag items count must be 8–12 (found 7)'],
    ['bagItems', 5, 'bag items count must be 8–12 (found 13)'],
    ['fees', -1, 'fee rows count must be 2–4 (found 1)'],
    ['fees', 3, 'fee rows count must be 2–4 (found 5)'],
    ['redFlags', -1, 'red flags count must be 3–5 (found 2)'],
    ['redFlags', 3, 'red flags count must be 3–5 (found 6)'],
  ];
  for (const [collection, delta, message] of expectations) {
    const result = validateFixture(mutateCount(collection, delta));
    expectFailure(result, 'floors', message);
  }
  const noComplaints = validateFixture(({ read, write }) => {
    const data = read('checklist');
    data.complaintLinks = [];
    write('checklist', data);
  });
  expectFailure(noComplaints, 'floors', 'complaint links count must be 1–2 (found 0)');
  const tooManyComplaints = validateFixture(({ read, write }) => {
    const data = read('checklist');
    for (let i = 0; i < 1; i += 1) {
      const clone = appendToFirstKey(data.complaintLinks[0]);
      clone.id = `complaint.extra-${i}`;
      clone.order = 3 + i;
      data.complaintLinks.push(clone);
    }
    write('checklist', data);
  });
  expectFailure(tooManyComplaints, 'floors', 'complaint links count must be 1–2 (found 3)');
});

test('checklist structure: enums, id uniqueness, phases, step word limit, localized shape', () => {
  const cases = [
    ['bad docTag', ({ read, write }) => {
      const d = read('checklist');
      d.bagItems[0].docTag = 'certified';
      write('checklist', d);
    }, 'structure', 'docTag must be one of'],
    ['bad bag group', ({ read, write }) => {
      const d = read('checklist');
      d.bagItems[0].group = 'random';
      write('checklist', d);
    }, 'structure', 'bag item group must be one of'],
    ['bad bag section', ({ read, write }) => {
      const d = read('checklist');
      d.bagItems[0].section = 'other';
      write('checklist', d);
    }, 'structure', 'bag item section must be "bag-check"'],
    ['bad fee kind', ({ read, write }) => {
      const d = read('checklist');
      d.fees[0].kind = 'maybe';
      write('checklist', d);
    }, 'structure', 'fee kind must be one of'],
    ['bad step section', ({ read, write }) => {
      const d = read('checklist');
      d.steps[0].section = 'later';
      write('checklist', d);
    }, 'structure', 'step section must be one of'],
    ['missing phase', ({ read, write }) => {
      const d = read('checklist');
      d.steps[4].section = 'at';
      d.steps[5].section = 'at';
      write('checklist', d);
    }, 'structure', 'missing "after"'],
    ['duplicate id across checklist', ({ read, write }) => {
      const d = read('checklist');
      d.bagItems[0].id = d.steps[0].id;
      write('checklist', d);
    }, 'structure', 'duplicate id'],
    ['step over 60 words', ({ read, write }) => {
      const d = read('checklist');
      d.steps[0].text['en-IN'] = Array.from({ length: 61 }, (_, i) => `word${i}`).join(' ');
      write('checklist', d);
    }, 'structure', 'max 60'],
    ['unknown locale', ({ read, write }) => {
      const d = read('checklist');
      d.realityCheck.text['fr-FR'] = 'bonjour';
      write('checklist', d);
    }, 'structure', 'unknown locale'],
    ['missing hi-IN key', ({ read, write }) => {
      const d = read('checklist');
      delete d.realityCheck.text['hi-IN'];
      write('checklist', d);
    }, 'structure', 'is missing hi-IN'],
  ];
  for (const [label, mutator, category, pattern] of cases) {
    expectFailure(validateFixture(mutator), category, pattern);
  }
});

// ---------------------------------------------------------------------------
// Cheque fields + OR BEARER + audio manifest
// ---------------------------------------------------------------------------

test('cheque field set must be the approved ids in order; OR BEARER must be covered', () => {
  const wrongId = validateFixture(({ read, write }) => {
    const d = read('cheque');
    d.fields[7].id = 'or-bearer';
    write('cheque', d);
  });
  expectFailure(wrongId, 'floors', 'fields must be exactly');
  expectFailure(wrongId, 'floors', 'unknown cheque field id');

  const sevenFields = validateFixture(({ read, write }) => {
    const d = read('cheque');
    d.fields.pop();
    write('cheque', d);
  });
  expectFailure(sevenFields, 'floors', 'fields must be exactly');

  for (const id of ['payee', 'crossing']) {
    const noBearer = validateFixture(({ read, write }) => {
      const d = read('cheque');
      const field = d.fields.find((f) => f.id === id);
      field.text['en-IN'] = field.text['en-IN'].replace(/OR BEARER/gi, 'the bearer wording');
      write('cheque', d);
    });
    expectFailure(noBearer, 'floors', `the ${id} tip must cover striking out "OR BEARER"`);
  }
});

test('audio manifest: counts, duplicates, field/lang coverage, src, metadata, total size, reviewer match', () => {
  const cases = [
    ['missing entry', ({ read, write }) => {
      const d = read('audio');
      d.pop();
      write('audio', d);
    }, 'expected 16 audio entries (8 fields × 2 languages); found 15'],
    ['duplicate pair', ({ read, write }) => {
      const d = read('audio');
      d[1] = appendToFirstKey(d[0]);
      write('audio', d);
    }, 'duplicate audio entry for date:en'],
    ['unknown fieldId', ({ read, write }) => {
      const d = read('audio');
      d[0].fieldId = 'or-bearer';
      write('audio', d);
    }, 'is not an active cheque field'],
    ['bad lang', ({ read, write }) => {
      const d = read('audio');
      d[0].lang = 'hinglish';
      write('audio', d);
    }, 'lang must be one of'],
    ['http src', ({ read, write }) => {
      const d = read('audio');
      d[0].src = 'https://www.rbi.org.in/date-en.mp3';
      write('audio', d);
    }, 'src must match /audio/'],
    ['path traversal src', ({ read, write }) => {
      const d = read('audio');
      d[0].src = '/audio/../date-en.mp3';
      write('audio', d);
    }, 'src must match /audio/'],
    ['duplicate src', ({ read, write }) => {
      const d = read('audio');
      d[1].src = d[0].src;
      write('audio', d);
    }, 'duplicate audio src'],
    ['missing qaBy', ({ read, write }) => {
      const d = read('audio');
      d[0].qaBy = null;
      write('audio', d);
    }, 'qaBy'],
    ['missing qaOn', ({ read, write }) => {
      const d = read('audio');
      d[0].qaOn = null;
      write('audio', d);
    }, 'qaOn'],
    ['future qaOn', ({ read, write }) => {
      const d = read('audio');
      d[0].qaOn = '2027-01-05';
      write('audio', d);
    }, 'is in the future'],
    ['missing licence', ({ read, write }) => {
      const d = read('audio');
      d[0].licence = null;
      write('audio', d);
    }, 'licence'],
    ['missing scriptHash', ({ read, write }) => {
      const d = read('audio');
      d[0].scriptHash = null;
      write('audio', d);
    }, 'scriptHash'],
    ['malformed scriptHash', ({ read, write }) => {
      const d = read('audio');
      d[0].scriptHash = 'not-a-sha256-digest';
      write('audio', d);
    }, '64-character lowercase SHA-256 hex digest'],
    ['uppercase scriptHash', ({ read, write }) => {
      const d = read('audio');
      d[0].scriptHash = d[0].scriptHash.toUpperCase();
      write('audio', d);
    }, '64-character lowercase SHA-256 hex digest'],
    ['short scriptHash', ({ read, write }) => {
      const d = read('audio');
      d[0].scriptHash = d[0].scriptHash.slice(0, 63);
      write('audio', d);
    }, '64-character lowercase SHA-256 hex digest'],
    ['unsupported extension', ({ read, write }) => {
      const d = read('audio');
      d[0].src = '/audio/date-en.wav';
      write('audio', d);
    }, 'src must match /audio/<name>.mp3 or .opus'],
    ['invalid duration', ({ read, write }) => {
      const d = read('audio');
      d[0].durationSec = 0;
      write('audio', d);
    }, 'durationSec'],
    ['negative duration', ({ read, write }) => {
      const d = read('audio');
      d[0].durationSec = -5;
      write('audio', d);
    }, 'durationSec'],
    ['over-long duration', ({ read, write }) => {
      const d = read('audio');
      d[0].durationSec = 601;
      write('audio', d);
    }, 'durationSec'],
    ['invalid size', ({ read, write }) => {
      const d = read('audio');
      d[0].sizeBytes = 12.5;
      write('audio', d);
    }, 'sizeBytes'],
    ['zero size', ({ read, write }) => {
      const d = read('audio');
      d[0].sizeBytes = 0;
      write('audio', d);
    }, 'sizeBytes'],
    ['whitespace licence', ({ read, write }) => {
      const d = read('audio');
      d[0].licence = '   ';
      write('audio', d);
    }, 'licence'],
    ['total over 3 MB', ({ read, write }) => {
      const d = read('audio');
      d.forEach((entry) => { entry.sizeBytes = 200000; });
      write('audio', d);
    }, 'exceeds 3 MB'],
    ['hi qaBy differs from hiReviewedBy', ({ read, write }) => {
      const d = read('audio');
      d.find((entry) => entry.lang === 'hi').qaBy = 'Some Other Reviewer';
      write('audio', d);
    }, "Hinglish audio qaBy must be the field's hiReviewedBy"],
    ['extra entry (wrong count)', ({ read, write }) => {
      const d = read('audio');
      d.push(appendToFirstKey(d[0]));
      write('audio', d);
    }, 'expected 16 audio entries'],
    ['not an array', ({ write }) => {
      write('audio', { entries: [] });
    }, 'top-level array'],
  ];
  for (const [label, mutator, pattern] of cases) {
    const result = validateFixture(mutator);
    assert.equal(result.ok, false, label);
    expectFailure(result, label === 'not an array' ? 'structure' : 'audio', pattern);
  }
});

test('audio static assets: missing, empty/truncated, magic mismatch, size mismatch and actual total', () => {
  const cases = [
    ['missing file', ({ publicRoot }) => {
      fs.rmSync(path.join(publicRoot, 'audio', 'fixture-date-en.mp3'));
    }, /missing audio file for date \(en\).*fixture-date-en\.mp3/],
    ['directory instead of file', ({ publicRoot }) => {
      const file = path.join(publicRoot, 'audio', 'fixture-date-en.mp3');
      fs.rmSync(file);
      fs.mkdirSync(file);
    }, /not a regular file.*fixture-date-en\.mp3/],
    ['empty file', ({ publicRoot }) => {
      fs.writeFileSync(path.join(publicRoot, 'audio', 'fixture-date-en.mp3'), Buffer.alloc(0));
    }, /empty \(0 bytes\).*fixture-date-en\.mp3/],
    ['truncated file', ({ read, write, publicRoot }) => {
      fs.writeFileSync(
        path.join(publicRoot, 'audio', 'fixture-date-en.mp3'),
        Buffer.from('ID3', 'ascii'),
      );
      const d = read('audio');
      d[0].sizeBytes = 3;
      write('audio', d);
    }, /truncated or invalid MP3 header/],
    ['renamed junk with .mp3 extension', ({ read, write, publicRoot }) => {
      const junk = Buffer.from('this is not an mp3 file', 'ascii');
      fs.writeFileSync(path.join(publicRoot, 'audio', 'fixture-date-en.mp3'), junk);
      const d = read('audio');
      d[0].sizeBytes = junk.length;
      write('audio', d);
    }, /not a valid MP3 header \(expected ID3 tag or MPEG frame sync 0xFF Ex\/Fx/],
    ['OggS without OpusHead', ({ read, write, publicRoot }) => {
      const bytes = Buffer.alloc(64, 0);
      bytes.write('OggS', 0, 'ascii');
      fs.writeFileSync(path.join(publicRoot, 'audio', 'fixture-date-en.opus'), bytes);
      const d = read('audio');
      d[0].src = '/audio/fixture-date-en.opus';
      d[0].sizeBytes = bytes.length;
      write('audio', d);
    }, /not a valid Opus file \(expected OggS container with OpusHead/],
    ['sizeBytes mismatch', ({ read, write }) => {
      const d = read('audio');
      d[0].sizeBytes += 1;
      write('audio', d);
    }, /audio size mismatch for date \(en\).*manifest sizeBytes 257, actual file 256 bytes/],
  ];
  for (const [label, mutator, pattern] of cases) {
    const result = validateFixture(mutator);
    assert.equal(result.ok, false, label);
    expectFailure(result, 'audio', pattern);
  }

  const opus = validateFixture(({ read, write, publicRoot }) => {
    const bytes = Buffer.alloc(64, 0);
    bytes.write('OggS', 0, 'ascii');
    bytes.write('OpusHead', 28, 'ascii');
    fs.writeFileSync(path.join(publicRoot, 'audio', 'fixture-date-en.opus'), bytes);
    const d = read('audio');
    d[0].src = '/audio/fixture-date-en.opus';
    d[0].sizeBytes = bytes.length;
    write('audio', d);
  });
  expectPass(opus, 'valid .opus clip');

  const uppercase = validateFixture(({ read, write, publicRoot }) => {
    const source = path.join(publicRoot, 'audio', 'fixture-date-en.mp3');
    const target = path.join(publicRoot, 'audio', 'Fixture-Date-EN.MP3');
    fs.copyFileSync(source, target);
    const d = read('audio');
    d[0].src = '/audio/Fixture-Date-EN.MP3';
    write('audio', d);
  });
  expectPass(uppercase, 'uppercase .MP3 extension accepted case-insensitively');

  const bigTotal = validateFixture(({ read, write, publicRoot }) => {
    const size = 188_000;
    const big = Buffer.alloc(size, 0);
    big.write('ID3', 0, 'ascii');
    big[3] = 0x04;
    big[10] = 0xff;
    big[11] = 0xfb;
    big[12] = 0x90;
    big[13] = 0x64;
    const d = read('audio');
    for (const entry of d) {
      const filename = entry.src.slice('/audio/'.length);
      fs.writeFileSync(path.join(publicRoot, 'audio', filename), big);
      entry.sizeBytes = size;
    }
    write('audio', d);
  });
  expectFailure(
    bigTotal,
    'audio',
    /total actual audio size 3008000 bytes exceeds 3 MB \(3000000 bytes\)/,
  );

  const draftWithoutAssets = validateFixture(
    ({ publicRoot }) => {
      fs.rmSync(path.join(publicRoot, 'audio'), { recursive: true, force: true });
    },
    { mode: 'draft' },
  );
  expectPass(draftWithoutAssets, 'draft mode skips physical asset checks');
});

test('default public root resolves next to the content root; current drafts stay structural-only', () => {
  const fixtureDefault = validateContent({ root: fixtureRoot, mode: 'release', now: FIXED_NOW });
  expectPass(fixtureDefault, 'fixture default sibling public root');
  assert.equal(fixtureDefault.publicRoot, path.resolve(fixturePublicRoot));

  const contentRoot = path.join(root, 'content');
  const draft = validateContent({ root: contentRoot, mode: 'draft', now: FIXED_NOW });
  expectPass(draft, 'current draft content');
  assert.equal(draft.publicRoot, path.resolve(root, 'public'));

  const release = validateContent({ root: contentRoot, mode: 'release', now: FIXED_NOW });
  assert.equal(release.ok, false);
  expectFailure(release, 'audio', /missing audio file|missing or invalid audio metadata/);

  const audioOnly = validateAudioContent({ root: contentRoot, mode: 'release', now: FIXED_NOW });
  assert.equal(audioOnly.ok, false);
  assert.equal(
    audioOnly.issues.every(
      (issue) =>
        issue.category === 'audio' ||
        issue.category === 'waivers' ||
        issue.path === 'audio' ||
        issue.path.startsWith('audio[') ||
        issue.path.startsWith('audio.') ||
        issue.path.startsWith('audio/'),
    ),
    true,
  );
});

// ---------------------------------------------------------------------------
// Waivers: P1 and D5 are explicit, never silent
// ---------------------------------------------------------------------------

test('P1 waiver: 6 fields + 12 audio entries pass only with a recorded waiver', () => {
  expectPass(validateFixture(applyP1), 'P1 with recorded waiver');

  const sixFieldsNoWaiver = validateFixture(({ read, write }) => {
    const cheque = read('cheque');
    cheque.fields = cheque.fields.filter((f) => P1_CHEQUE_FIELDS.includes(f.id));
    write('cheque', cheque);
    const audio = read('audio');
    write('audio', audio.filter((e) => P1_CHEQUE_FIELDS.includes(e.fieldId)));
  });
  expectFailure(sixFieldsNoWaiver, 'floors', 'fields must be exactly');
  expectFailure(sixFieldsNoWaiver, 'audio', 'expected 16 audio entries (8 fields × 2 languages); found 12');

  const waiverButFullSet = validateFixture(({ read, write }) => {
    const waivers = read('waivers');
    addWaiver(waivers, { id: 'p1-cheque-six-fields' });
    write('waivers', waivers);
  });
  expectFailure(waiverButFullSet, 'floors', 'fields must be exactly [date, payee, amount-figures, amount-words, crossing, signature] in order (P1 waiver: 6 fields); found');
  expectFailure(waiverButFullSet, 'audio', 'expected 12 audio entries (P1 waiver: 6 fields × 2 languages); found 16');
});

test('D5 text-only waiver: empty manifest passes only with a recorded waiver', () => {
  const d5 = ({ read, write }) => {
    write('audio', []);
    const waivers = read('waivers');
    addWaiver(waivers, { id: 'd5-text-only-audio', note: 'Fixture D5 waiver for tests' });
    write('waivers', waivers);
  };
  expectPass(validateFixture(d5), 'D5 with recorded waiver');

  const emptyNoWaiver = validateFixture(({ write }) => write('audio', []));
  expectFailure(emptyNoWaiver, 'audio', 'expected 16 audio entries (8 fields × 2 languages); found 0');
  expectFailure(emptyNoWaiver, 'audio', 'missing audio entry for date (en)');

  const d5WithEntries = validateFixture(({ read, write }) => {
    const waivers = read('waivers');
    addWaiver(waivers, { id: 'd5-text-only-audio' });
    write('waivers', waivers);
  });
  expectFailure(d5WithEntries, 'audio', 'expected 0 audio entries (D5 text-only waiver requires an empty manifest); found 16');
});

test('waivers must be explicit and well-formed', () => {
  const cases = [
    ['unknown waiver id', ({ read, write }) => {
      const w = read('waivers');
      addWaiver(w, { id: 'skip-all-checks' });
      write('waivers', w);
    }, 'unknown waiver id'],
    ['placeholder recordedBy', ({ read, write }) => {
      const w = read('waivers');
      w.waivers.push({ id: 'p1-cheque-six-fields', recordedBy: '[Real Name]', recordedOn: '2026-12-29' });
      write('waivers', w);
    }, 'placeholder token'],
    ['missing recordedBy', ({ read, write }) => {
      const w = read('waivers');
      w.waivers.push({ id: 'p1-cheque-six-fields', recordedOn: '2026-12-29' });
      write('waivers', w);
    }, 'recordedBy'],
    ['missing recordedOn', ({ read, write }) => {
      const w = read('waivers');
      w.waivers.push({ id: 'p1-cheque-six-fields', recordedBy: 'Fixture Owner (test only)' });
      write('waivers', w);
    }, 'recordedOn'],
    ['future recordedOn', ({ read, write }) => {
      const w = read('waivers');
      addWaiver(w, { id: 'p1-cheque-six-fields', recordedOn: '2027-01-05' });
      write('waivers', w);
    }, 'is in the future'],
    ['duplicate waiver id', ({ read, write }) => {
      const w = read('waivers');
      addWaiver(w, { id: 'd5-text-only-audio' });
      addWaiver(w, { id: 'd5-text-only-audio' });
      write('waivers', w);
    }, 'duplicate waiver id'],
  ];
  for (const [label, mutator, pattern] of cases) {
    const result = validateFixture(mutator);
    assert.equal(result.ok, false, label);
    expectFailure(result, 'waivers', pattern);
  }
});

// ---------------------------------------------------------------------------
// Scheme cards
// ---------------------------------------------------------------------------

test('scheme cards: exactly the 5 approved ids, no swaps', () => {
  const swapped = validateFixture(({ read, write }) => {
    const d = read('schemes');
    d.schemes[4].id = 'pm-vidyalaxmi';
    write('schemes', d);
  });
  expectFailure(swapped, 'floors', 'schemes must be exactly the 5 approved ids');
  expectFailure(swapped, 'floors', 'scheme id "pm-vidyalaxmi" is not an approved V1 pick');

  const missing = validateFixture(({ read, write }) => {
    const d = read('schemes');
    d.schemes = d.schemes.filter((s) => s.id !== 'pm-usp-csss');
    write('schemes', d);
  });
  expectFailure(missing, 'floors', 'schemes must be exactly the 5 approved ids');
});

test('scheme fit rules and scheme schemas are validated', () => {
  const cases = [
    ['bad gender', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.gender = 'kids';
      write('schemes', d);
    }, 'structure', 'fit.gender must be one of'],
    ['bad status', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.status = ['student', 'retired'];
      write('schemes', d);
    }, 'structure', 'is not allowed'],
    ['mixed any/status', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.status = ['student', 'any'];
      write('schemes', d);
    }, 'structure', '"any" and "unspecified" must be the only status value'],
    ['duplicate status', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.status = ['student', 'student'];
      write('schemes', d);
    }, 'structure', 'duplicate'],
    ['empty status', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.status = [];
      write('schemes', d);
    }, 'structure', 'non-empty array'],
    ['bad age bounds', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.age = { min: 30, max: 18 };
      write('schemes', d);
    }, 'structure', 'bounds 30–18 are invalid'],
    ['non-integer age', ({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].fit.age = { min: 18.5, max: 25 };
      write('schemes', d);
    }, 'structure', 'must be integers'],
    ['hasOutsideCondition missing', ({ read, write }) => {
      const d = read('schemes');
      delete d.schemes[0].hasOutsideCondition;
      write('schemes', d);
    }, 'structure', 'hasOutsideCondition must be a boolean'],
    ['missing catch text', ({ read, write }) => {
      const d = read('schemes');
      delete d.schemes[0].catch;
      write('schemes', d);
    }, 'structure', 'catch must be an object'],
    ['unverified scheme in release', ({ read, write }) => {
      const d = read('schemes');
      Object.assign(d.schemes[0], {
        status: 'unverified',
        verifiedBy: null,
        verifiedOn: null,
        recheckBy: null,
        hiReviewedBy: null,
        hiReviewedOn: null,
      });
      write('schemes', d);
    }, 'status', 'status is "unverified"'],
  ];
  for (const [label, mutator, category, pattern] of cases) {
    const result = validateFixture(mutator);
    assert.equal(result.ok, false, label);
    expectFailure(result, category, pattern);
  }
});

// ---------------------------------------------------------------------------
// Shipped-string, claims, verdict-wording and privacy checks
// ---------------------------------------------------------------------------

test('banned shipped strings and bracketed placeholders fail release but not draft', () => {
  const tokens = ['UNVERIFIED', 'TODO', 'TBD', 'lorem', 'placeholder', 'coming soon', 'Unverified'];
  for (const token of tokens) {
    const mutate = ({ read, write }) => {
      const d = read('checklist');
      d.realityCheck.text['en-IN'] += ` ${token}`;
      write('checklist', d);
    };
    const release = validateFixture(mutate);
    expectFailure(release, 'strings', `banned shipped string "${token}"`);
    expectPass(validateFixture(mutate, { mode: 'draft' }), `draft does not scan banned tokens (${token})`);
  }
  for (const token of ['[Real Name]', '[your-real-email]']) {
    const result = validateFixture(({ read, write }) => {
      const d = read('checklist');
      d.realityCheck.text['en-IN'] += ` ${token}`;
      write('checklist', d);
    });
    expectFailure(result, 'strings', 'bracketed placeholder token');
  }
});

test('banned trust claims fail; verdict wording is blocked in headings/labels but allowed in catch prose', () => {
  for (const claim of ['official Samjho', 'government app', 'best bank', 'best scheme']) {
    const result = validateFixture(({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].catch['en-IN'] += ` ${claim}`;
      write('schemes', d);
    });
    expectFailure(result, 'claims', `banned trust claim "${claim}"`);
  }

  for (const word of ['eligible', 'ineligible', 'qualifies', 'qualified', 'guaranteed']) {
    const result = validateFixture(({ read, write }) => {
      const d = read('schemes');
      d.schemes[0].name['en-IN'] = `Fixture ${word} scheme`;
      write('schemes', d);
    });
    expectFailure(result, 'claims', `verdict wording "${word}"`);
  }

  const labelResult = validateFixture(({ read, write }) => {
    const d = read('schemes');
    d.schemes[0].label = 'Eligible candidates';
    write('schemes', d);
  });
  expectFailure(labelResult, 'claims', 'verdict wording "Eligible"');

  // Legitimate prose in catch text may use "eligible" (the fixture already does).
  const prose = validateFixture(({ read, write }) => {
    const d = read('schemes');
    d.schemes[0].catch['en-IN'] += ' This does not mean you are eligible.';
    write('schemes', d);
  });
  expectPass(prose, 'catch prose may mention eligible without being a verdict heading');
});

test('privacy: user-data and runtime-API keys are rejected in content', () => {
  for (const key of ['aadhaarNumber', 'accountNumber', 'ifsc', 'otp', 'email', 'income']) {
    const result = validateFixture(({ read, write }) => {
      const d = read('checklist');
      d.realityCheck[key] = 'fixture-value';
      write('checklist', d);
    });
    expectFailure(result, 'privacy', `key "${key}" looks like user data`);
  }
  for (const key of ['endpoint', 'apiUrl', 'webhook']) {
    const result = validateFixture(({ read, write }) => {
      const d = read('schemes');
      d.schemes[0][key] = 'https://www.rbi.org.in/';
      write('schemes', d);
    });
    expectFailure(result, 'privacy', `key "${key}" looks like user data`);
  }
});

// ---------------------------------------------------------------------------
// Fixture isolation from the app/build
// ---------------------------------------------------------------------------

test('verified fixtures are clearly test-only and never referenced by app sources or shipped content', () => {
  assert.ok(fs.existsSync(path.join(fixtureRoot, 'README.md')));
  assert.match(fs.readFileSync(path.join(fixtureRoot, 'README.md'), 'utf8'), /NEVER SHIP/);

  const markers = [
    'tests/fixtures/content-verified',
    'Fixture Verifier (test only)',
    'Fixture Reviewer (test only)',
    'SAMJHO-FIXTURE-AUDIO-TEST-ONLY',
  ];
  const scanDirs = ['src', 'public', 'content'];
  const walk = (dir, files = []) => {
    if (!fs.existsSync(dir)) return files;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, files);
      else if (/\.(ts|tsx|js|jsx|mjs|json|css|html|txt|md|svg|mp3|opus)$/i.test(entry.name)) files.push(full);
    }
    return files;
  };
  const audioMarkers = [/^(?:fixture-.*\.(?:mp3|opus))$/i];
  for (const dir of scanDirs) {
    for (const file of walk(path.join(root, dir))) {
      const content = fs.readFileSync(file, 'latin1');
      for (const marker of markers) {
        assert.equal(
          content.includes(marker),
          false,
          `${path.relative(root, file)} must not reference fixture marker: ${marker}`,
        );
      }
      const relative = path.relative(path.join(root, dir), file).replace(/\\/g, '/');
      for (const pattern of audioMarkers) {
        assert.equal(
          pattern.test(relative),
          false,
          `${path.relative(root, file)} must not contain fixture audio clips`,
        );
      }
    }
  }

  // The synthetic test clips live only under tests/fixtures/public/audio.
  const fixtureAudioDir = path.join(fixturePublicRoot, 'audio');
  const fixtureClips = fs.readdirSync(fixtureAudioDir).filter((name) => /\.mp3$/i.test(name));
  assert.equal(fixtureClips.length, 16);
  for (const clip of fixtureClips) {
    const bytes = fs.readFileSync(path.join(fixtureAudioDir, clip));
    assert.ok(bytes.includes(Buffer.from('SAMJHO-FIXTURE-AUDIO-TEST-ONLY')), clip);
  }

  const distDir = path.join(root, 'dist');
  if (fs.existsSync(distDir)) {
    for (const file of walk(distDir)) {
      const content = fs.readFileSync(file, 'latin1');
      for (const marker of markers) {
        assert.equal(
          content.includes(marker),
          false,
          `built file ${path.relative(root, file)} must not contain fixture marker: ${marker}`,
        );
      }
    }
  }
});
