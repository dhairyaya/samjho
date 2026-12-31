export const AUDIO_TEST_STATE_KEY = '__SAMJHO_TEST_AUDIO__';
export const AUDIO_TEST_CONTROL_KEY = '__SAMJHO_TEST_AUDIO_CONTROL__';

export type AudioTestOverrides = {
  unsupported?: boolean;
  offline?: boolean;
  cached?: boolean | string[];
  playRejects?: boolean;
  simulate?: boolean;
  loadDelayMs?: number;
};

export type AudioTestControl = {
  advance: (seconds: number) => void;
  finish: () => void;
  fail: () => void;
};

declare global {
  interface Window {
    __SAMJHO_TEST_AUDIO__?: unknown;
    __SAMJHO_TEST_AUDIO_CONTROL__?: unknown;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWebdriver(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.webdriver);
}

// Browser automation may force audio environment states (unsupported browser,
// offline, cached/uncached clip, rejected play, delayed start, simulated
// playback clock). It is read only under webdriver, so a normal browsing
// session cannot alter playback through the console.
export function getAudioTestOverrides(): AudioTestOverrides | null {
  if (typeof window === 'undefined' || !isWebdriver()) return null;
  const raw = window[AUDIO_TEST_STATE_KEY];
  if (!isPlainObject(raw)) return null;
  const overrides: AudioTestOverrides = {};
  if (typeof raw.unsupported === 'boolean') overrides.unsupported = raw.unsupported;
  if (typeof raw.offline === 'boolean') overrides.offline = raw.offline;
  if (typeof raw.playRejects === 'boolean') overrides.playRejects = raw.playRejects;
  if (typeof raw.simulate === 'boolean') overrides.simulate = raw.simulate;
  if (
    typeof raw.loadDelayMs === 'number' &&
    Number.isFinite(raw.loadDelayMs) &&
    raw.loadDelayMs >= 0
  ) {
    overrides.loadDelayMs = raw.loadDelayMs;
  }
  if (typeof raw.cached === 'boolean') {
    overrides.cached = raw.cached;
  } else if (
    Array.isArray(raw.cached) &&
    raw.cached.every((entry) => typeof entry === 'string')
  ) {
    overrides.cached = [...raw.cached];
  }
  return overrides;
}

export function registerAudioTestControl(
  control: AudioTestControl | null,
): () => void {
  if (typeof window === 'undefined' || !isWebdriver()) return () => {};
  if (control === null) {
    delete window[AUDIO_TEST_CONTROL_KEY];
    return () => {};
  }
  window[AUDIO_TEST_CONTROL_KEY] = control;
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    if (window[AUDIO_TEST_CONTROL_KEY] === control) {
      delete window[AUDIO_TEST_CONTROL_KEY];
    }
  };
}
