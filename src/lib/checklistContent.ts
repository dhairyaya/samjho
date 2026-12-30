// Client-safe render guards for checklist content.
//
// The runtime selector filters records that are not verified, expired records
// and unresolved sources. These guards repeat the important checks at the
// render boundary so a malformed injected state can never show a record that
// is not verified, an invalid source or a partial route.
//
// This module intentionally stays free of server-side validation tables; the
// selectors live in featureAvailability.ts and are applied before content is
// handed to the view.

import type {
  LocalizedText,
  VerifiedBagItem,
  VerifiedComplaintLink,
  VerifiedFeeRow,
  VerifiedStep,
  VerifiedTextRecord,
} from './contentGuard';
import type {
  FeatureSourceEntry,
  FeatureSources,
  SelectedChecklistContent,
} from './featureAvailability';
import { parseHttpsUrl } from './outboundUrl.ts';

// Mirrors RUNTIME_FLOORS.checklist; kept local so the client bundle does not
// include the full feature availability tables.
const CHECKLIST_FLOORS = Object.freeze({
  steps: 6,
  bagItems: 8,
  fees: 2,
  redFlags: 3,
  complaintLinks: 1,
});

const STEP_SECTIONS: readonly VerifiedStep['section'][] = ['before', 'at', 'after'];
const BAG_GROUPS: readonly VerifiedBagItem['group'][] = [
  'must-carry',
  'carry-if-you-have',
  'photos',
];
const BAG_DOC_TAGS: readonly VerifiedBagItem['docTag'][] = [
  'original',
  'self-attested',
  'photocopy',
  'photo',
  'optional',
];
const FEE_KINDS: readonly VerifiedFeeRow['kind'][] = [
  'free',
  'official-fee',
  'official-amount-varies',
  'not-an-official-fee',
];

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BRACKET_TOKEN_PATTERN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;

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

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1;
}

function isAllowedValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function containsBracketToken(value: unknown, seen = new Set<unknown>()): boolean {
  if (typeof value === 'string') return BRACKET_TOKEN_PATTERN.test(value);
  if (!isPlainObject(value)) return false;
  if (seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some((entry) => containsBracketToken(entry, seen));
}

export function isCompleteLocalizedText(value: unknown): value is LocalizedText {
  if (!isPlainObject(value)) return false;
  const en = value['en-IN'];
  const hi = value['hi-IN'];
  if (!isNonEmptyString(en) || !isNonEmptyString(hi)) return false;
  if (!DEVANAGARI_PATTERN.test(hi)) return false;
  return !BRACKET_TOKEN_PATTERN.test(en) && !BRACKET_TOKEN_PATTERN.test(hi);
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

export function pickLocalizedText(
  text: unknown,
  locale: 'en-IN' | 'hi-IN',
): string | null {
  if (!isCompleteLocalizedText(text)) return null;
  const value = text[locale];
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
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

function resolvesSources(
  record: { sourceIds: readonly string[] },
  sourcesById: Map<string, FeatureSourceEntry>,
): boolean {
  return record.sourceIds.every((sourceId) => sourcesById.has(sourceId));
}

function isFresh(record: { recheckBy: string }, today: string): boolean {
  return record.recheckBy >= today;
}

function guardTextRecord(
  record: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedTextRecord | null {
  if (!isRenderableRecord(record)) return null;
  const base = record as { sourceIds: string[]; recheckBy: string };
  if (!resolvesSources(base, sourcesById)) return null;
  if (!isFresh(base, today)) return null;
  const value = record as Record<string, unknown>;
  if (!isCompleteLocalizedText(value.text)) return null;
  return record as unknown as VerifiedTextRecord;
}

function guardStep(
  record: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedStep | null {
  if (!isRenderableRecord(record)) return null;
  const base = record as { sourceIds: string[]; recheckBy: string };
  if (!resolvesSources(base, sourcesById)) return null;
  if (!isFresh(base, today)) return null;
  const value = record as Record<string, unknown>;
  if (!isCompleteLocalizedText(value.title)) return null;
  if (!isCompleteLocalizedText(value.text)) return null;
  if (!isAllowedValue(value.section, STEP_SECTIONS)) return null;
  if (!isPositiveInteger(value.order)) return null;
  return record as unknown as VerifiedStep;
}

function guardBagItem(
  record: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedBagItem | null {
  if (!isRenderableRecord(record)) return null;
  const base = record as { sourceIds: string[]; recheckBy: string };
  if (!resolvesSources(base, sourcesById)) return null;
  if (!isFresh(base, today)) return null;
  const value = record as Record<string, unknown>;
  if (!isCompleteLocalizedText(value.text)) return null;
  if (value.section !== 'bag-check') return null;
  if (!isAllowedValue(value.group, BAG_GROUPS)) return null;
  if (!isAllowedValue(value.docTag, BAG_DOC_TAGS)) return null;
  if (!isPositiveInteger(value.order)) return null;
  return record as unknown as VerifiedBagItem;
}

function guardFeeRow(
  record: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedFeeRow | null {
  if (!isRenderableRecord(record)) return null;
  const base = record as { sourceIds: string[]; recheckBy: string };
  if (!resolvesSources(base, sourcesById)) return null;
  if (!isFresh(base, today)) return null;
  const value = record as Record<string, unknown>;
  if (!isCompleteLocalizedText(value.amount)) return null;
  if (!isCompleteLocalizedText(value.text)) return null;
  if (!isAllowedValue(value.kind, FEE_KINDS)) return null;
  if (!isPositiveInteger(value.order)) return null;
  return record as unknown as VerifiedFeeRow;
}

function guardComplaintLink(
  record: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedComplaintLink | null {
  if (!isRenderableRecord(record)) return null;
  const base = record as { sourceIds: string[]; recheckBy: string };
  if (!resolvesSources(base, sourcesById)) return null;
  if (!isFresh(base, today)) return null;
  const value = record as Record<string, unknown>;
  if (!isCompleteLocalizedText(value.text)) return null;
  if (!isNonEmptyString(value.url) || !parseHttpsUrl(value.url)) return null;
  if (!isPositiveInteger(value.order)) return null;
  const url = value.url;
  const backed = base.sourceIds.some(
    (sourceId) => sourcesById.get(sourceId)?.url === url,
  );
  if (!backed) return null;
  return record as unknown as VerifiedComplaintLink;
}

function sortByOrder<T extends { order: number; id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

function collect<T>(
  raw: unknown,
  guard: (item: unknown) => T | null,
): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    const guarded = guard(item);
    if (guarded) out.push(guarded);
  }
  return out;
}

export function sanitizeChecklistContent(
  input: unknown,
  todayInput?: string,
): SelectedChecklistContent | null {
  if (!isPlainObject(input)) return null;

  const today = isValidIsoDate(todayInput)
    ? todayInput
    : new Date().toISOString().slice(0, 10);

  const rawSources = isPlainObject(input.sources) ? input.sources : null;
  const rawEntries = rawSources && Array.isArray(rawSources.entries) ? rawSources.entries : [];
  const entries: FeatureSourceEntry[] = [];
  const seenSources = new Set<string>();
  for (const raw of rawEntries) {
    const entry = guardSourceEntry(raw);
    if (!entry || seenSources.has(entry.id)) continue;
    seenSources.add(entry.id);
    entries.push(entry);
  }
  const sourcesById = new Map(entries.map((entry) => [entry.id, entry]));

  const realityCheck = guardTextRecord(input.realityCheck, sourcesById, today);
  const steps = sortByOrder(
    collect(input.steps, (item) => guardStep(item, sourcesById, today)),
  );
  const bagItems = sortByOrder(
    collect(input.bagItems, (item) => guardBagItem(item, sourcesById, today)),
  );
  const fees = sortByOrder(
    collect(input.fees, (item) => guardFeeRow(item, sourcesById, today)),
  );
  const redFlags = collect(input.redFlags, (item) =>
    guardTextRecord(item, sourcesById, today),
  );
  const complaintLinks = sortByOrder(
    collect(input.complaintLinks, (item) =>
      guardComplaintLink(item, sourcesById, today),
    ),
  );

  if (
    steps.length < CHECKLIST_FLOORS.steps ||
    bagItems.length < CHECKLIST_FLOORS.bagItems ||
    fees.length < CHECKLIST_FLOORS.fees ||
    redFlags.length < CHECKLIST_FLOORS.redFlags ||
    complaintLinks.length < CHECKLIST_FLOORS.complaintLinks
  ) {
    return null;
  }

  const referencedSourceIds = new Set<string>();
  const retained = [
    ...(realityCheck ? [realityCheck] : []),
    ...steps,
    ...bagItems,
    ...fees,
    ...redFlags,
    ...complaintLinks,
  ];
  for (const item of retained) {
    for (const sourceId of item.sourceIds) referencedSourceIds.add(sourceId);
  }
  const retainedEntries = entries.filter((entry) => referencedSourceIds.has(entry.id));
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
    realityCheck,
    steps,
    bagItems,
    fees,
    redFlags,
    complaintLinks,
    sources,
  };
}

export function sourceForRecord(
  record: { sourceIds: readonly string[] },
  sources: FeatureSources,
): FeatureSourceEntry | null {
  const byId = new Map(sources.entries.map((entry) => [entry.id, entry]));
  for (const sourceId of record.sourceIds) {
    const source = byId.get(sourceId);
    if (source) return source;
  }
  return null;
}

export function formatDisplayDate(
  isoDate: unknown,
  locale: 'en-IN' | 'hi-IN',
): string | null {
  if (!isValidIsoDate(isoDate)) return null;
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
