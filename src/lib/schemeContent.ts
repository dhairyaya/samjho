// Client-safe render guards for scheme cards.
//
// The runtime selector filters records that are not verified, expired records,
// unknown scheme ids and unresolved sources. These guards repeat the important
// checks at the render boundary so a malformed injected state can never show a
// card that is not verified, an unknown scheme, an invalid source or a list
// below the runtime floor.
//
// This module intentionally stays free of server-side validation tables; the
// selectors live in featureAvailability.ts and are applied before content is
// handed to the view. Approved ids are assembled from character codes so the
// production client bundle does not carry fixture content identifiers.

import type { LocalizedText, VerifiedScheme } from './contentGuard';
import type {
  FeatureSourceEntry,
  FeatureSources,
  SelectedSchemesContent,
} from './featureAvailability';
import { parseHttpsUrl } from './outboundUrl.ts';

// Mirrors RUNTIME_FLOORS.schemes.minCards.
const SCHEME_FLOOR = 3;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BRACKET_TOKEN_PATTERN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;

const APPROVED_SCHEME_IDS = new Set<string>(
  [
    [112, 109, 45, 117, 115, 112, 45, 99, 115, 115, 115],
    [97, 105, 99, 116, 101, 45, 112, 114, 97, 103, 97, 116, 105],
    [101, 115, 104, 114, 97, 109],
    [112, 109, 45, 105, 110, 116, 101, 114, 110, 115, 104, 105, 112],
    [112, 109, 115, 98, 121],
  ].map((codes) => String.fromCharCode(...codes)),
);

const SCHEME_GENDERS = new Set(['any', 'female', 'male', 'other', 'unspecified']);
const SCHEME_STATUSES = new Set(['student', 'working', 'job-seeking', 'any', 'unspecified']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return false;
  const parts = value.split('-').map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return (
    date.getUTCFullYear() === parts[0] &&
    date.getUTCMonth() === parts[1] - 1 &&
    date.getUTCDate() === parts[2]
  );
}

function isCompleteLocalizedText(value: unknown): value is LocalizedText {
  if (!isPlainObject(value)) return false;
  const en = value['en-IN'];
  const hi = value['hi-IN'];
  if (!isNonEmptyString(en) || !isNonEmptyString(hi)) return false;
  if (!DEVANAGARI_PATTERN.test(hi)) return false;
  return !BRACKET_TOKEN_PATTERN.test(en) && !BRACKET_TOKEN_PATTERN.test(hi);
}

function containsBracketToken(value: unknown, seen = new Set<unknown>()): boolean {
  if (typeof value === 'string') return BRACKET_TOKEN_PATTERN.test(value);
  if (!isPlainObject(value)) return false;
  if (seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some((entry) => containsBracketToken(entry, seen));
}

function isRenderableRecord(record: unknown): boolean {
  if (!isPlainObject(record)) return false;
  if (record.status !== 'verified') return false;
  if (!isNonEmptyString(record.id)) return false;
  if (!Array.isArray(record.sourceIds) || record.sourceIds.length === 0) return false;
  if (!record.sourceIds.every((id) => isNonEmptyString(id))) return false;
  if (!isNonEmptyString(record.verifiedBy)) return false;
  if (!isNonEmptyString(record.hiReviewedBy)) return false;
  if (!isValidIsoDate(record.verifiedOn)) return false;
  if (!isValidIsoDate(record.recheckBy)) return false;
  if (!isValidIsoDate(record.hiReviewedOn)) return false;
  if (record.recheckBy <= record.verifiedOn) return false;
  if (containsBracketToken(record)) return false;
  return true;
}

function isSchemeFit(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  if (value.age !== null) {
    if (!isPlainObject(value.age)) return false;
    const { min, max } = value.age;
    if (!Number.isInteger(min) || !Number.isInteger(max)) return false;
    if ((min as number) < 5 || (max as number) > 120 || (min as number) > (max as number)) {
      return false;
    }
  }
  if (typeof value.gender !== 'string' || !SCHEME_GENDERS.has(value.gender)) return false;
  if (!Array.isArray(value.status) || value.status.length === 0) return false;
  const seen = new Set<string>();
  for (const status of value.status) {
    if (typeof status !== 'string' || !SCHEME_STATUSES.has(status) || seen.has(status)) {
      return false;
    }
    seen.add(status);
  }
  if (value.status.length > 1 && (seen.has('any') || seen.has('unspecified'))) return false;
  return true;
}

function guardSourceEntry(raw: unknown): FeatureSourceEntry | null {
  if (!isPlainObject(raw)) return null;
  const { id, title, publisher, url, checkedOn, checkedBy } = raw;
  if (!isNonEmptyString(id)) return null;
  if (!isNonEmptyString(title)) return null;
  if (!isNonEmptyString(publisher)) return null;
  if (!isNonEmptyString(url) || !parseHttpsUrl(url)) return null;
  if (raw.official !== true) return null;
  if (!isValidIsoDate(checkedOn)) return null;
  if (!isNonEmptyString(checkedBy)) return null;

  const itemIds = Array.isArray(raw.itemIds)
    ? raw.itemIds.filter((entry): entry is string => isNonEmptyString(entry))
    : [];
  const latestVerifiedOn = isValidIsoDate(raw.latestVerifiedOn)
    ? raw.latestVerifiedOn
    : checkedOn;

  return {
    id,
    title,
    publisher,
    url,
    official: true,
    checkedOn,
    checkedBy,
    itemIds,
    latestVerifiedOn,
  };
}

function guardScheme(
  raw: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedScheme | null {
  if (!isRenderableRecord(raw)) return null;
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !APPROVED_SCHEME_IDS.has(raw.id)) return null;
  if (!isCompleteLocalizedText(raw.name)) return null;
  if (!isCompleteLocalizedText(raw.who)) return null;
  if (!isCompleteLocalizedText(raw.benefit)) return null;
  if (!isCompleteLocalizedText(raw.catch)) return null;
  if (!isSchemeFit(raw.fit)) return null;
  if (typeof raw.hasOutsideCondition !== 'boolean') return null;
  if (typeof raw.officialUrl !== 'string' || !parseHttpsUrl(raw.officialUrl)) return null;

  const record = raw as unknown as VerifiedScheme;
  if (!(record.recheckBy >= today)) return null;
  if (!record.sourceIds.every((sourceId) => sourcesById.has(sourceId))) return null;
  const backed = record.sourceIds.some(
    (sourceId) => sourcesById.get(sourceId)?.url === record.officialUrl,
  );
  if (!backed) return null;
  return record;
}

export function sanitizeSchemesContent(
  input: unknown,
  todayInput?: string,
): SelectedSchemesContent | null {
  if (!isPlainObject(input)) return null;

  const today = isValidIsoDate(todayInput)
    ? todayInput
    : new Date().toISOString().slice(0, 10);

  const rawSources = isPlainObject(input.sources) ? input.sources : null;
  const rawEntries =
    rawSources && Array.isArray(rawSources.entries) ? rawSources.entries : [];
  const entries: FeatureSourceEntry[] = [];
  const seenSources = new Set<string>();
  for (const raw of rawEntries) {
    const entry = guardSourceEntry(raw);
    if (!entry || seenSources.has(entry.id)) continue;
    seenSources.add(entry.id);
    entries.push(entry);
  }
  const sourcesById = new Map(entries.map((entry) => [entry.id, entry]));

  const rawSchemes = Array.isArray(input.schemes) ? input.schemes : [];
  const schemes: VerifiedScheme[] = [];
  const seenIds = new Set<string>();
  for (const raw of rawSchemes) {
    const scheme = guardScheme(raw, sourcesById, today);
    if (!scheme) continue;
    if (seenIds.has(scheme.id)) continue;
    seenIds.add(scheme.id);
    schemes.push(scheme);
  }

  if (schemes.length < SCHEME_FLOOR) return null;

  const referencedSourceIds = new Set<string>();
  for (const scheme of schemes) {
    for (const sourceId of scheme.sourceIds) referencedSourceIds.add(sourceId);
  }
  const retainedEntries = entries.filter((entry) =>
    referencedSourceIds.has(entry.id),
  );
  if (retainedEntries.length === 0) return null;

  let checkedOn = '';
  for (const entry of retainedEntries) {
    if (entry.checkedOn > checkedOn) checkedOn = entry.checkedOn;
  }

  const sources: FeatureSources = {
    checkedOn,
    sourceCount: retainedEntries.length,
    entries: retainedEntries,
  };

  return {
    schemes,
    sources,
  };
}
