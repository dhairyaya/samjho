import { createElement, Fragment } from 'react';
import type { ReactNode } from 'react';

export type LocaleKey = 'en-IN' | 'hi-IN';

export type LocalizedText = {
  'en-IN': string;
  'hi-IN': string;
};

export type VerifiedBaseRecord = {
  id: string;
  status: 'verified';
  sourceIds: string[];
  verifiedBy: string;
  verifiedOn: string;
  recheckBy: string;
  hiReviewedBy: string;
  hiReviewedOn: string;
};

export type VerifiedTextRecord = VerifiedBaseRecord & {
  text: LocalizedText;
};

export type VerifiedStep = VerifiedTextRecord & {
  title: LocalizedText;
  section: 'before' | 'at' | 'after';
  order: number;
};

export type VerifiedBagItem = VerifiedTextRecord & {
  section: 'bag-check';
  group: 'must-carry' | 'carry-if-you-have' | 'photos';
  docTag: 'original' | 'self-attested' | 'photocopy' | 'photo' | 'optional';
  order: number;
};

export type VerifiedFeeRow = VerifiedBaseRecord & {
  amount: LocalizedText;
  text: LocalizedText;
  kind: 'free' | 'official-fee' | 'official-amount-varies' | 'not-an-official-fee';
  order: number;
};

export type VerifiedComplaintLink = VerifiedTextRecord & {
  url: string;
  order: number;
};

export type VerifiedChequeField = VerifiedBaseRecord & {
  name: LocalizedText;
  text: LocalizedText;
  mistake: LocalizedText;
  order: number;
};

export type VerifiedSchemeFit = {
  age: { min: number; max: number } | null;
  gender: 'any' | 'female' | 'male' | 'other' | 'unspecified';
  status: Array<'student' | 'working' | 'job-seeking' | 'any' | 'unspecified'>;
};

export type VerifiedScheme = VerifiedBaseRecord & {
  name: LocalizedText;
  who: LocalizedText;
  benefit: LocalizedText;
  catch: LocalizedText;
  fit: VerifiedSchemeFit;
  hasOutsideCondition: boolean;
  officialUrl: string;
};

export type VerifiedSource = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  official: true;
  checkedOn: string;
  checkedBy: string;
};

export type CompiledAudioEntry = {
  fieldId: string;
  lang: 'en' | 'hi';
  src: string;
  scriptHash: string;
  qaBy: string;
  qaOn: string;
  licence: string;
  durationSec: number;
  sizeBytes: number;
};

export type CompiledChecklist = {
  realityCheck: VerifiedTextRecord | null;
  steps: VerifiedStep[];
  bagItems: VerifiedBagItem[];
  fees: VerifiedFeeRow[];
  redFlags: VerifiedTextRecord[];
  complaintLinks: VerifiedComplaintLink[];
};

export type CompiledWaiver = {
  id: string;
  recordedBy: string;
  recordedOn: string;
  note?: string;
};

export type CompiledContent = {
  schemaVersion: 1;
  compiledOn: string;
  sources: VerifiedSource[];
  checklist: CompiledChecklist;
  cheque: { fields: VerifiedChequeField[] };
  schemes: VerifiedScheme[];
  audio: CompiledAudioEntry[];
  waivers: CompiledWaiver[];
};

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BRACKET_TOKEN_PATTERN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;
const LOCALIZED_RECORD_KEYS = [
  'text',
  'name',
  'title',
  'who',
  'benefit',
  'catch',
  'amount',
  'mistake',
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return false;
  const parts = value.split('-').map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return (
    date.getUTCFullYear() === parts[0] &&
    date.getUTCMonth() === parts[1] - 1 &&
    date.getUTCDate() === parts[2]
  );
}

export function isCompleteLocalizedText(value: unknown): value is LocalizedText {
  if (!isPlainObject(value)) return false;
  const en = value['en-IN'];
  const hi = value['hi-IN'];
  if (!isNonEmptyString(en) || !isNonEmptyString(hi)) return false;
  if (!DEVANAGARI_PATTERN.test(hi)) return false;
  return !BRACKET_TOKEN_PATTERN.test(en) && !BRACKET_TOKEN_PATTERN.test(hi);
}

function containsBracketToken(value: unknown, seen = new Set<unknown>()): boolean {
  if (typeof value === 'string') return BRACKET_TOKEN_PATTERN.test(value);
  if (typeof value !== 'object' || value === null) return false;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) return value.some((entry) => containsBracketToken(entry, seen));
  return Object.values(value).some((entry) => containsBracketToken(entry, seen));
}

export function isVerifiedRecord(record: unknown): record is VerifiedBaseRecord {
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

  for (const key of LOCALIZED_RECORD_KEYS) {
    if (key in record && !isCompleteLocalizedText(record[key])) return false;
  }
  return true;
}

export function guardVerifiedRecords<T>(records: readonly T[] | null | undefined): T[] {
  if (!Array.isArray(records)) return [];
  return records.filter((record): record is T & VerifiedBaseRecord => isVerifiedRecord(record));
}

type VerifiedOnlyProps = {
  record: unknown;
  children?: ReactNode;
};

// Renders children only for a record with verified status, complete source/date
// metadata and complete bilingual text. Any other record renders nothing.
export function VerifiedOnly({ record, children }: VerifiedOnlyProps) {
  if (!isVerifiedRecord(record)) return null;
  return createElement(Fragment, null, children);
}
