import { buildHomeEntries, type HomeFeatureEntry, type HomeFeatureId } from './homeEntries';

export const HOME_TEST_STATE_KEY = '__SAMJHO_TEST_HOME_STATE__';

declare global {
  interface Window {
    __SAMJHO_TEST_HOME_STATE__?: unknown;
  }
}

const HOME_FEATURE_IDS: readonly HomeFeatureId[] = ['checklist', 'cheque', 'schemes'];

type HomeTestState = {
  fail?: unknown;
  available?: unknown;
};

// Automated tests may describe which features are available (or force the
// failure path) before app scripts run. The bridge is only read under browser
// automation and carries feature ids only, never content.
export function getTestInjectedHomeEntries(): HomeFeatureEntry[] | null {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return null;
  }
  if (!navigator.webdriver) return null;
  const state = window[HOME_TEST_STATE_KEY];
  if (typeof state !== 'object' || state === null) return null;
  const record = state as HomeTestState;
  if (record.fail === true) return [];
  if (!Array.isArray(record.available)) return null;

  const availability: Record<HomeFeatureId, { available: boolean }> = {
    checklist: { available: false },
    cheque: { available: false },
    schemes: { available: false },
  };
  for (const id of record.available) {
    if (typeof id === 'string' && HOME_FEATURE_IDS.includes(id as HomeFeatureId)) {
      availability[id as HomeFeatureId] = { available: true };
    }
  }
  return buildHomeEntries(availability);
}
