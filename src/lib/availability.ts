import { getCompiledContent } from './compiledContent';
import { getFeatureAvailability, type FeatureId } from './featureAvailability';
import type { DateInput } from './freshness';

export type { FeatureId } from './featureAvailability';

// Fail-closed defaults used only if the compiled content snapshot cannot be
// evaluated. Real availability comes from verified-only freshness selectors.
const FEATURE_AVAILABILITY: Record<FeatureId, boolean> = {
  checklist: false,
  cheque: false,
  schemes: false,
};

export function isFeatureAvailable(feature: FeatureId, now?: DateInput): boolean {
  try {
    const state = getFeatureAvailability(getCompiledContent(), now)[feature];
    return state.available === true;
  } catch {
    return FEATURE_AVAILABILITY[feature];
  }
}

export function getFeatureSelectionSnapshot(feature: FeatureId, now?: DateInput) {
  return getFeatureAvailability(getCompiledContent(), now)[feature];
}

export function getFeatureAvailabilitySnapshot(now?: DateInput) {
  return getFeatureAvailability(getCompiledContent(), now);
}

export function getCompiledContentSnapshot() {
  return getCompiledContent();
}
