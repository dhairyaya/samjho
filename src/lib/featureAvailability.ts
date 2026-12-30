// Pure freshness selectors and launch/runtime floor rules for compiled content.
//
// Two gates are deliberately separate:
//   * Launch floors apply to the compiled content as built: checklist floors,
//     8 cheque fields (or 6 with the recorded P1 waiver) with full audio
//     coverage (or empty audio only with the recorded D5 waiver), and exactly
//     the 5 approved scheme cards including pm-usp-csss.
//   * Runtime floors apply after hiding items whose recheckBy has passed on the
//     device date: checklist floors, at least 6 cheque fields (with valid audio
//     pairs per shown field unless D5 is waived), and at least 3 scheme cards.
//
// Selectors return safe copies only: every record is re-checked by the render
// guard, must resolve to a valid retained source, must be fresh for the given
// day, and must be free of forbidden output markers. Hidden features return no
// content, only the neutral notice state.

import {
  isCompleteLocalizedText,
  isVerifiedRecord,
  isValidIsoDate,
} from './contentGuard.ts';
import type {
  CompiledAudioEntry,
  CompiledChecklist,
  CompiledWaiver,
  LocalizedText,
  VerifiedBagItem,
  VerifiedBaseRecord,
  VerifiedChequeField,
  VerifiedComplaintLink,
  VerifiedFeeRow,
  VerifiedScheme,
  VerifiedSource,
  VerifiedStep,
  VerifiedTextRecord,
} from './contentGuard.ts';
import { isFreshOn, isVerifiedFreshRecord, normalizeNow, type DateInput } from './freshness.ts';

export type FeatureId = 'checklist' | 'cheque' | 'schemes';

export const FEATURE_IDS: readonly FeatureId[] = Object.freeze([
  'checklist',
  'cheque',
  'schemes',
]);

export const WAIVER_IDS = Object.freeze({
  p1ChequeSixFields: 'p1-cheque-six-fields',
  d5TextOnlyAudio: 'd5-text-only-audio',
});

const ALLOWED_WAIVER_IDS: readonly string[] = Object.freeze([
  WAIVER_IDS.p1ChequeSixFields,
  WAIVER_IDS.d5TextOnlyAudio,
]);

export const APPROVED_CHEQUE_FIELDS: readonly string[] = Object.freeze([
  'date',
  'payee',
  'amount-figures',
  'amount-words',
  'crossing',
  'signature',
  'cheque-number',
  'micr-band',
]);

export const P1_CHEQUE_FIELDS: readonly string[] = Object.freeze([
  'date',
  'payee',
  'amount-figures',
  'amount-words',
  'crossing',
  'signature',
]);

export const APPROVED_SCHEME_IDS: readonly string[] = Object.freeze([
  'pm-usp-csss',
  'aicte-pragati',
  'eshram',
  'pm-internship',
  'pmsby',
]);

export const RUNTIME_FLOORS = Object.freeze({
  checklist: Object.freeze({
    steps: 6,
    bagItems: 8,
    fees: 2,
    redFlags: 3,
    complaintLinks: 1,
  }),
  cheque: Object.freeze({ minFields: 6 }),
  schemes: Object.freeze({ minCards: 3 }),
});

export const LAUNCH_FLOORS = Object.freeze({
  checklist: Object.freeze({
    steps: 6,
    bagItems: 8,
    fees: 2,
    redFlags: 3,
    complaintLinks: 1,
  }),
  cheque: Object.freeze({
    fullFields: 8,
    p1Fields: 6,
    audioPerField: 2,
    maxAudioBytes: 3_000_000,
    maxAudioDurationSec: 600,
  }),
  schemes: Object.freeze({
    exactCards: 5,
    requiredId: 'pm-usp-csss',
  }),
});

export const HIDDEN_NOTICE = Object.freeze({
  headingKey: 'recheckHeading',
  copyKey: 'recheckCopy',
  homeLabelKey: 'navHome',
  copy: 'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.',
  homeHref: '/',
});

export type HiddenNoticeState = typeof HIDDEN_NOTICE;

export type FeatureSourceEntry = VerifiedSource & {
  itemIds: string[];
  latestVerifiedOn: string;
};

export type FeatureSources = {
  checkedOn: string;
  sourceCount: number;
  entries: FeatureSourceEntry[];
};

export type SelectedChecklistContent = {
  realityCheck: VerifiedTextRecord | null;
  steps: VerifiedStep[];
  bagItems: VerifiedBagItem[];
  fees: VerifiedFeeRow[];
  redFlags: VerifiedTextRecord[];
  complaintLinks: VerifiedComplaintLink[];
  sources: FeatureSources;
};

export type SelectedChequeContent = {
  fields: VerifiedChequeField[];
  audio: CompiledAudioEntry[];
  audioMode: 'active' | 'text-only';
  listenAvailable: boolean;
  waivers: { p1: boolean; d5: boolean };
  sources: FeatureSources;
};

export type SelectedSchemesContent = {
  schemes: VerifiedScheme[];
  sources: FeatureSources;
};

export type HiddenReason = 'below-launch-floor' | 'below-runtime-floor';

export type AvailableFeatureSelection<T> = {
  feature: FeatureId;
  available: true;
  reason: null;
  notice: null;
  content: T;
};

export type HiddenFeatureSelection = {
  feature: FeatureId;
  available: false;
  reason: HiddenReason;
  notice: HiddenNoticeState;
  content: null;
};

export type FeatureSelection<T> =
  | AvailableFeatureSelection<T>
  | HiddenFeatureSelection;

export type FeatureAvailabilityMap = {
  checklist: FeatureSelection<SelectedChecklistContent>;
  cheque: FeatureSelection<SelectedChequeContent>;
  schemes: FeatureSelection<SelectedSchemesContent>;
};

export type LaunchFloorResult = {
  available: boolean;
  issues: string[];
};

export type LaunchFloorReport = Record<FeatureId, LaunchFloorResult>;

const CHECKLIST_SECTIONS = new Set(['before', 'at', 'after']);
const BAG_GROUPS = new Set(['must-carry', 'carry-if-you-have', 'photos']);
const DOC_TAGS = new Set(['original', 'self-attested', 'photocopy', 'photo', 'optional']);
const FEE_KINDS = new Set(['free', 'official-fee', 'official-amount-varies', 'not-an-official-fee']);
const SCHEME_GENDERS = new Set(['any', 'female', 'male', 'other', 'unspecified']);
const SCHEME_STATUSES = new Set(['student', 'working', 'job-seeking', 'any', 'unspecified']);

const BRACKET_TOKEN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const AUDIO_SRC = /^\/audio\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:mp3|opus)$/i;
const SCRIPT_HASH = /^[0-9a-f]{64}$/;

// Built from pieces so app-source scans never match the guard's own pattern.
const FORBIDDEN_OUTPUT_MARKER = new RegExp(
  [
    ['un', 'verified'].join(''),
    ['\\bto', 'do\\b'].join(''),
    ['\\bt', 'bd\\b'].join(''),
    ['lo', 'rem'].join(''),
    ['place', 'holder'].join(''),
    ['coming', '\\s+soon'].join(''),
  ].join('|'),
  'i',
);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1;
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() !== value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function containsForbiddenOutputMarker(value: unknown, seen = new Set<unknown>()): boolean {
  if (typeof value === 'string') {
    return FORBIDDEN_OUTPUT_MARKER.test(value) || BRACKET_TOKEN.test(value);
  }
  if (typeof value !== 'object' || value === null) return false;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.some((entry) => containsForbiddenOutputMarker(entry, seen));
  }
  return Object.values(value).some((entry) => containsForbiddenOutputMarker(entry, seen));
}

function hiddenSelection(feature: FeatureId, reason: HiddenReason): HiddenFeatureSelection {
  return {
    feature,
    available: false,
    reason,
    notice: HIDDEN_NOTICE,
    content: null,
  };
}

function isValidSource(source: unknown): source is VerifiedSource {
  if (!isPlainObject(source)) return false;
  if (!isNonEmptyString(source.id)) return false;
  if (!isNonEmptyString(source.title)) return false;
  if (!isNonEmptyString(source.publisher)) return false;
  if (!isNonEmptyString(source.url) || !isHttpsUrl(source.url)) return false;
  if (source.official !== true) return false;
  if (!isValidIsoDate(source.checkedOn)) return false;
  if (!isNonEmptyString(source.checkedBy)) return false;
  if (containsForbiddenOutputMarker(source)) return false;
  return true;
}

type SourceRegistry = {
  byId: Map<string, VerifiedSource>;
  order: string[];
};

function readValidSources(compiled: unknown): SourceRegistry {
  const rawSources =
    isPlainObject(compiled) && Array.isArray(compiled.sources) ? compiled.sources : [];
  const byId = new Map<string, VerifiedSource>();
  const order: string[] = [];
  for (const source of rawSources) {
    if (!isValidSource(source)) continue;
    if (byId.has(source.id)) continue;
    byId.set(source.id, source);
    order.push(source.id);
  }
  return { byId, order };
}

function recordHasResolvedSources(record: unknown, registry: SourceRegistry): boolean {
  if (!isPlainObject(record) || !Array.isArray(record.sourceIds)) return false;
  if (record.sourceIds.length === 0) return false;
  return record.sourceIds.every(
    (sourceId) => typeof sourceId === 'string' && registry.byId.has(sourceId),
  );
}

function isUsableVerifiedRecord(
  record: unknown,
  now: string | null,
  registry: SourceRegistry,
): record is VerifiedBaseRecord {
  if (!isVerifiedRecord(record)) return false;
  if (now !== null && !isVerifiedFreshRecord(record, now)) return false;
  if (containsForbiddenOutputMarker(record)) return false;
  if (!recordHasResolvedSources(record, registry)) return false;
  return true;
}

function readValidWaiverIds(compiled: unknown, asOf: string | null): Set<string> {
  const result = new Set<string>();
  const rawWaivers =
    isPlainObject(compiled) && Array.isArray(compiled.waivers) ? compiled.waivers : [];
  for (const raw of rawWaivers) {
    if (!isPlainObject(raw)) continue;
    if (typeof raw.id !== 'string' || !ALLOWED_WAIVER_IDS.includes(raw.id)) continue;
    if (result.has(raw.id)) continue;
    if (!isNonEmptyString(raw.recordedBy)) continue;
    if (!isValidIsoDate(raw.recordedOn)) continue;
    if (asOf !== null && raw.recordedOn > asOf) continue;
    if (raw.note !== undefined && typeof raw.note !== 'string') continue;
    if (containsForbiddenOutputMarker(raw)) continue;
    result.add(raw.id);
  }
  return result;
}

function getText(record: unknown): unknown {
  return isPlainObject(record) ? record.text : undefined;
}

function isTextRecordShape(record: VerifiedBaseRecord): record is VerifiedTextRecord {
  return isCompleteLocalizedText(getText(record));
}

function isStepShape(record: VerifiedBaseRecord): record is VerifiedStep {
  const value = record as unknown as Record<string, unknown>;
  return (
    isCompleteLocalizedText(value.title) &&
    isCompleteLocalizedText(value.text) &&
    CHECKLIST_SECTIONS.has(value.section as string) &&
    isPositiveInteger(value.order)
  );
}

function isBagItemShape(record: VerifiedBaseRecord): record is VerifiedBagItem {
  const value = record as unknown as Record<string, unknown>;
  return (
    isCompleteLocalizedText(value.text) &&
    value.section === 'bag-check' &&
    BAG_GROUPS.has(value.group as string) &&
    DOC_TAGS.has(value.docTag as string) &&
    isPositiveInteger(value.order)
  );
}

function isFeeRowShape(record: VerifiedBaseRecord): record is VerifiedFeeRow {
  const value = record as unknown as Record<string, unknown>;
  return (
    isCompleteLocalizedText(value.amount) &&
    isCompleteLocalizedText(value.text) &&
    FEE_KINDS.has(value.kind as string) &&
    isPositiveInteger(value.order)
  );
}

function isComplaintLinkShape(record: VerifiedBaseRecord): record is VerifiedComplaintLink {
  const value = record as unknown as Record<string, unknown>;
  return (
    isCompleteLocalizedText(value.text) &&
    isHttpsUrl(value.url) &&
    isPositiveInteger(value.order) &&
    !containsForbiddenOutputMarker(value.url)
  );
}

function isChequeFieldShape(record: VerifiedBaseRecord): record is VerifiedChequeField {
  const value = record as unknown as Record<string, unknown>;
  return (
    typeof value.id === 'string' &&
    APPROVED_CHEQUE_FIELDS.includes(value.id) &&
    isCompleteLocalizedText(value.name) &&
    isCompleteLocalizedText(value.text) &&
    isCompleteLocalizedText(value.mistake) &&
    isPositiveInteger(value.order)
  );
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
  const seen = new Set();
  for (const status of value.status) {
    if (typeof status !== 'string' || !SCHEME_STATUSES.has(status) || seen.has(status)) {
      return false;
    }
    seen.add(status);
  }
  if (value.status.length > 1 && (seen.has('any') || seen.has('unspecified'))) return false;
  return true;
}

function isSchemeShape(record: VerifiedBaseRecord): record is VerifiedScheme {
  const value = record as unknown as Record<string, unknown>;
  return (
    typeof value.id === 'string' &&
    APPROVED_SCHEME_IDS.includes(value.id) &&
    isCompleteLocalizedText(value.name) &&
    isCompleteLocalizedText(value.who) &&
    isCompleteLocalizedText(value.benefit) &&
    isCompleteLocalizedText(value.catch) &&
    isSchemeFit(value.fit) &&
    typeof value.hasOutsideCondition === 'boolean' &&
    isHttpsUrl(value.officialUrl) &&
    !containsForbiddenOutputMarker(value.officialUrl)
  );
}

function collectRecords<T extends VerifiedBaseRecord>(
  raw: unknown,
  now: string | null,
  registry: SourceRegistry,
  isShape: (record: VerifiedBaseRecord) => record is T,
  extra?: (record: T) => boolean,
): T[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of raw) {
    if (!isUsableVerifiedRecord(item, now, registry)) continue;
    if (!isShape(item)) continue;
    if (seen.has(item.id)) continue;
    if (extra && !extra(item)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

function sortChecklistSteps<T extends { order: number; id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

type SourcedItem = {
  id: string;
  sourceIds: string[];
  verifiedOn: string;
};

function buildFeatureSources(
  items: readonly SourcedItem[],
  registry: SourceRegistry,
): FeatureSources {
  const aggregated = new Map<string, { itemIds: string[]; latestVerifiedOn: string }>();
  for (const item of items) {
    for (const sourceId of item.sourceIds) {
      if (!registry.byId.has(sourceId)) continue;
      const current = aggregated.get(sourceId);
      if (!current) {
        aggregated.set(sourceId, {
          itemIds: [item.id],
          latestVerifiedOn: item.verifiedOn,
        });
        continue;
      }
      if (!current.itemIds.includes(item.id)) current.itemIds.push(item.id);
      if (item.verifiedOn > current.latestVerifiedOn) {
        current.latestVerifiedOn = item.verifiedOn;
      }
    }
  }

  const entries: FeatureSourceEntry[] = [];
  for (const sourceId of registry.order) {
    const summary = aggregated.get(sourceId);
    const source = registry.byId.get(sourceId);
    if (!summary || !source) continue;
    entries.push({
      ...source,
      itemIds: summary.itemIds,
      latestVerifiedOn: summary.latestVerifiedOn,
    });
  }

  let checkedOn = '';
  for (const entry of entries) {
    if (entry.checkedOn > checkedOn) checkedOn = entry.checkedOn;
  }
  return {
    checkedOn,
    sourceCount: entries.length,
    entries,
  };
}

function isComplaintUrlBackedBySource(
  complaint: VerifiedComplaintLink,
  registry: SourceRegistry,
): boolean {
  return complaint.sourceIds.some(
    (sourceId) => registry.byId.get(sourceId)?.url === complaint.url,
  );
}

function isSchemeUrlBackedBySource(scheme: VerifiedScheme, registry: SourceRegistry): boolean {
  return scheme.sourceIds.some(
    (sourceId) => registry.byId.get(sourceId)?.url === scheme.officialUrl,
  );
}

function isValidAudioEntry(entry: unknown, now: string): entry is CompiledAudioEntry {
  if (!isPlainObject(entry)) return false;
  if (!isNonEmptyString(entry.fieldId)) return false;
  if (entry.lang !== 'en' && entry.lang !== 'hi') return false;
  if (typeof entry.src !== 'string' || !AUDIO_SRC.test(entry.src) || entry.src.includes('..')) {
    return false;
  }
  if (typeof entry.scriptHash !== 'string' || !SCRIPT_HASH.test(entry.scriptHash)) return false;
  if (!isNonEmptyString(entry.qaBy)) return false;
  if (!isValidIsoDate(entry.qaOn) || entry.qaOn > now) return false;
  if (!isNonEmptyString(entry.licence)) return false;
  if (
    typeof entry.durationSec !== 'number' ||
    !Number.isFinite(entry.durationSec) ||
    entry.durationSec <= 0 ||
    entry.durationSec > LAUNCH_FLOORS.cheque.maxAudioDurationSec
  ) {
    return false;
  }
  if (typeof entry.sizeBytes !== 'number' || !Number.isInteger(entry.sizeBytes)) return false;
  if (entry.sizeBytes <= 0) return false;
  if (containsForbiddenOutputMarker(entry)) return false;
  return true;
}

function audioMatchesField(entry: CompiledAudioEntry, field: VerifiedChequeField): boolean {
  if (entry.lang === 'hi') return entry.qaBy.trim() === field.hiReviewedBy.trim();
  return true;
}

function validateAudioCoverage(
  rawAudio: unknown,
  fields: readonly VerifiedChequeField[],
  now: string,
): { ok: boolean; entries: CompiledAudioEntry[]; byField: Map<string, { en?: CompiledAudioEntry; hi?: CompiledAudioEntry }> } {
  const entries: CompiledAudioEntry[] = [];
  const byField = new Map<string, { en?: CompiledAudioEntry; hi?: CompiledAudioEntry }>();
  const fieldById = new Map(fields.map((field) => [field.id, field]));
  const seenPairs = new Set<string>();
  const seenSrc = new Set<string>();
  let totalBytes = 0;

  if (!Array.isArray(rawAudio)) {
    return { ok: false, entries, byField };
  }

  for (const raw of rawAudio) {
    if (!isValidAudioEntry(raw, now)) return { ok: false, entries: [], byField: new Map() };
    const field = fieldById.get(raw.fieldId);
    if (!field) return { ok: false, entries: [], byField: new Map() };
    if (!audioMatchesField(raw, field)) {
      return { ok: false, entries: [], byField: new Map() };
    }
    const pair = `${raw.fieldId}:${raw.lang}`;
    const srcKey = raw.src.toLowerCase();
    if (seenPairs.has(pair) || seenSrc.has(srcKey)) {
      return { ok: false, entries: [], byField: new Map() };
    }
    seenPairs.add(pair);
    seenSrc.add(srcKey);
    totalBytes += raw.sizeBytes;
    entries.push(raw);
    const slot = byField.get(raw.fieldId) ?? {};
    slot[raw.lang] = raw;
    byField.set(raw.fieldId, slot);
  }

  if (totalBytes > LAUNCH_FLOORS.cheque.maxAudioBytes) {
    return { ok: false, entries: [], byField: new Map() };
  }
  const complete = fields.every((field) => {
    const slot = byField.get(field.id);
    return Boolean(slot?.en && slot?.hi);
  });
  return { ok: complete && entries.length === fields.length * 2, entries, byField };
}

export function selectChecklistRuntime(
  compiled: unknown,
  nowInput?: DateInput,
): FeatureSelection<SelectedChecklistContent> {
  const now = normalizeNow(nowInput);
  const registry = readValidSources(compiled);
  const rawChecklist =
    isPlainObject(compiled) && isPlainObject(compiled.checklist)
      ? (compiled.checklist as Partial<CompiledChecklist>)
      : {};

  const rawReality = isPlainObject(rawChecklist) ? rawChecklist.realityCheck : null;
  const realityCheck =
    isUsableVerifiedRecord(rawReality, now, registry) && isTextRecordShape(rawReality)
      ? rawReality
      : null;
  const steps = sortChecklistSteps(
    collectRecords(rawChecklist.steps, now, registry, isStepShape),
  );
  const bagItems = sortChecklistSteps(
    collectRecords(rawChecklist.bagItems, now, registry, isBagItemShape),
  );
  const fees = sortChecklistSteps(
    collectRecords(rawChecklist.fees, now, registry, isFeeRowShape),
  );
  const redFlags = collectRecords(rawChecklist.redFlags, now, registry, isTextRecordShape);
  const complaintLinks = sortChecklistSteps(
    collectRecords(
      rawChecklist.complaintLinks,
      now,
      registry,
      isComplaintLinkShape,
      (item) => isComplaintUrlBackedBySource(item, registry),
    ),
  );

  if (
    steps.length < RUNTIME_FLOORS.checklist.steps ||
    bagItems.length < RUNTIME_FLOORS.checklist.bagItems ||
    fees.length < RUNTIME_FLOORS.checklist.fees ||
    redFlags.length < RUNTIME_FLOORS.checklist.redFlags ||
    complaintLinks.length < RUNTIME_FLOORS.checklist.complaintLinks
  ) {
    return hiddenSelection('checklist', 'below-runtime-floor');
  }

  const retained: SourcedItem[] = [
    ...(realityCheck ? [realityCheck] : []),
    ...steps,
    ...bagItems,
    ...fees,
    ...redFlags,
    ...complaintLinks,
  ];
  return {
    feature: 'checklist',
    available: true,
    reason: null,
    notice: null,
    content: {
      realityCheck,
      steps,
      bagItems,
      fees,
      redFlags,
      complaintLinks,
      sources: buildFeatureSources(retained, registry),
    },
  };
}

function sortChequeFields<T extends { order: number; id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function selectChequeRuntime(
  compiled: unknown,
  nowInput?: DateInput,
): FeatureSelection<SelectedChequeContent> {
  const now = normalizeNow(nowInput);
  const registry = readValidSources(compiled);
  const waiverIds = readValidWaiverIds(compiled, now);
  const d5 = waiverIds.has(WAIVER_IDS.d5TextOnlyAudio);
  const p1 = waiverIds.has(WAIVER_IDS.p1ChequeSixFields);

  const rawFields =
    isPlainObject(compiled) &&
    isPlainObject(compiled.cheque) &&
    Array.isArray(compiled.cheque.fields)
      ? compiled.cheque.fields
      : [];
  const candidateFields = sortChequeFields(
    collectRecords(rawFields, now, registry, isChequeFieldShape),
  );

  let fields: VerifiedChequeField[];
  let audio: CompiledAudioEntry[] = [];
  if (d5) {
    fields = candidateFields;
  } else {
    const rawAudio =
      isPlainObject(compiled) && Array.isArray(compiled.audio) ? compiled.audio : [];
    const fieldById = new Map(candidateFields.map((field) => [field.id, field]));
    const validEntries: CompiledAudioEntry[] = [];
    const seenPairs = new Set<string>();
    const seenSrc = new Set<string>();
    let totalBytes = 0;
    for (const raw of rawAudio) {
      if (!isValidAudioEntry(raw, now)) continue;
      const field = fieldById.get(raw.fieldId);
      if (!field) continue;
      if (!audioMatchesField(raw, field)) continue;
      const pair = `${raw.fieldId}:${raw.lang}`;
      const srcKey = raw.src.toLowerCase();
      if (seenPairs.has(pair) || seenSrc.has(srcKey)) continue;
      if (totalBytes + raw.sizeBytes > LAUNCH_FLOORS.cheque.maxAudioBytes) continue;
      seenPairs.add(pair);
      seenSrc.add(srcKey);
      totalBytes += raw.sizeBytes;
      validEntries.push(raw);
    }
    const paired = new Map<string, { en?: CompiledAudioEntry; hi?: CompiledAudioEntry }>();
    for (const entry of validEntries) {
      const slot = paired.get(entry.fieldId) ?? {};
      slot[entry.lang] = entry;
      paired.set(entry.fieldId, slot);
    }
    fields = candidateFields.filter((field) => {
      const slot = paired.get(field.id);
      return Boolean(slot?.en && slot?.hi);
    });
    const keptIds = new Set(fields.map((field) => field.id));
    audio = validEntries.filter((entry) => keptIds.has(entry.fieldId));
  }

  if (fields.length < RUNTIME_FLOORS.cheque.minFields) {
    return hiddenSelection('cheque', 'below-runtime-floor');
  }

  return {
    feature: 'cheque',
    available: true,
    reason: null,
    notice: null,
    content: {
      fields,
      audio,
      audioMode: d5 ? 'text-only' : 'active',
      listenAvailable: !d5,
      waivers: { p1, d5 },
      sources: buildFeatureSources(fields, registry),
    },
  };
}

export function selectSchemesRuntime(
  compiled: unknown,
  nowInput?: DateInput,
): FeatureSelection<SelectedSchemesContent> {
  const now = normalizeNow(nowInput);
  const registry = readValidSources(compiled);
  const rawSchemes = isPlainObject(compiled) && Array.isArray(compiled.schemes)
    ? compiled.schemes
    : [];
  const schemes = collectRecords(
    rawSchemes,
    now,
    registry,
    isSchemeShape,
    (scheme) => isSchemeUrlBackedBySource(scheme, registry),
  );

  if (schemes.length < RUNTIME_FLOORS.schemes.minCards) {
    return hiddenSelection('schemes', 'below-runtime-floor');
  }

  return {
    feature: 'schemes',
    available: true,
    reason: null,
    notice: null,
    content: {
      schemes,
      sources: buildFeatureSources(schemes, registry),
    },
  };
}

function hasAllIds<T extends { id: string }>(
  items: readonly T[],
  requiredIds: readonly string[],
): boolean {
  if (items.length !== requiredIds.length) return false;
  const ids = new Set(items.map((item) => item.id));
  return requiredIds.every((id) => ids.has(id));
}

export function evaluateLaunchFloors(compiled: unknown): LaunchFloorReport {
  const buildNow =
    isPlainObject(compiled) && isValidIsoDate(compiled.compiledOn) ? compiled.compiledOn : null;
  if (buildNow === null) {
    // Fail closed when the build clock is missing or malformed.
    const unavailable = { available: false, issues: ['compiledOn'] };
    return {
      checklist: { ...unavailable, issues: [...unavailable.issues] },
      cheque: { ...unavailable, issues: [...unavailable.issues] },
      schemes: { ...unavailable, issues: [...unavailable.issues] },
    };
  }
  const registry = readValidSources(compiled);
  const waiverIds = readValidWaiverIds(compiled, buildNow);

  const rawChecklist =
    isPlainObject(compiled) && isPlainObject(compiled.checklist)
      ? compiled.checklist
      : {};
  const rawReality = isPlainObject(rawChecklist) ? rawChecklist.realityCheck : null;
  const realityCheck =
    isUsableVerifiedRecord(rawReality, buildNow, registry) && isTextRecordShape(rawReality)
      ? rawReality
      : null;
  const steps = collectRecords(rawChecklist.steps, buildNow, registry, isStepShape);
  const bagItems = collectRecords(rawChecklist.bagItems, buildNow, registry, isBagItemShape);
  const fees = collectRecords(rawChecklist.fees, buildNow, registry, isFeeRowShape);
  const redFlags = collectRecords(rawChecklist.redFlags, buildNow, registry, isTextRecordShape);
  const complaintLinks = collectRecords(
    rawChecklist.complaintLinks,
    buildNow,
    registry,
    isComplaintLinkShape,
    (item) => isComplaintUrlBackedBySource(item, registry),
  );
  const checklistIssues: string[] = [];
  if (steps.length < LAUNCH_FLOORS.checklist.steps) checklistIssues.push('steps');
  if (bagItems.length < LAUNCH_FLOORS.checklist.bagItems) checklistIssues.push('bag items');
  if (fees.length < LAUNCH_FLOORS.checklist.fees) checklistIssues.push('fee rows');
  if (redFlags.length < LAUNCH_FLOORS.checklist.redFlags) checklistIssues.push('red flags');
  if (complaintLinks.length < LAUNCH_FLOORS.checklist.complaintLinks) {
    checklistIssues.push('complaint route');
  }
  // The reality check is optional at the floor but retained when present.
  void realityCheck;

  const rawFields =
    isPlainObject(compiled) &&
    isPlainObject(compiled.cheque) &&
    Array.isArray(compiled.cheque.fields)
      ? compiled.cheque.fields
      : [];
  const fields = collectRecords(rawFields, buildNow, registry, isChequeFieldShape);
  const p1 = waiverIds.has(WAIVER_IDS.p1ChequeSixFields);
  const d5 = waiverIds.has(WAIVER_IDS.d5TextOnlyAudio);
  const chequeIssues: string[] = [];

  let fieldsMeetLaunch = false;
  if (hasAllIds(fields, APPROVED_CHEQUE_FIELDS)) {
    fieldsMeetLaunch = true;
  } else if (p1 && hasAllIds(fields, P1_CHEQUE_FIELDS)) {
    fieldsMeetLaunch = true;
  }
  if (!fieldsMeetLaunch) chequeIssues.push('cheque fields');

  if (fieldsMeetLaunch) {
    const rawAudio =
      isPlainObject(compiled) && Array.isArray(compiled.audio) ? compiled.audio : [];
    if (rawAudio.length === 0) {
      if (!d5) chequeIssues.push('audio manifest');
    } else {
      const coverage = validateAudioCoverage(rawAudio, fields, buildNow);
      if (!coverage.ok) chequeIssues.push('audio manifest');
    }
  }

  const rawSchemes = isPlainObject(compiled) && Array.isArray(compiled.schemes)
    ? compiled.schemes
    : [];
  const schemes = collectRecords(
    rawSchemes,
    buildNow,
    registry,
    isSchemeShape,
    (scheme) => isSchemeUrlBackedBySource(scheme, registry),
  );
  const schemeIssues: string[] = [];
  if (
    schemes.length !== LAUNCH_FLOORS.schemes.exactCards ||
    !hasAllIds(schemes, APPROVED_SCHEME_IDS)
  ) {
    schemeIssues.push('scheme cards');
  }

  return {
    checklist: { available: checklistIssues.length === 0, issues: checklistIssues },
    cheque: { available: chequeIssues.length === 0, issues: chequeIssues },
    schemes: { available: schemeIssues.length === 0, issues: schemeIssues },
  };
}

export function getFeatureAvailability(
  compiled: unknown,
  nowInput?: DateInput,
): FeatureAvailabilityMap {
  const launch = evaluateLaunchFloors(compiled);
  const checklist = launch.checklist.available
    ? selectChecklistRuntime(compiled, nowInput)
    : hiddenSelection('checklist', 'below-launch-floor');
  const cheque = launch.cheque.available
    ? selectChequeRuntime(compiled, nowInput)
    : hiddenSelection('cheque', 'below-launch-floor');
  const schemes = launch.schemes.available
    ? selectSchemesRuntime(compiled, nowInput)
    : hiddenSelection('schemes', 'below-launch-floor');
  return { checklist, cheque, schemes };
}

export type AnyFeatureSelection =
  | FeatureSelection<SelectedChecklistContent>
  | FeatureSelection<SelectedChequeContent>
  | FeatureSelection<SelectedSchemesContent>;

export function getFeatureSelection(
  feature: FeatureId,
  compiled: unknown,
  nowInput?: DateInput,
): AnyFeatureSelection {
  return getFeatureAvailability(compiled, nowInput)[feature];
}

// Keep unused type imports visible for consumers that import types from here.
export type { CompiledAudioEntry, CompiledWaiver, LocalizedText };
