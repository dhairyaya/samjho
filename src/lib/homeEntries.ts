import type { DictionaryKey } from '@/i18n/en';

export type HomeFeatureId = 'checklist' | 'cheque' | 'schemes';

export type HomeFeatureDefinition = {
  id: HomeFeatureId;
  href: '/checklist' | '/cheque' | '/schemes';
  titleKey: DictionaryKey;
  summaryKey: DictionaryKey;
  getKey: DictionaryKey;
};

export type HomeFeatureEntry = HomeFeatureDefinition & {
  numeral: string;
};

// Fixed Home order: checklist -> cheque -> schemes.
export const HOME_FEATURE_DEFINITIONS: readonly HomeFeatureDefinition[] = Object.freeze([
  {
    id: 'checklist',
    href: '/checklist',
    titleKey: 'checklistHeading',
    summaryKey: 'homeChecklistOneLiner',
    getKey: 'homeChecklistWhatYouGet',
  },
  {
    id: 'cheque',
    href: '/cheque',
    titleKey: 'chequeHeading',
    summaryKey: 'homeChequeOneLiner',
    getKey: 'homeChequeWhatYouGet',
  },
  {
    id: 'schemes',
    href: '/schemes',
    titleKey: 'schemesHeading',
    summaryKey: 'homeSchemesOneLiner',
    getKey: 'homeSchemesWhatYouGet',
  },
]);

function isAvailableSelection(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { available?: unknown }).available === true
  );
}

// Build the Home entry list from an availability map. Hidden features are
// omitted entirely and the remaining entries are numbered 01, 02, 03 in order
// with no gaps. Anything malformed fails closed to the empty state.
export function buildHomeEntries(availability: unknown): HomeFeatureEntry[] {
  try {
    if (typeof availability !== 'object' || availability === null) return [];
    const map = availability as Record<string, unknown>;
    const entries: HomeFeatureEntry[] = [];
    for (const definition of HOME_FEATURE_DEFINITIONS) {
      if (!isAvailableSelection(map[definition.id])) continue;
      entries.push({
        ...definition,
        numeral: String(entries.length + 1).padStart(2, '0'),
      });
    }
    return entries;
  } catch {
    return [];
  }
}

// Resolve entries from a snapshot loader. A failure while loading availability
// is treated as the empty state (notice, no entries, no error details).
export function resolveHomeEntries(loadAvailability: () => unknown): HomeFeatureEntry[] {
  try {
    return buildHomeEntries(loadAvailability());
  } catch {
    return [];
  }
}
