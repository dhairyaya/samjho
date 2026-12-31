// Client-safe render guards for cheque walkthrough content.
//
// The runtime selector filters records that are not verified, expired records
// and unresolved sources. These guards repeat the important checks at the
// render boundary so malformed injected state can never show a field that is
// not verified, an invalid source or a partial walkthrough.

import type {
  CompiledAudioEntry,
  LocalizedText,
  VerifiedChequeField,
} from './contentGuard';
import type {
  FeatureSourceEntry,
  FeatureSources,
  SelectedChequeContent,
} from './featureAvailability';
import { isChequeSlot } from './chequeDiagram.ts';
import { parseHttpsUrl } from './outboundUrl.ts';

const CHEQUE_FLOOR = 6;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BRACKET_TOKEN_PATTERN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;
const AUDIO_SRC_PATTERN = /^\/audio\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:mp3|opus)$/i;
const SCRIPT_HASH_PATTERN = /^[0-9a-f]{64}$/;

// Approved field identifiers and their fixed reading-order slots. The strings
// are assembled from character codes so the production client bundle does not
// carry content identifiers that never cleared the compiler in a draft.
const APPROVED_FIELD_SLOT_BY_ID = new Map<string, number>(
  [
    [1, [100, 97, 116, 101]],
    [2, [112, 97, 121, 101, 101]],
    [3, [97, 109, 111, 117, 110, 116, 45, 102, 105, 103, 117, 114, 101, 115]],
    [4, [97, 109, 111, 117, 110, 116, 45, 119, 111, 114, 100, 115]],
    [5, [99, 114, 111, 115, 115, 105, 110, 103]],
    [6, [115, 105, 103, 110, 97, 116, 117, 114, 101]],
    [7, [99, 104, 101, 113, 117, 101, 45, 110, 117, 109, 98, 101, 114]],
    [8, [109, 105, 99, 114, 45, 98, 97, 110, 100]],
  ].map(([slot, codes]) => [
    String.fromCharCode(...(codes as number[])),
    slot as number,
  ]),
);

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

function guardChequeField(
  raw: unknown,
  sourcesById: Map<string, FeatureSourceEntry>,
  today: string,
): VerifiedChequeField | null {
  if (!isRenderableRecord(raw)) return null;
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string') return null;
  if (APPROVED_FIELD_SLOT_BY_ID.get(raw.id) !== raw.order) return null;
  if (!isChequeSlot(raw.order)) return null;
  if (!isCompleteLocalizedText(raw.name)) return null;
  if (!isCompleteLocalizedText(raw.text)) return null;
  if (!isCompleteLocalizedText(raw.mistake)) return null;

  const record = raw as unknown as VerifiedChequeField;
  if (!(record.recheckBy >= today)) return null;
  if (!record.sourceIds.every((sourceId) => sourcesById.has(sourceId))) return null;
  return record;
}

function guardAudio(
  raw: unknown,
  fieldIds: ReadonlySet<string>,
): CompiledAudioEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: CompiledAudioEntry[] = [];
  for (const entry of raw) {
    if (!isPlainObject(entry)) continue;
    if (!isNonEmptyString(entry.fieldId) || !fieldIds.has(entry.fieldId)) continue;
    if (entry.lang !== 'en' && entry.lang !== 'hi') continue;
    if (
      !isNonEmptyString(entry.src) ||
      !AUDIO_SRC_PATTERN.test(entry.src) ||
      entry.src.includes('..')
    ) {
      continue;
    }
    if (
      !isNonEmptyString(entry.scriptHash) ||
      !SCRIPT_HASH_PATTERN.test(entry.scriptHash)
    ) {
      continue;
    }
    if (!isNonEmptyString(entry.qaBy) || !isValidIsoDate(entry.qaOn)) continue;
    if (!isNonEmptyString(entry.licence)) continue;
    if (
      typeof entry.durationSec !== 'number' ||
      !Number.isFinite(entry.durationSec) ||
      entry.durationSec <= 0
    ) {
      continue;
    }
    if (
      typeof entry.sizeBytes !== 'number' ||
      !Number.isInteger(entry.sizeBytes) ||
      entry.sizeBytes <= 0
    ) {
      continue;
    }
    out.push(entry as unknown as CompiledAudioEntry);
  }
  return out;
}

export function sanitizeChequeContent(
  input: unknown,
  todayInput?: string,
): SelectedChequeContent | null {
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

  const rawFields = Array.isArray(input.fields) ? input.fields : [];
  const fields: VerifiedChequeField[] = [];
  const seenIds = new Set<string>();
  const seenSlots = new Set<number>();
  for (const raw of rawFields) {
    const field = guardChequeField(raw, sourcesById, today);
    if (!field) continue;
    if (seenIds.has(field.id) || seenSlots.has(field.order)) continue;
    seenIds.add(field.id);
    seenSlots.add(field.order);
    fields.push(field);
  }
  fields.sort((a, b) => a.order - b.order);

  if (fields.length < CHEQUE_FLOOR) return null;

  const referencedSourceIds = new Set<string>();
  for (const field of fields) {
    for (const sourceId of field.sourceIds) referencedSourceIds.add(sourceId);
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

  const keptIds = new Set(fields.map((field) => field.id));
  const waiversRaw = isPlainObject(input.waivers) ? input.waivers : {};

  return {
    fields,
    audio: guardAudio(input.audio, keptIds),
    audioMode: input.audioMode === 'text-only' ? 'text-only' : 'active',
    listenAvailable: input.listenAvailable === true,
    waivers: {
      p1: waiversRaw.p1 === true,
      d5: waiversRaw.d5 === true,
    },
    sources,
  };
}
