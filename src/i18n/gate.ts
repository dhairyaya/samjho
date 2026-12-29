import { enDictionary, type Dictionary } from './en';

export type HiBundleCandidate = {
  dictionary?: unknown;
  verified?: unknown;
  hiReviewedBy?: unknown;
};

export type ReviewedHiBundle = {
  dictionary: Dictionary;
  verified: true;
  hiReviewedBy: string;
};

const BRACKET_TOKEN = /[\[\]]/;

export function isCompleteDictionary(value: unknown): value is Dictionary {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return Object.keys(enDictionary).every((key) => {
    const entry = record[key];
    return typeof entry === 'string' && entry.trim().length > 0;
  });
}

// A Hindi bundle is usable only when every string key is filled, the review
// flag is set, and the named reviewer is present without a bracketed token.
export function isReviewedHiBundle(value: unknown): value is ReviewedHiBundle {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as HiBundleCandidate;
  if (candidate.verified !== true) return false;
  if (typeof candidate.hiReviewedBy !== 'string') return false;
  const reviewer = candidate.hiReviewedBy.trim();
  if (reviewer.length === 0 || BRACKET_TOKEN.test(reviewer)) return false;
  return isCompleteDictionary(candidate.dictionary);
}
