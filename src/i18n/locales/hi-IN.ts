import hiIn from './hi-IN.json';
import type { Dictionary } from '../en';
import type { HiBundleCandidate } from '../gate';

// Structure-only Hindi dictionary: no unreviewed Hindi copy ships in V1.
// The gate stays closed until the fluent reviewer signs every string.
export const hiDictionaryStructure: Dictionary = hiIn;

export const productionHiBundle: HiBundleCandidate = {
  dictionary: hiDictionaryStructure,
  verified: false,
  hiReviewedBy: null,
};
