#!/usr/bin/env node
// Build-time allowlist compiler for Samjho content.
//
// Reads the raw content root and emits only records that are shippable at
// build time: status "verified", complete source/date/review metadata,
// complete bilingual text, an in-date recheckBy, and no bracket tokens,
// banned shipped strings, trust claims or verdict wording in structured
// labels. Anything else is omitted entirely from the compiled output.
//
// CLI:
//   node scripts/compile-content.mjs [--root=DIR] [--out=FILE] [--now=YYYY-MM-DD]
// Defaults: content/ -> src/generated/content.json, now = today (UTC).
// Exit codes: 0 compile succeeded, 1 malformed/missing content or IO error,
// 2 usage error.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyContentUrl } from './content-allowlist.mjs';
import {
  ALLOWED_WAIVER_IDS,
  ALL_CHEQUE_FIELDS,
  APPROVED_SCHEME_IDS,
  LIMITS,
  defaultPublicRoot,
  inspectAudioAsset,
  isValidAudioSrc,
  isValidIsoDate,
  isValidScriptHash,
  todayIso,
} from './validate-content.mjs';

export const COMPILED_SCHEMA_VERSION = 1;

const LOCALES = ['en-IN', 'hi-IN'];
const CHECKLIST_SECTIONS = ['before', 'at', 'after'];
const BAG_GROUPS = ['must-carry', 'carry-if-you-have', 'photos'];
const DOC_TAGS = ['original', 'self-attested', 'photocopy', 'photo', 'optional'];
const FEE_KINDS = ['free', 'official-fee', 'official-amount-varies', 'not-an-official-fee'];
const SCHEME_GENDERS = ['any', 'female', 'male', 'other', 'unspecified'];
const SCHEME_STATUSES = ['student', 'working', 'job-seeking', 'any', 'unspecified'];
const AUDIO_LANGS = ['en', 'hi'];

const BRACKET_TOKEN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const BANNED_SHIPPED_STRING = /unverified|\btodo\b|\btbd\b|lorem|placeholder|coming\s+soon/i;
const TRUST_CLAIM = /official\s+samjho|government\s+app|best\s+bank|best\s+scheme|सरकारी\s+(?:ऐप|वेबसाइट)/i;
const VERDICT_WORD = /\b(?:eligible|ineligible|qualifies|qualified|guaranteed)\b/i;
const DEVANAGARI = /[\u0900-\u097F]/;

const VERDICT_KEYS = new Set([
  'title',
  'name',
  'label',
  'heading',
  'group',
  'grouplabel',
  'verdict',
  'result',
  'resultlabel',
]);

export class CompileError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CompileError';
  }
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasDevanagari(value) {
  return typeof value === 'string' && DEVANAGARI.test(value);
}

function isSafeString(value) {
  return (
    typeof value === 'string' &&
    !BRACKET_TOKEN.test(value) &&
    !BANNED_SHIPPED_STRING.test(value) &&
    !TRUST_CLAIM.test(value)
  );
}

function normalizeKey(key) {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isSafeObject(value, keyName = null) {
  if (typeof value === 'string') {
    if (!isSafeString(value)) return false;
    if (
      keyName &&
      VERDICT_KEYS.has(normalizeKey(keyName)) &&
      VERDICT_WORD.test(value)
    ) {
      return false;
    }
    return true;
  }
  if (Array.isArray(value)) {
    return value.every((entry) => isSafeObject(entry, null));
  }
  if (!isPlainObject(value)) return true;
  if (keyName && VERDICT_KEYS.has(normalizeKey(keyName))) {
    for (const locale of LOCALES) {
      const localeValue = value[locale];
      if (typeof localeValue === 'string' && VERDICT_WORD.test(localeValue)) {
        return false;
      }
    }
  }
  return Object.entries(value).every(([key, entry]) => isSafeObject(entry, key));
}

function collectStrings(value, out) {
  if (typeof value === 'string') {
    if (value.length > 0) out.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collectStrings(entry, out);
    return;
  }
  if (isPlainObject(value)) {
    for (const entry of Object.values(value)) collectStrings(entry, out);
  }
}

function makeLocalized(value) {
  if (!isPlainObject(value)) return null;
  const en = value['en-IN'];
  const hi = value['hi-IN'];
  if (!isNonEmptyString(en) || !isNonEmptyString(hi)) return null;
  if (!hasDevanagari(hi)) return null;
  if (!isSafeString(en) || !isSafeString(hi)) return null;
  return { 'en-IN': en, 'hi-IN': hi };
}

function validateBase(raw, ctx) {
  if (!isPlainObject(raw)) return null;
  if (raw.status !== 'verified') return null;
  if (!isNonEmptyString(raw.id) || !isSafeString(raw.id)) return null;
  if (!Array.isArray(raw.sourceIds) || raw.sourceIds.length === 0) return null;

  const sourceIds = [];
  for (const sourceId of raw.sourceIds) {
    if (!isNonEmptyString(sourceId) || !isSafeString(sourceId)) return null;
    if (!ctx.validSources.has(sourceId)) return null;
    if (!sourceIds.includes(sourceId)) sourceIds.push(sourceId);
  }

  if (!isNonEmptyString(raw.verifiedBy) || !isSafeString(raw.verifiedBy)) return null;
  if (typeof raw.verifiedOn !== 'string' || !isValidIsoDate(raw.verifiedOn)) return null;
  if (raw.verifiedOn > ctx.now) return null;
  if (typeof raw.recheckBy !== 'string' || !isValidIsoDate(raw.recheckBy)) return null;
  if (raw.recheckBy <= raw.verifiedOn || raw.recheckBy < ctx.now) return null;
  if (!isNonEmptyString(raw.hiReviewedBy) || !isSafeString(raw.hiReviewedBy)) return null;
  if (typeof raw.hiReviewedOn !== 'string' || !isValidIsoDate(raw.hiReviewedOn)) return null;
  if (raw.hiReviewedOn > ctx.now) return null;

  return {
    id: raw.id,
    status: 'verified',
    sourceIds,
    verifiedBy: raw.verifiedBy,
    verifiedOn: raw.verifiedOn,
    recheckBy: raw.recheckBy,
    hiReviewedBy: raw.hiReviewedBy,
    hiReviewedOn: raw.hiReviewedOn,
  };
}

function isValidOrder(value) {
  return Number.isInteger(value) && value >= 1;
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function sortByOrder(items) {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.order - b.item.order || a.index - b.index)
    .map((entry) => entry.item);
}

function acceptItem(builder, raw, omittedStrings, onAccepted) {
  let candidate = null;
  try {
    candidate = builder();
  } catch {
    candidate = null;
  }
  if (candidate && isSafeObject(candidate)) {
    if (onAccepted) onAccepted(candidate);
    return candidate;
  }
  if (raw !== undefined) collectStrings(raw, omittedStrings);
  return null;
}

function readRequiredFile(root, relativePath) {
  const filePath = path.join(root, relativePath);
  if (!fs.existsSync(filePath)) {
    throw new CompileError(`missing required file: ${relativePath}`);
  }
  let text;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    throw new CompileError(`cannot read ${relativePath}: ${error.message}`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new CompileError(`malformed JSON in ${relativePath}: ${error.message}`);
  }
}

function requireSchemaVersion(data, label) {
  if (!isPlainObject(data)) {
    throw new CompileError(`${label} must be a JSON object`);
  }
  if (data.schemaVersion !== 1) {
    throw new CompileError(`${label} schemaVersion must be 1`);
  }
}

function requireArray(data, key, label) {
  if (!Array.isArray(data[key])) {
    throw new CompileError(`${label} "${key}" must be an array`);
  }
  return data[key];
}

function buildValidSources(rawSources, ctx, omittedStrings) {
  const candidates = new Map();
  const seen = new Set();
  const duplicates = new Set();

  const validateSource = (raw) => {
    if (!isPlainObject(raw)) return null;
    if (!isNonEmptyString(raw.id) || !isSafeString(raw.id)) return null;
    if (!isNonEmptyString(raw.title) || !isSafeString(raw.title)) return null;
    if (!isNonEmptyString(raw.publisher) || !isSafeString(raw.publisher)) return null;
    if (raw.official !== true) return null;
    const classified = classifyContentUrl(raw.url);
    if (!classified.ok) return null;
    if (typeof raw.checkedOn !== 'string' || !isValidIsoDate(raw.checkedOn)) return null;
    if (raw.checkedOn > ctx.now) return null;
    if (!isNonEmptyString(raw.checkedBy) || !isSafeString(raw.checkedBy)) return null;
    const candidate = {
      id: raw.id,
      title: raw.title,
      publisher: raw.publisher,
      url: raw.url,
      official: true,
      checkedOn: raw.checkedOn,
      checkedBy: raw.checkedBy,
    };
    return isSafeObject(candidate) ? candidate : null;
  };

  for (const raw of rawSources) {
    const candidate = validateSource(raw);
    if (!candidate) continue;
    if (seen.has(candidate.id)) {
      duplicates.add(candidate.id);
      continue;
    }
    seen.add(candidate.id);
    candidates.set(candidate.id, candidate);
  }
  for (const id of duplicates) candidates.delete(id);

  rawSources.forEach((raw) => {
    const id = isPlainObject(raw) ? raw.id : undefined;
    if (typeof id !== 'string' || !candidates.has(id)) {
      collectStrings(raw, omittedStrings);
    }
  });

  return {
    candidates,
    order: rawSources
      .map((raw) => (isPlainObject(raw) ? raw.id : undefined))
      .filter((id) => typeof id === 'string' && candidates.has(id)),
  };
}

function compileChecklist(data, ctx, omittedStrings, usedSourceIds) {
  requireSchemaVersion(data, 'checklist.json');
  const rawSteps = requireArray(data, 'steps', 'checklist.json');
  const rawBagItems = requireArray(data, 'bagItems', 'checklist.json');
  const rawFees = requireArray(data, 'fees', 'checklist.json');
  const rawRedFlags = requireArray(data, 'redFlags', 'checklist.json');
  const rawComplaintLinks = requireArray(data, 'complaintLinks', 'checklist.json');

  const checklist = {
    realityCheck: null,
    steps: [],
    bagItems: [],
    fees: [],
    redFlags: [],
    complaintLinks: [],
  };
  const stats = {
    realityCheck: { raw: isPlainObject(data.realityCheck) ? 1 : 0, compiled: 0 },
    steps: { raw: rawSteps.length, compiled: 0 },
    bagItems: { raw: rawBagItems.length, compiled: 0 },
    fees: { raw: rawFees.length, compiled: 0 },
    redFlags: { raw: rawRedFlags.length, compiled: 0 },
    complaintLinks: { raw: rawComplaintLinks.length, compiled: 0 },
  };

  const trackSources = (item) => {
    for (const sourceId of item.sourceIds) usedSourceIds.add(sourceId);
  };

  if (data.realityCheck !== undefined && data.realityCheck !== null) {
    checklist.realityCheck = acceptItem(
      () => {
        const base = validateBase(data.realityCheck, ctx);
        if (!base) return null;
        const text = makeLocalized(data.realityCheck.text);
        if (!text) return null;
        return { ...base, text };
      },
      data.realityCheck,
      omittedStrings,
      (item) => {
        trackSources(item);
        stats.realityCheck.compiled = 1;
      },
    );
  }

  checklist.steps = sortByOrder(
    rawSteps
      .map((raw) =>
        acceptItem(
          () => {
            const base = validateBase(raw, ctx);
            if (!base) return null;
            const title = makeLocalized(raw.title);
            const text = makeLocalized(raw.text);
            if (!title || !text) return null;
            if (!CHECKLIST_SECTIONS.includes(raw.section)) return null;
            if (!isValidOrder(raw.order)) return null;
            if (countWords(text['en-IN']) > LIMITS.checklist.stepMaxWords) return null;
            if (countWords(text['hi-IN']) > LIMITS.checklist.stepMaxWords) return null;
            return { ...base, title, text, section: raw.section, order: raw.order };
          },
          raw,
          omittedStrings,
          (item) => trackSources(item),
        ),
      )
      .filter(Boolean),
  );
  stats.steps.compiled = checklist.steps.length;

  checklist.bagItems = sortByOrder(
    rawBagItems
      .map((raw) =>
        acceptItem(
          () => {
            const base = validateBase(raw, ctx);
            if (!base) return null;
            const text = makeLocalized(raw.text);
            if (!text) return null;
            if (raw.section !== 'bag-check') return null;
            if (!BAG_GROUPS.includes(raw.group)) return null;
            if (!DOC_TAGS.includes(raw.docTag)) return null;
            if (!isValidOrder(raw.order)) return null;
            return {
              ...base,
              text,
              section: 'bag-check',
              group: raw.group,
              docTag: raw.docTag,
              order: raw.order,
            };
          },
          raw,
          omittedStrings,
          (item) => trackSources(item),
        ),
      )
      .filter(Boolean),
  );
  stats.bagItems.compiled = checklist.bagItems.length;

  checklist.fees = sortByOrder(
    rawFees
      .map((raw) =>
        acceptItem(
          () => {
            const base = validateBase(raw, ctx);
            if (!base) return null;
            const amount = makeLocalized(raw.amount);
            const text = makeLocalized(raw.text);
            if (!amount || !text) return null;
            if (!FEE_KINDS.includes(raw.kind)) return null;
            if (!isValidOrder(raw.order)) return null;
            return { ...base, amount, text, kind: raw.kind, order: raw.order };
          },
          raw,
          omittedStrings,
          (item) => trackSources(item),
        ),
      )
      .filter(Boolean),
  );
  stats.fees.compiled = checklist.fees.length;

  checklist.redFlags = sortByOrder(
    rawRedFlags
      .map((raw) =>
        acceptItem(
          () => {
            const base = validateBase(raw, ctx);
            if (!base) return null;
            const text = makeLocalized(raw.text);
            if (!text) return null;
            if (!isValidOrder(raw.order)) return null;
            return { ...base, text, order: raw.order };
          },
          raw,
          omittedStrings,
          (item) => trackSources(item),
        ),
      )
      .filter(Boolean),
  );
  stats.redFlags.compiled = checklist.redFlags.length;

  checklist.complaintLinks = sortByOrder(
    rawComplaintLinks
      .map((raw) =>
        acceptItem(
          () => {
            const base = validateBase(raw, ctx);
            if (!base) return null;
            const text = makeLocalized(raw.text);
            if (!text) return null;
            if (!isValidOrder(raw.order)) return null;
            const classified = classifyContentUrl(raw.url);
            if (!classified.ok) return null;
            const matchesSource = base.sourceIds.some((sourceId) => {
              const source = ctx.validSources.get(sourceId);
              return source && source.url === raw.url;
            });
            if (!matchesSource) return null;
            return { ...base, text, url: raw.url, order: raw.order };
          },
          raw,
          omittedStrings,
          (item) => trackSources(item),
        ),
      )
      .filter(Boolean),
  );
  stats.complaintLinks.compiled = checklist.complaintLinks.length;

  return { checklist, stats };
}

function compileCheque(data, ctx, omittedStrings, usedSourceIds) {
  requireSchemaVersion(data, 'cheque.json');
  const rawFields = requireArray(data, 'fields', 'cheque.json');
  const keptById = new Map();

  const fields = sortByOrder(
    rawFields
      .map((raw) =>
        acceptItem(
          () => {
            const base = validateBase(raw, ctx);
            if (!base) return null;
            if (!ALL_CHEQUE_FIELDS.includes(raw.id)) return null;
            const name = makeLocalized(raw.name);
            const text = makeLocalized(raw.text);
            const mistake = makeLocalized(raw.mistake);
            if (!name || !text || !mistake) return null;
            if (!isValidOrder(raw.order)) return null;
            if (
              (raw.id === 'payee' || raw.id === 'crossing') &&
              !/or\s+bearer/i.test(text['en-IN'])
            ) {
              return null;
            }
            const candidate = { ...base, name, text, mistake, order: raw.order };
            if (keptById.has(candidate.id)) return null;
            return candidate;
          },
          raw,
          omittedStrings,
          (item) => {
            keptById.set(item.id, item);
            for (const sourceId of item.sourceIds) usedSourceIds.add(sourceId);
          },
        ),
      )
      .filter(Boolean),
  );

  return {
    fields,
    keptById,
    stats: { raw: rawFields.length, compiled: fields.length },
  };
}

function compileSchemes(data, ctx, omittedStrings, usedSourceIds) {
  requireSchemaVersion(data, 'schemes.json');
  const rawSchemes = requireArray(data, 'schemes', 'schemes.json');
  const seen = new Set();

  const schemes = rawSchemes
    .map((raw) =>
      acceptItem(
        () => {
          const base = validateBase(raw, ctx);
          if (!base) return null;
          if (!APPROVED_SCHEME_IDS.includes(raw.id)) return null;
          if (seen.has(raw.id)) return null;
          const name = makeLocalized(raw.name);
          const who = makeLocalized(raw.who);
          const benefit = makeLocalized(raw.benefit);
          const catchText = makeLocalized(raw.catch);
          if (!name || !who || !benefit || !catchText) return null;
          if (typeof raw.hasOutsideCondition !== 'boolean') return null;

          const fit = raw.fit;
          if (!isPlainObject(fit)) return null;
          if (fit.age !== null) {
            if (!isPlainObject(fit.age)) return null;
            const { min, max } = fit.age;
            if (!Number.isInteger(min) || !Number.isInteger(max)) return null;
            if (min < 5 || max > 120 || min > max) return null;
          }
          if (!SCHEME_GENDERS.includes(fit.gender)) return null;
          if (!Array.isArray(fit.status) || fit.status.length === 0) return null;
          const statusSeen = new Set();
          for (const status of fit.status) {
            if (!SCHEME_STATUSES.includes(status) || statusSeen.has(status)) return null;
            statusSeen.add(status);
          }
          if (fit.status.length > 1 && (statusSeen.has('any') || statusSeen.has('unspecified'))) {
            return null;
          }

          const classified = classifyContentUrl(raw.officialUrl);
          if (!classified.ok) return null;
          const matchesSource = base.sourceIds.some((sourceId) => {
            const source = ctx.validSources.get(sourceId);
            return source && source.url === raw.officialUrl;
          });
          if (!matchesSource) return null;

          return {
            ...base,
            name,
            who,
            benefit,
            catch: catchText,
            fit: {
              age: fit.age === null ? null : { min: fit.age.min, max: fit.age.max },
              gender: fit.gender,
              status: [...fit.status],
            },
            hasOutsideCondition: raw.hasOutsideCondition,
            officialUrl: raw.officialUrl,
          };
        },
        raw,
        omittedStrings,
        (item) => {
          seen.add(item.id);
          for (const sourceId of item.sourceIds) usedSourceIds.add(sourceId);
        },
      ),
    )
    .filter(Boolean);

  return {
    schemes,
    stats: { raw: rawSchemes.length, compiled: schemes.length },
  };
}

function compileAudio(manifest, ctx, keptFieldsById, omittedStrings) {
  if (!Array.isArray(manifest)) {
    throw new CompileError('audio/manifest.json must be a top-level array');
  }
  const seenPairs = new Set();
  const seenSrc = new Set();
  const compiled = [];
  let totalBytes = 0;

  for (const raw of manifest) {
    const candidate = acceptItem(
      () => {
        if (!isPlainObject(raw)) return null;
        if (!isNonEmptyString(raw.fieldId) || !keptFieldsById.has(raw.fieldId)) return null;
        if (!AUDIO_LANGS.includes(raw.lang)) return null;
        if (!isValidAudioSrc(raw.src)) {
          return null;
        }
        if (!isValidScriptHash(raw.scriptHash)) return null;
        if (!isNonEmptyString(raw.qaBy) || !isSafeString(raw.qaBy)) return null;
        if (typeof raw.qaOn !== 'string' || !isValidIsoDate(raw.qaOn) || raw.qaOn > ctx.now) {
          return null;
        }
        if (!isNonEmptyString(raw.licence) || !isSafeString(raw.licence)) return null;
        if (
          typeof raw.durationSec !== 'number' ||
          !Number.isFinite(raw.durationSec) ||
          raw.durationSec <= 0 ||
          raw.durationSec > LIMITS.audio.maxDurationSec
        ) {
          return null;
        }
        if (!Number.isInteger(raw.sizeBytes) || raw.sizeBytes <= 0) return null;
        const asset = inspectAudioAsset({ entry: raw, publicRoot: ctx.publicRoot });
        if (!asset.ok || asset.size === null) return null;
        if (totalBytes + asset.size > LIMITS.audio.maxTotalBytes) return null;

        const pair = `${raw.fieldId}:${raw.lang}`;
        const srcKey = raw.src.toLowerCase();
        if (seenPairs.has(pair) || seenSrc.has(srcKey)) return null;

        if (raw.lang === 'hi') {
          const field = keptFieldsById.get(raw.fieldId);
          if (field.hiReviewedBy.trim() !== raw.qaBy.trim()) return null;
        }

        const entry = {
          fieldId: raw.fieldId,
          lang: raw.lang,
          src: raw.src,
          scriptHash: raw.scriptHash,
          qaBy: raw.qaBy,
          qaOn: raw.qaOn,
          licence: raw.licence,
          durationSec: raw.durationSec,
          sizeBytes: raw.sizeBytes,
        };
        return isSafeObject(entry) ? entry : null;
      },
      raw,
      omittedStrings,
      (entry) => {
        seenPairs.add(`${entry.fieldId}:${entry.lang}`);
        seenSrc.add(entry.src.toLowerCase());
        totalBytes += entry.sizeBytes;
      },
    );
    if (candidate) compiled.push(candidate);
  }

  return { audio: compiled, stats: { raw: manifest.length, compiled: compiled.length } };
}

function compileWaivers(data, ctx, omittedStrings) {
  requireSchemaVersion(data, 'waivers.json');
  const rawWaivers = requireArray(data, 'waivers', 'waivers.json');
  const seen = new Set();
  const waivers = [];

  for (const raw of rawWaivers) {
    if (!isPlainObject(raw)) {
      if (raw !== undefined) collectStrings(raw, omittedStrings);
      continue;
    }
    const id = raw.id;
    if (typeof id !== 'string' || !ALLOWED_WAIVER_IDS.includes(id) || seen.has(id)) {
      collectStrings(raw, omittedStrings);
      continue;
    }
    if (!isNonEmptyString(raw.recordedBy) || !isSafeString(raw.recordedBy)) {
      collectStrings(raw, omittedStrings);
      continue;
    }
    if (
      typeof raw.recordedOn !== 'string' ||
      !isValidIsoDate(raw.recordedOn) ||
      raw.recordedOn > ctx.now
    ) {
      collectStrings(raw, omittedStrings);
      continue;
    }
    if (raw.note !== undefined && (typeof raw.note !== 'string' || !isSafeString(raw.note))) {
      collectStrings(raw, omittedStrings);
      continue;
    }
    const entry = {
      id,
      recordedBy: raw.recordedBy,
      recordedOn: raw.recordedOn,
      ...(raw.note !== undefined ? { note: raw.note } : {}),
    };
    if (!isSafeObject(entry)) {
      collectStrings(raw, omittedStrings);
      continue;
    }
    seen.add(id);
    waivers.push(entry);
  }

  return {
    waivers,
    stats: { raw: rawWaivers.length, compiled: waivers.length },
  };
}

export function compileContent({ root, now, publicRoot, assetsRoot } = {}) {
  if (!root) throw new CompileError('root is required');
  const resolvedRoot = path.resolve(root);
  const resolvedNow = now === undefined || now === null ? todayIso() : now;
  if (!isValidIsoDate(resolvedNow)) {
    throw new CompileError(`--now must be a valid ISO date (YYYY-MM-DD): ${resolvedNow}`);
  }
  const publicRootOption = publicRoot ?? assetsRoot;
  if (
    publicRootOption !== undefined &&
    publicRootOption !== null &&
    (typeof publicRootOption !== 'string' || publicRootOption.trim() === '')
  ) {
    throw new CompileError('publicRoot/assetsRoot must be a non-empty directory path');
  }
  const resolvedPublicRoot = publicRootOption
    ? path.resolve(publicRootOption)
    : defaultPublicRoot(resolvedRoot);

  const rawSources = requireArray(requireSchemaVersionAndReturn(readRequiredFile(resolvedRoot, 'sources.json'), 'sources.json'), 'sources', 'sources.json');
  const rawChecklist = readRequiredFile(resolvedRoot, 'checklist.json');
  const rawCheque = readRequiredFile(resolvedRoot, 'cheque.json');
  const rawSchemes = readRequiredFile(resolvedRoot, 'schemes.json');
  const rawAudio = readRequiredFile(resolvedRoot, 'audio/manifest.json');
  const rawWaivers = readRequiredFile(resolvedRoot, 'waivers.json');

  const omittedStrings = new Set();
  const usedSourceIds = new Set();

  const sourceResult = buildValidSources(rawSources, { now: resolvedNow }, omittedStrings);
  const ctx = {
    now: resolvedNow,
    validSources: sourceResult.candidates,
    publicRoot: resolvedPublicRoot,
  };

  const checklistResult = compileChecklist(rawChecklist, ctx, omittedStrings, usedSourceIds);
  const chequeResult = compileCheque(rawCheque, ctx, omittedStrings, usedSourceIds);
  const schemesResult = compileSchemes(rawSchemes, ctx, omittedStrings, usedSourceIds);
  const audioResult = compileAudio(rawAudio, ctx, chequeResult.keptById, omittedStrings);
  const waiverResult = compileWaivers(rawWaivers, ctx, omittedStrings);

  const compiledSources = sourceResult.order
    .filter((id) => usedSourceIds.has(id) && sourceResult.candidates.has(id))
    .map((id) => sourceResult.candidates.get(id));

  const compiledSourceIds = new Set(compiledSources.map((source) => source.id));
  for (const raw of rawSources) {
    const id = isPlainObject(raw) ? raw.id : undefined;
    if (typeof id !== 'string' || !compiledSourceIds.has(id)) {
      collectStrings(raw, omittedStrings);
    }
  }

  const compiled = {
    schemaVersion: COMPILED_SCHEMA_VERSION,
    compiledOn: resolvedNow,
    sources: compiledSources,
    checklist: checklistResult.checklist,
    cheque: { fields: chequeResult.fields },
    schemes: schemesResult.schemes,
    audio: audioResult.audio,
    waivers: waiverResult.waivers,
  };

  const stats = {
    sources: { raw: rawSources.length, compiled: compiledSources.length },
    checklist: checklistResult.stats,
    chequeFields: chequeResult.stats,
    schemes: schemesResult.stats,
    audio: audioResult.stats,
    waivers: waiverResult.stats,
  };

  return {
    compiled,
    stats,
    omittedStrings: [...omittedStrings],
    now: resolvedNow,
    root: resolvedRoot,
  };
}

function requireSchemaVersionAndReturn(data, label) {
  requireSchemaVersion(data, label);
  return data;
}

export function formatCompileReport(result, outputPath) {
  const { stats } = result;
  const lines = [];
  lines.push(`Compiled content — now: ${result.now}`);
  lines.push(`  sources: ${stats.sources.compiled} kept / ${stats.sources.raw} read`);
  lines.push(
    `  checklist: realityCheck ${stats.checklist.realityCheck.compiled}/${stats.checklist.realityCheck.raw}, steps ${stats.checklist.steps.compiled}/${stats.checklist.steps.raw}, bagItems ${stats.checklist.bagItems.compiled}/${stats.checklist.bagItems.raw}, fees ${stats.checklist.fees.compiled}/${stats.checklist.fees.raw}, redFlags ${stats.checklist.redFlags.compiled}/${stats.checklist.redFlags.raw}, complaintLinks ${stats.checklist.complaintLinks.compiled}/${stats.checklist.complaintLinks.raw}`,
  );
  lines.push(`  cheque fields: ${stats.chequeFields.compiled} kept / ${stats.chequeFields.raw} read`);
  lines.push(`  schemes: ${stats.schemes.compiled} kept / ${stats.schemes.raw} read`);
  lines.push(`  audio: ${stats.audio.compiled} kept / ${stats.audio.raw} read`);
  lines.push(`  waivers: ${stats.waivers.compiled} kept / ${stats.waivers.raw} read`);
  if (outputPath) lines.push(`Wrote ${outputPath}`);
  return lines.join('\n');
}

export function writeCompiledContent(result, outputPath) {
  const resolvedOut = path.resolve(outputPath);
  const payload = `${JSON.stringify(result.compiled, null, 2)}\n`;
  try {
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, payload, 'utf8');
  } catch (error) {
    throw new CompileError(`cannot write ${outputPath}: ${error.message}`);
  }
  return resolvedOut;
}

function parseCliArgs(argv) {
  const options = {
    root: null,
    out: null,
    now: null,
    publicRoot: null,
    assetsRoot: null,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    const eq = arg.indexOf('=');
    const name = eq >= 0 ? arg.slice(0, eq) : arg;
    if (!['--root', '--out', '--now', '--public-root', '--assets-root'].includes(name)) {
      throw new Error(`unknown argument: ${arg}`);
    }
    let value;
    if (eq >= 0) {
      value = arg.slice(eq + 1);
    } else {
      index += 1;
      if (index >= argv.length) throw new Error(`${name} requires a value`);
      value = argv[index];
    }
    if (value === '') throw new Error(`${name} requires a non-empty value`);
    if (name === '--root') options.root = value;
    else if (name === '--out') options.out = value;
    else if (name === '--now') options.now = value;
    else if (name === '--public-root') options.publicRoot = value;
    else if (name === '--assets-root') options.assetsRoot = value;
  }
  if (options.now !== null && !isValidIsoDate(options.now)) {
    throw new Error(`--now must be a valid ISO date (YYYY-MM-DD) (got "${options.now}")`);
  }
  return options;
}

function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const projectRoot = path.resolve(scriptDir, '..');
  let options;
  try {
    options = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`compile-content: ${error.message}`);
    console.error('Usage: node scripts/compile-content.mjs [--root=DIR] [--out=FILE] [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]');
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log('Usage: node scripts/compile-content.mjs [--root=DIR] [--out=FILE] [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]');
    console.log('  --root         content directory to compile (default: <repo>/content)');
    console.log('  --out          compiled JSON output (default: <repo>/src/generated/content.json)');
    console.log('  --public-root  static asset root checked for audio clips (default: sibling public/ next to --root)');
    console.log('  --assets-root  alias for --public-root');
    console.log('  --now          build clock ISO date for freshness checks (default: today, UTC)');
    return;
  }
  const root = options.root
    ? path.resolve(process.cwd(), options.root)
    : path.join(projectRoot, 'content');
  const out = options.out
    ? path.resolve(process.cwd(), options.out)
    : path.join(projectRoot, 'src', 'generated', 'content.json');
  const publicRootOption = options.publicRoot ?? options.assetsRoot;
  const publicRoot = publicRootOption
    ? path.resolve(process.cwd(), publicRootOption)
    : undefined;

  try {
    const result = compileContent({ root, now: options.now ?? undefined, publicRoot });
    writeCompiledContent(result, out);
    console.log(formatCompileReport(result, out));
  } catch (error) {
    console.error(`compile-content: ${error.message}`);
    process.exitCode = error instanceof CompileError ? 1 : 2;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
