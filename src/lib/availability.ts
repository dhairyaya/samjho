export type FeatureId = 'checklist' | 'cheque' | 'schemes';

// Availability source for the app shell. Verified content selectors and
// freshness rules replace these static values in a later task.
const FEATURE_AVAILABILITY: Record<FeatureId, boolean> = {
  checklist: false,
  cheque: false,
  schemes: false,
};

export function isFeatureAvailable(feature: FeatureId): boolean {
  return FEATURE_AVAILABILITY[feature];
}
