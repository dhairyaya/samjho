import { getFeatureAvailabilitySnapshot } from './availability';
import type { DateInput } from './freshness';
import { resolveHomeEntries, type HomeFeatureEntry } from './homeEntries';

export function getHomeFeatureEntries(now?: DateInput): HomeFeatureEntry[] {
  return resolveHomeEntries(() => getFeatureAvailabilitySnapshot(now));
}
