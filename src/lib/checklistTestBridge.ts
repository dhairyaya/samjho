import type {
  FeatureSelection,
  HiddenNoticeState,
  SelectedChecklistContent,
} from './featureAvailability';

export const CHECKLIST_TEST_STATE_KEY = '__SAMJHO_TEST_CHECKLIST_STATE__';

declare global {
  interface Window {
    __SAMJHO_TEST_CHECKLIST_STATE__?: unknown;
  }
}

type TestState = Record<string, unknown>;

// Same shape as the selector's neutral notice; the view only renders
// RecheckNotice for hidden states, so the copy fields are informational here.
const TEST_HIDDEN_NOTICE = Object.freeze({
  headingKey: 'recheckHeading',
  copyKey: 'recheckCopy',
  homeLabelKey: 'navHome',
  copy: 'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.',
  homeHref: '/',
}) as HiddenNoticeState;

function isPlainObject(value: unknown): value is TestState {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hiddenSelection(): FeatureSelection<SelectedChecklistContent> {
  return {
    feature: 'checklist',
    available: false,
    reason: 'below-launch-floor',
    notice: TEST_HIDDEN_NOTICE,
    content: null,
  };
}

function normalizeSelection(
  value: unknown,
): FeatureSelection<SelectedChecklistContent> | null {
  if (!isPlainObject(value) || typeof value.available !== 'boolean') return null;
  if (!value.available) return hiddenSelection();
  if (!isPlainObject(value.content)) return hiddenSelection();
  return {
    feature: 'checklist',
    available: true,
    reason: null,
    notice: null,
    content: value.content as unknown as SelectedChecklistContent,
  };
}

// Browser automation may inject a prepared selection or content object before
// app scripts run. Tests compute selections with the same runtime selectors
// used by the app; this bridge only transports the serialized result. It is
// read only under webdriver, so a normal browsing session cannot bypass the
// production hidden state.
export function getTestInjectedChecklistSelection():
  | FeatureSelection<SelectedChecklistContent>
  | null {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return null;
  }
  if (!navigator.webdriver) return null;
  const state = window[CHECKLIST_TEST_STATE_KEY];
  if (!isPlainObject(state)) return null;
  if (state.fail === true) return hiddenSelection();

  if ('selection' in state) {
    const selection = normalizeSelection(state.selection);
    if (selection !== null) return selection;
  }

  if ('content' in state) {
    const content = isPlainObject(state.content) ? { ...state.content } : null;
    if (content && !('sources' in content) && 'sources' in state) {
      content.sources = state.sources;
    }
    return normalizeSelection({ available: true, content });
  }

  if (typeof state.available === 'boolean') {
    return normalizeSelection(state);
  }

  return null;
}
