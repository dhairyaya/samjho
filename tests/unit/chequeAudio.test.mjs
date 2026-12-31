import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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
  clipLangForLocale,
  detectAudioSupport,
  findAudioEntry,
  formatAudioTime,
  isAudioOffline,
  isClipCached,
} from '../../src/lib/chequeAudio.ts';
import {
  AUDIO_TEST_CONTROL_KEY,
  AUDIO_TEST_STATE_KEY,
  getAudioTestOverrides,
  registerAudioTestControl,
} from '../../src/lib/audioTestBridge.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..', '..');
const FIXED_NOW = '2026-12-30';

const enDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
);
const hiDictionary = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/hi-IN.json'), 'utf8'),
);
const reviewedBundle = JSON.parse(
  readFileSync(path.join(root, 'tests/fixtures/hindi-reviewed-bundle.json'), 'utf8'),
);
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

async function withGlobals(values, fn) {
  const saved = new Map();
  for (const [name, value] of Object.entries(values)) {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value,
    });
  }
  try {
    return await fn();
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

test('audio duration formatting, locale mapping and manifest lookup are exact', () => {
  assert.equal(formatAudioTime(0), '0:00');
  assert.equal(formatAudioTime(5), '0:05');
  assert.equal(formatAudioTime(12), '0:12');
  assert.equal(formatAudioTime(38), '0:38');
  assert.equal(formatAudioTime(59), '0:59');
  assert.equal(formatAudioTime(60), '1:00');
  assert.equal(formatAudioTime(61), '1:01');
  assert.equal(formatAudioTime(125), '2:05');
  assert.equal(formatAudioTime(12.9), '0:12');
  assert.equal(formatAudioTime(-3), '0:00');
  assert.equal(formatAudioTime(Number.NaN), '0:00');
  assert.equal(formatAudioTime(Number.POSITIVE_INFINITY), '0:00');

  assert.equal(clipLangForLocale('en-IN'), 'en');
  assert.equal(clipLangForLocale('hi-IN'), 'hi');
  assert.equal(clipLangForLocale('fr-FR'), 'en');

  const audio = compiledFixture.audio;
  assert.equal(audio.length, 16);
  assert.equal(findAudioEntry(audio, 'date', 'en').src, '/audio/fixture-date-en.mp3');
  assert.equal(findAudioEntry(audio, 'date', 'hi').src, '/audio/fixture-date-hi.mp3');
  assert.equal(findAudioEntry(audio, 'date', 'en').durationSec, 12);
  assert.equal(findAudioEntry(audio, 'date', 'en').lang, 'en');
  assert.equal(findAudioEntry(audio, 'missing', 'en'), null);
  assert.equal(findAudioEntry(audio, 'date', 'other'), null);
  assert.equal(findAudioEntry([], 'date', 'en'), null);
});

test('browser audio support detection handles overrides, probes and failures', async () => {
  assert.equal(detectAudioSupport(), false);
  assert.equal(detectAudioSupport({ unsupported: true }), false);

  await withGlobals(
    {
      window: {
        Audio: class {
          canPlayType(type) {
            return type === 'audio/mpeg' ? 'maybe' : '';
          }
        },
      },
    },
    () => {
      assert.equal(detectAudioSupport({}), true);
    },
  );

  await withGlobals(
    {
      window: {
        Audio: class {
          canPlayType() {
            return '';
          }
        },
      },
    },
    () => {
      assert.equal(detectAudioSupport({}), false);
    },
  );

  await withGlobals(
    {
      window: {
        Audio: class {
          canPlayType() {
            throw new Error('blocked');
          }
        },
      },
    },
    () => {
      assert.equal(detectAudioSupport({}), false);
    },
  );

  await withGlobals({ window: {} }, () => {
    assert.equal(detectAudioSupport({}), false);
  });
});

test('offline detection uses overrides, navigator state and the html fallback', async () => {
  assert.equal(isAudioOffline({ offline: true }), true);
  assert.equal(isAudioOffline({ offline: false }), false);

  await withGlobals({ navigator: { onLine: false } }, () => {
    assert.equal(isAudioOffline({}), true);
  });

  await withGlobals(
    {
      navigator: { onLine: true },
      document: {
        documentElement: {
          getAttribute(name) {
            return name === 'data-online' ? 'false' : null;
          },
        },
      },
    },
    () => {
      assert.equal(isAudioOffline({}), true);
    },
  );

  await withGlobals(
    {
      navigator: { onLine: true },
      document: {
        documentElement: {
          getAttribute(name) {
            return name === 'data-online' ? 'true' : null;
          },
        },
      },
    },
    () => {
      assert.equal(isAudioOffline({}), false);
    },
  );
});

test('clip cache lookup uses overrides and Cache API, failing closed on errors', async () => {
  assert.equal(await isClipCached('/audio/fixture-date-en.mp3'), false);

  await withGlobals(
    {
      navigator: { webdriver: true },
      window: { [AUDIO_TEST_STATE_KEY]: { cached: true } },
    },
    async () => {
      assert.equal(await isClipCached('/audio/fixture-date-en.mp3'), true);
    },
  );

  await withGlobals(
    {
      navigator: { webdriver: true },
      window: { [AUDIO_TEST_STATE_KEY]: { cached: false } },
      caches: { match: async () => ({}) },
    },
    async () => {
      assert.equal(await isClipCached('/audio/fixture-date-en.mp3'), false);
    },
  );

  await withGlobals(
    {
      navigator: { webdriver: true },
      window: {
        [AUDIO_TEST_STATE_KEY]: {
          cached: ['/audio/fixture-date-en.mp3'],
        },
      },
    },
    async () => {
      assert.equal(await isClipCached('/audio/fixture-date-en.mp3'), true);
      assert.equal(await isClipCached('/audio/fixture-payee-en.mp3'), false);
    },
  );

  await withGlobals(
    {
      caches: {
        match: async (url) => (url === '/audio/cached.mp3' ? {} : undefined),
      },
    },
    async () => {
      assert.equal(await isClipCached('/audio/cached.mp3'), true);
      assert.equal(await isClipCached('/audio/missing.mp3'), false);
    },
  );

  await withGlobals(
    {
      caches: {
        match: async () => {
          throw new Error('cache unavailable');
        },
      },
    },
    async () => {
      assert.equal(await isClipCached('/audio/cached.mp3'), false);
    },
  );
});

test('audio test bridge is webdriver-gated, validates values and unregisters controls', async () => {
  assert.equal(getAudioTestOverrides(), null);

  await withGlobals(
    {
      navigator: { webdriver: true },
      window: {
        [AUDIO_TEST_STATE_KEY]: {
          unsupported: true,
          offline: true,
          cached: true,
          playRejects: true,
          simulate: true,
          loadDelayMs: 500,
          ignored: 'value',
        },
      },
    },
    () => {
      assert.deepEqual(getAudioTestOverrides(), {
        unsupported: true,
        offline: true,
        playRejects: true,
        simulate: true,
        loadDelayMs: 500,
        cached: true,
      });
    },
  );

  await withGlobals(
    {
      navigator: { webdriver: false },
      window: { [AUDIO_TEST_STATE_KEY]: { unsupported: true } },
    },
    () => {
      assert.equal(getAudioTestOverrides(), null);
    },
  );

  await withGlobals(
    {
      navigator: { webdriver: true },
      window: {
        [AUDIO_TEST_STATE_KEY]: {
          loadDelayMs: -1,
          cached: [1, 2],
          unsupported: 'yes',
        },
      },
    },
    () => {
      assert.deepEqual(getAudioTestOverrides(), {});
    },
  );

  await withGlobals(
    { navigator: { webdriver: true }, window: {} },
    () => {
      const control = {
        advance: () => {},
        finish: () => {},
        fail: () => {},
      };
      const unregister = registerAudioTestControl(control);
      assert.equal(globalThis.window[AUDIO_TEST_CONTROL_KEY], control);
      unregister();
      assert.equal(globalThis.window[AUDIO_TEST_CONTROL_KEY], undefined);
      unregister();
    },
  );

  await withGlobals(
    { navigator: { webdriver: false }, window: {} },
    () => {
      const control = {
        advance: () => {},
        finish: () => {},
        fail: () => {},
      };
      const unregister = registerAudioTestControl(control);
      assert.equal(globalThis.window[AUDIO_TEST_CONTROL_KEY], undefined);
      unregister();
    },
  );
});

test('render guard keeps only complete audio entries and drops malformed metadata', () => {
  const base = sanitizeChequeContent(selectFixture().content, FIXED_NOW);
  assert.ok(base);
  assert.equal(base.audio.length, 16);
  const index = base.audio.findIndex(
    (entry) => entry.fieldId === 'date' && entry.lang === 'en',
  );
  assert.ok(index >= 0);

  const mutations = [
    ['external src', (entry) => { entry.src = 'https://example.test/a.mp3'; }],
    ['traversal src', (entry) => { entry.src = '/audio/../secret.mp3'; }],
    ['wrong extension', (entry) => { entry.src = '/audio/clip.wav'; }],
    ['empty src', (entry) => { entry.src = ''; }],
    ['short script hash', (entry) => { entry.scriptHash = 'deadbeef'; }],
    ['empty qaBy', (entry) => { entry.qaBy = ''; }],
    ['bad qaOn', (entry) => { entry.qaOn = '2026-13-40'; }],
    ['empty licence', (entry) => { entry.licence = '   '; }],
    ['zero duration', (entry) => { entry.durationSec = 0; }],
    ['NaN duration', (entry) => { entry.durationSec = Number.NaN; }],
    ['negative size', (entry) => { entry.sizeBytes = -1; }],
    ['fractional size', (entry) => { entry.sizeBytes = 1.5; }],
    ['unknown lang', (entry) => { entry.lang = 'fr'; }],
    ['unknown field', (entry) => { entry.fieldId = 'account-number'; }],
  ];

  for (const [label, mutate] of mutations) {
    const content = structuredClone(base);
    mutate(content.audio[index]);
    const kept = sanitizeChequeContent(content, FIXED_NOW);
    assert.ok(kept, label);
    assert.equal(kept.audio.length, 15, label);
    assert.equal(
      kept.audio.some((entry) => entry.fieldId === 'date' && entry.lang === 'en'),
      false,
      label,
    );
  }

  const malformedAudio = structuredClone(base);
  malformedAudio.audio = { entries: [] };
  const withoutAudio = sanitizeChequeContent(malformedAudio, FIXED_NOW);
  assert.ok(withoutAudio);
  assert.deepEqual(withoutAudio.audio, []);

  const p1 = structuredClone(compiledFixture);
  p1.cheque.fields = p1.cheque.fields.filter((field) =>
    P1_CHEQUE_FIELDS.includes(field.id),
  );
  const p1Ids = new Set(p1.cheque.fields.map((field) => field.id));
  p1.audio = p1.audio.filter((entry) => p1Ids.has(entry.fieldId));
  p1.waivers = [
    {
      id: WAIVER_IDS.p1ChequeSixFields,
      recordedBy: 'Fixture Owner (test only)',
      recordedOn: '2026-12-29',
      note: 'Fixture P1 waiver for tests',
    },
  ];
  const p1Content = sanitizeChequeContent(selectFixture(p1).content, FIXED_NOW);
  assert.ok(p1Content);
  assert.equal(p1Content.audio.length, 12);
  assert.deepEqual(
    [...new Set(p1Content.audio.map((entry) => entry.fieldId))].sort(),
    [...P1_CHEQUE_FIELDS].sort(),
  );
  assert.equal(p1Content.audio.every((entry) => entry.lang === 'en' || entry.lang === 'hi'), true);
});

test('audio copy matches fixed strings, Hindi stays gated and fixture strings complete it', () => {
  const expected = {
    chequeAudioListen: 'Listen · {duration}',
    chequeAudioPause: 'Pause · {elapsed}',
    chequeAudioResume: 'Resume · {elapsed}',
    chequeAudioListenAgain: 'Listen again',
    chequeAudioLoading: 'Loading audio…',
    chequeAudioStatusLoading: 'Loading audio',
    chequeAudioStatusPlaying: 'Playing tip — {language}',
    chequeAudioStatusPaused: 'Paused',
    chequeAudioStatusFinished: 'Finished',
    chequeAudioFailed: "Audio didn't play. Try again.",
    chequeAudioStatusFailed: "Audio didn't play",
    chequeAudioOffline: "Audio isn't saved offline — reconnect and open this page",
    chequeAudioUnsupported:
      "Audio can't play on this browser. The tip is written above.",
    chequeAudioProgress: '{elapsed} / {total}',
    chequeAudioListenName: 'Listen to tip — {language}',
    chequeAudioPauseName: 'Pause tip — {language}',
    chequeAudioResumeName: 'Resume tip — {language}',
    chequeAudioListenAgainName: 'Listen again to tip — {language}',
    chequeAudioLanguageEnglish: 'English',
    chequeAudioLanguageHinglish: 'Hinglish',
  };
  const keys = Object.keys(expected);
  assert.equal(keys.length, 20);

  for (const key of keys) {
    assert.equal(enDictionary[key], expected[key], `EN value: ${key}`);
    assert.equal(hiDictionary[key], '', `production HI must stay empty: ${key}`);
    assert.equal(typeof reviewedBundle.dictionary[key], 'string', `fixture value: ${key}`);
    assert.ok(reviewedBundle.dictionary[key].trim().length > 0, `fixture value: ${key}`);
    assert.doesNotMatch(enDictionary[key], /\b\d+\b/, `${key} must not contain counts`);
    assert.doesNotMatch(
      enDictionary[key],
      /unverified|\btodo\b|\btbd\b|lorem|placeholder|coming soon/i,
      `${key} must not carry banned copy`,
    );
  }
  assert.equal(reviewedBundle.dictionary.chequeAudioListen, 'सुनें · {duration}');
  assert.equal(reviewedBundle.dictionary.chequeAudioPause, 'रोकें · {elapsed}');

  const player = read('src/components/ChequeAudioPlayer.tsx');
  for (const key of keys) {
    assert.match(player, new RegExp(`t\\('${key}'`), `player uses ${key}`);
  }
});

test('audio player source implements the hidden element, states, hooks and reset wiring', () => {
  const player = read('src/components/ChequeAudioPlayer.tsx');
  const view = read('src/components/ChequeView.tsx');
  const bridge = read('src/lib/audioTestBridge.ts');
  const css = read('src/app/globals.css');

  assert.match(player, /<audio/);
  assert.match(player, /preload="none"/);
  assert.match(player, /onLoadedMetadata/);
  assert.match(player, /onPlaying/);
  assert.match(player, /onTimeUpdate/);
  assert.match(player, /onEnded/);
  assert.match(player, /onError/);
  assert.doesNotMatch(player, /\bautoPlay\b/i);
  assert.doesNotMatch(player, /\scontrols(?:\s|=|\/|>)/);
  assert.doesNotMatch(player, /aria-pressed/);
  assert.doesNotMatch(player, /fetch\(|XMLHttpRequest/);
  assert.doesNotMatch(player, /qaBy|qaOn|licence|scriptHash|sizeBytes/);
  assert.doesNotMatch(player, /data-testid="stop/);
  assert.match(player, /LOADING_DELAY_MS = 300/);
  assert.match(player, /aria-busy=/);
  assert.match(player, /role="status"/);
  assert.match(player, /aria-live="polite"/);
  assert.match(player, /aria-atomic="true"/);
  assert.match(player, /aria-hidden="true"/);
  assert.match(player, /support === 'pending'/);
  assert.match(player, /support === 'unsupported'/);
  assert.match(player, /data-testid="listen-btn"/);
  assert.match(player, /data-testid="listen-state"/);
  assert.match(player, /data-testid="audio-progress"/);
  assert.match(player, /id="audio-status"/);
  assert.match(player, /onAudioStop/);
  assert.match(player, /isClipCached/);
  assert.match(player, /isAudioOffline/);
  assert.match(player, /detectAudioSupport/);
  assert.match(player, /\.play\(\)/);
  assert.match(player, /audio\.pause\(\)/);
  assert.match(player, /pagehide/);

  assert.match(view, /<ChequeAudioPlayer/);
  assert.match(view, /content\.audioMode === 'active'/);
  assert.match(view, /content\.listenAvailable/);
  assert.match(view, /!content\.waivers\.d5/);
  assert.match(view, /content\.audio/);
  assert.match(view, /setAttribute\('data-audio'/);
  assert.doesNotMatch(view, /<audio|new Audio\(|fetch\(|\.play\(/);

  assert.match(bridge, /navigator\.webdriver/);
  assert.match(bridge, /__SAMJHO_TEST_AUDIO__/);
  assert.match(bridge, /__SAMJHO_TEST_AUDIO_CONTROL__/);
  assert.doesNotMatch(bridge, /fixture-|Fixture Owner|fixture-date/);

  assert.match(
    css,
    /\.cheque-audio__pill\s*\{[\s\S]*?min-height:\s*var\(--fp-touch-listen\)/,
  );
  assert.match(
    css,
    /\.cheque-audio__pill\s*\{[\s\S]*?border-radius:\s*var\(--fp-radius-listen\)/,
  );
  assert.match(css, /\.cheque-audio__progress\s*\{[\s\S]*?height:\s*2px/);
  assert.match(
    css,
    /@media \(max-width: 359px\)\s*\{[\s\S]*?\.cheque-audio__pill\s*\{[\s\S]*?width:\s*100%/,
  );
  assert.match(css, /\.cheque-audio__pill:focus-visible\s*\{[\s\S]*?outline:\s*3px solid var\(--fp-focus\)/);

  assert.deepEqual(readdirSync(path.join(root, 'public/audio')), ['.gitkeep']);
});
