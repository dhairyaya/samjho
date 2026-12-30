#!/usr/bin/env node
// Content schema + source-registry validator for Samjho.
//
// Modes:
//   draft   structural validation; allows status:"unverified" drafts and
//           empty Hindi fields. Verified items must still be internally valid.
//   release ship validation; every item must be verified, in date, sourced,
//           Hindi-reviewed, audio-QA-signed (or covered by a recorded waiver),
//           placeholder-free and free of banned shipped strings/claims.
//
// CLI: node scripts/validate-content.mjs [--mode=draft|release] [--root=DIR]
//        [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]
// Exit codes: 0 pass, 1 validation issues, 2 usage error.
//
// Static audio assets: in release mode each manifest `src` (e.g.
// `/audio/date-en.mp3`) is resolved under the static asset root (default:
// sibling `public/` next to the content root; override with --public-root or
// --assets-root). Drop-in clips must be `.mp3` or `.opus` (case-insensitive),
// non-empty, have a valid-enough MP3 (ID3 / MPEG frame sync) or Ogg Opus
// (OggS + OpusHead) header, match `sizeBytes` exactly, and keep total actual
// bytes <= LIMITS.audio.maxTotalBytes (3,000,000 bytes). Draft mode validates
// manifest structure only and does not require files to exist yet.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyContentUrl } from './content-allowlist.mjs';

export const ALL_CHEQUE_FIELDS = Object.freeze([
  'date',
  'payee',
  'amount-figures',
  'amount-words',
  'crossing',
  'signature',
  'cheque-number',
  'micr-band',
]);

// P1 contingency (SPEC §12.4): reduce the walkthrough from 8 to 6 fields.
export const P1_CHEQUE_FIELDS = Object.freeze([
  'date',
  'payee',
  'amount-figures',
  'amount-words',
  'crossing',
  'signature',
]);

export const APPROVED_SCHEME_IDS = Object.freeze([
  'pm-usp-csss',
  'aicte-pragati',
  'eshram',
  'pm-internship',
  'pmsby',
]);

export const ALLOWED_WAIVER_IDS = Object.freeze([
  'p1-cheque-six-fields',
  'd5-text-only-audio',
]);

export const LIMITS = Object.freeze({
  checklist: {
    stepsMin: 6,
    stepsMax: 8,
    bagMin: 8,
    bagMax: 12,
    feesMin: 2,
    feesMax: 4,
    redFlagsMin: 3,
    redFlagsMax: 5,
    complaintLinksMin: 1,
    complaintLinksMax: 2,
    stepMaxWords: 60,
  },
  audio: {
    maxTotalBytes: 3_000_000,
    maxDurationSec: 600,
  },
  schemes: { exactCount: 5 },
  cheque: { minFields: 6 },
});

const CATEGORY_ORDER = [
  'files',
  'structure',
  'sources',
  'status',
  'metadata',
  'hindi',
  'freshness',
  'floors',
  'audio',
  'waivers',
  'strings',
  'claims',
  'privacy',
];

const LOCALES = ['en-IN', 'hi-IN'];
const CHECKLIST_SECTIONS = ['before', 'at', 'after'];
const BAG_SECTIONS = ['bag-check'];
const BAG_GROUPS = ['must-carry', 'carry-if-you-have', 'photos'];
const DOC_TAGS = ['original', 'self-attested', 'photocopy', 'photo', 'optional'];
const FEE_KINDS = ['free', 'official-fee', 'official-amount-varies', 'not-an-official-fee'];
const SCHEME_GENDERS = ['any', 'female', 'male', 'other', 'unspecified'];
const SCHEME_STATUSES = ['student', 'working', 'job-seeking', 'any', 'unspecified'];
const AUDIO_LANGS = ['en', 'hi'];
const COMMON_META_FIELDS = ['verifiedBy', 'verifiedOn', 'recheckBy', 'hiReviewedBy', 'hiReviewedOn'];

const BRACKET_TOKEN = /\[[^\]\n]{1,120}\]|\{\{[^}]*\}\}/;
const BANNED_SHIPPED_STRING = /unverified|\btodo\b|\btbd\b|lorem|placeholder|coming\s+soon/i;
const TRUST_CLAIM = /official\s+samjho|government\s+app|best\s+bank|best\s+scheme|सरकारी\s+(?:ऐप|वेबसाइट)/i;
const VERDICT_WORD = /\b(?:eligible|ineligible|qualifies|qualified|guaranteed)\b/i;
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

const USER_DATA_KEYS = new Set([
  'aadhaar',
  'aadhaarnumber',
  'pan',
  'pannumber',
  'accountnumber',
  'accountno',
  'ifsc',
  'micr',
  'otp',
  'pin',
  'cvv',
  'password',
  'email',
  'phone',
  'mobile',
  'mobilenumber',
  'dob',
  'dateofbirth',
  'income',
  'userdata',
  'profile',
  'answers',
  'submissions',
  'endpoint',
  'apiurl',
  'fetchurl',
  'webhook',
  'localstorage',
  'sessionstorage',
]);

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const AUDIO_SRC_PATTERN = /^\/audio\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:mp3|opus)$/i;
const SCRIPT_HASH_PATTERN = /^[0-9a-f]{64}$/;
const AUDIO_MAGIC_PREFIX_BYTES = 256;

export function isValidAudioSrc(src) {
  return (
    typeof src === 'string' &&
    AUDIO_SRC_PATTERN.test(src) &&
    !src.includes('..') &&
    !src.includes('\\')
  );
}

// `scriptHash` is the lowercase SHA-256 hex digest of the approved script text
// (64 hex characters). No script-text store exists in this repo, so the
// validator enforces the well-formed digest format and H-03 records the hash.
export function isValidScriptHash(value) {
  return typeof value === 'string' && SCRIPT_HASH_PATTERN.test(value);
}

export function defaultPublicRoot(contentRoot) {
  return path.resolve(contentRoot, '..', 'public');
}

function readFilePrefix(filePath, maxBytes) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(maxBytes);
    const bytesRead = fs.readSync(fd, buffer, 0, maxBytes, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
}

function hasMp3Header(prefix) {
  if (prefix.length >= 3 && prefix.subarray(0, 3).toString('ascii') === 'ID3') {
    return prefix.length >= 10;
  }
  // MPEG audio frame sync: 0xFF followed by a byte with the top three bits set
  // (the common 0xFF Ex / 0xFF Fx frame-header range).
  return prefix.length >= 4 && prefix[0] === 0xff && (prefix[1] & 0xe0) === 0xe0;
}

function hasOpusHeader(prefix) {
  if (prefix.length < 4 || prefix.subarray(0, 4).toString('ascii') !== 'OggS') {
    return false;
  }
  const limit = Math.min(prefix.length, 128);
  return prefix.subarray(0, limit).includes(Buffer.from('OpusHead', 'ascii'));
}

// Inspect one manifest entry's static clip under `publicRoot`.
// Returns { ok, size, issues: [{ field: 'src' | 'sizeBytes', message }] }.
// Shared by the release validator and the build-time audio compiler so both
// reject missing, empty, wrong-type, wrongly-sized or invalid-header clips the
// same way.
export function inspectAudioAsset({ entry, publicRoot }) {
  if (!isPlainObject(entry)) {
    return {
      ok: false,
      size: null,
      issues: [{ field: 'src', message: 'audio entry must be an object' }],
    };
  }
  const src = entry.src;
  if (!isValidAudioSrc(src)) {
    return {
      ok: false,
      size: null,
      issues: [
        {
          field: 'src',
          message: `src must match /audio/<name>.mp3 or .opus, got "${String(src)}"`,
        },
      ],
    };
  }
  const label = `${String(entry.fieldId)} (${String(entry.lang)})`;
  const resolvedRoot = path.resolve(publicRoot);
  const relative = src.slice(1);
  const extension = path.extname(relative).toLowerCase();
  if (extension !== '.mp3' && extension !== '.opus') {
    return {
      ok: false,
      size: null,
      issues: [
        {
          field: 'src',
          message: `unsupported audio extension for ${label} ${src}: expected .mp3 or .opus`,
        },
      ],
    };
  }
  const assetPath = path.resolve(resolvedRoot, ...relative.split('/'));
  if (assetPath !== resolvedRoot && !assetPath.startsWith(`${resolvedRoot}${path.sep}`)) {
    return {
      ok: false,
      size: null,
      issues: [{ field: 'src', message: `audio src for ${label} escapes the public root: ${src}` }],
    };
  }
  if (!fs.existsSync(assetPath)) {
    return {
      ok: false,
      size: null,
      issues: [
        {
          field: 'src',
          message: `missing audio file for ${label}: expected ${relative} under public root ${resolvedRoot} (src ${src})`,
        },
      ],
    };
  }
  const stat = fs.statSync(assetPath);
  if (!stat.isFile()) {
    return {
      ok: false,
      size: null,
      issues: [{ field: 'src', message: `audio asset for ${label} is not a regular file: ${src}` }],
    };
  }
  const issues = [];
  const actualSize = stat.size;
  if (actualSize === 0) {
    issues.push({
      field: 'src',
      message: `audio file for ${label} is empty (0 bytes): ${src}`,
    });
  } else {
    const prefix = readFilePrefix(assetPath, AUDIO_MAGIC_PREFIX_BYTES);
    const preview =
      prefix.length === 0
        ? 'no bytes'
        : `0x${prefix.subarray(0, Math.min(prefix.length, 8)).toString('hex')}`;
    if (extension === '.mp3') {
      if (!hasMp3Header(prefix)) {
        const detail =
          prefix.length < 4
            ? `truncated or invalid MP3 header (${actualSize} bytes, got ${preview})`
            : `not a valid MP3 header (expected ID3 tag or MPEG frame sync 0xFF Ex/Fx; got ${preview})`;
        issues.push({
          field: 'src',
          message: `audio file for ${label} ${src}: ${detail}`,
        });
      }
    } else if (!hasOpusHeader(prefix)) {
      issues.push({
        field: 'src',
        message: `audio file for ${label} ${src}: not a valid Opus file (expected OggS container with OpusHead; got ${preview})`,
      });
    }
  }
  if (
    Number.isInteger(entry.sizeBytes) &&
    entry.sizeBytes > 0 &&
    entry.sizeBytes !== actualSize
  ) {
    issues.push({
      field: 'sizeBytes',
      message: `audio size mismatch for ${label} ${src}: manifest sizeBytes ${entry.sizeBytes}, actual file ${actualSize} bytes`,
    });
  }
  return { ok: issues.length === 0, size: actualSize, issues };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasDevanagari(value) {
  return /[\u0900-\u097F]/.test(value);
}

function hasBracketToken(value) {
  return typeof value === 'string' && BRACKET_TOKEN.test(value);
}

function resolveNow(now) {
  if (now === undefined || now === null) return todayIso();
  if (!isValidIsoDate(now)) {
    throw new Error(`--now must be a valid ISO date (YYYY-MM-DD): ${now}`);
  }
  return now;
}

function checkLocalized(value, p, ctx, { requiredHindi, label }) {
  if (!isPlainObject(value)) {
    ctx.issue('structure', p, `${label} must be an object with "en-IN" and "hi-IN"`);
    return;
  }
  for (const key of Object.keys(value)) {
    if (!LOCALES.includes(key)) {
      ctx.issue('structure', p, `unknown locale "${key}" in ${label}`);
    }
  }
  if (!isNonEmptyString(value['en-IN'])) {
    ctx.issue('structure', `${p}.en-IN`, `${label} requires non-empty en-IN text`);
  }
  if (!('hi-IN' in value)) {
    ctx.issue('structure', `${p}.hi-IN`, `${label} is missing hi-IN (use null for a draft)`);
    return;
  }
  const hi = value['hi-IN'];
  if (hi === null) {
    if (requiredHindi) {
      ctx.issue('hindi', `${p}.hi-IN`, `${label} requires hi-IN text once verified/shipped`);
    }
    return;
  }
  if (typeof hi !== 'string') {
    ctx.issue('structure', `${p}.hi-IN`, `${label} hi-IN must be a string or null`);
    return;
  }
  if (hi.trim().length === 0) {
    ctx.issue('hindi', `${p}.hi-IN`, `${label} hi-IN must not be empty`);
    return;
  }
  if (requiredHindi && !hasDevanagari(hi)) {
    ctx.issue('hindi', `${p}.hi-IN`, `${label} hi-IN must be Devanagari`);
  }
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function validateDateField(item, field, p, ctx, category, { allowFuture = false, required = true } = {}) {
  const value = item[field];
  if (value === null || value === undefined) {
    if (required) ctx.issue(category, `${p}.${field}`, `${field} is required on a verified item`);
    return null;
  }
  if (!isNonEmptyString(value)) {
    ctx.issue(category, `${p}.${field}`, `${field} must be a non-empty ISO date string`);
    return null;
  }
  if (!isValidIsoDate(value)) {
    ctx.issue(category, `${p}.${field}`, `${field} is not a valid ISO date (YYYY-MM-DD): "${value}"`);
    return null;
  }
  if (!allowFuture && value > ctx.now) {
    ctx.issue(category, `${p}.${field}`, `${field} ${value} is in the future relative to now ${ctx.now}`);
  }
  return value;
}

function validateVerifiedMetadata(item, p, ctx, state) {
  const firstSourceCount = Array.isArray(item.sourceIds)
    ? item.sourceIds.filter((id) => typeof id === 'string' && ctx.sourceIds.has(id)).length
    : 0;
  if (firstSourceCount === 0) {
    ctx.issue('sources', `${p}.sourceIds`, 'verified item needs at least one sourceId resolving to the source registry');
  }

  if (!isNonEmptyString(item.verifiedBy)) {
    ctx.issue('metadata', `${p}.verifiedBy`, 'verifiedBy is required on a verified item');
  } else if (hasBracketToken(item.verifiedBy)) {
    ctx.issue('metadata', `${p}.verifiedBy`, 'verifiedBy contains a placeholder token');
  }

  const verifiedOn = validateDateField(item, 'verifiedOn', p, ctx, 'metadata');
  const recheckBy = validateDateField(item, 'recheckBy', p, ctx, 'metadata', { allowFuture: true });
  if (verifiedOn && recheckBy && recheckBy <= verifiedOn) {
    ctx.issue('metadata', `${p}.recheckBy`, `recheckBy ${recheckBy} must be after verifiedOn ${verifiedOn}`);
  }
  if (recheckBy && recheckBy < ctx.now) {
    if (ctx.mode === 'release') {
      ctx.issue('freshness', `${p}.recheckBy`, `recheckBy ${recheckBy} is in the past (now ${ctx.now})`);
    }
  }

  if (!isNonEmptyString(item.hiReviewedBy)) {
    ctx.issue('hindi', `${p}.hiReviewedBy`, 'hiReviewedBy is required on a verified item with Hindi text');
  } else if (hasBracketToken(item.hiReviewedBy)) {
    ctx.issue('hindi', `${p}.hiReviewedBy`, 'hiReviewedBy still contains a placeholder token');
  }
  validateDateField(item, 'hiReviewedOn', p, ctx, 'hindi');
}

function validateCommonItem(item, p, ctx, { idSet, idPath } = {}) {
  if (!isPlainObject(item)) {
    ctx.issue('structure', p, 'item must be an object');
    return false;
  }
  if (!isNonEmptyString(item.id)) {
    ctx.issue('structure', `${p}.id`, 'item id must be a non-empty string');
  } else if (idSet) {
    if (idSet.has(item.id)) {
      ctx.issue('structure', idPath ? `${idPath}.${item.id}` : p, `duplicate id "${item.id}"`);
    } else {
      idSet.add(item.id);
    }
  }

  const status = item.status;
  if (status !== 'unverified' && status !== 'verified') {
    ctx.issue('status', `${p}.status`, 'status must be "unverified" or "verified"');
  }

  if (!Array.isArray(item.sourceIds)) {
    ctx.issue('structure', `${p}.sourceIds`, 'sourceIds must be an array of source ids');
  } else {
    for (const sourceId of item.sourceIds) {
      if (typeof sourceId !== 'string' || sourceId.trim().length === 0) {
        ctx.issue('structure', `${p}.sourceIds`, 'sourceIds entries must be non-empty strings');
      } else if (!ctx.sourceIds.has(sourceId)) {
        ctx.issue('sources', `${p}.sourceIds`, `unresolved source id "${sourceId}"`);
      }
    }
  }

  for (const field of COMMON_META_FIELDS) {
    const value = item[field];
    if (value !== null && value !== undefined && typeof value !== 'string') {
      ctx.issue('metadata', `${p}.${field}`, `${field} must be a string or null`);
    }
  }

  if (status === 'verified') {
    validateVerifiedMetadata(item, p, ctx);
  } else if (status === 'unverified' && ctx.mode === 'release') {
    ctx.issue('status', p, 'status is "unverified" — every shipped item must be verified');
  }
  return true;
}

function requiresHindi(item, ctx) {
  return ctx.mode === 'release' || item.status === 'verified';
}

function validateOrders(items, p, ctx, label) {
  const seen = new Set();
  items.forEach((item, index) => {
    if (!isPlainObject(item)) return;
    const order = item.order;
    if (!Number.isInteger(order) || order < 1) {
      ctx.issue('structure', `${p}[${index}].order`, `${label} order must be a positive integer`);
      return;
    }
    if (seen.has(order)) {
      ctx.issue('structure', `${p}[${index}].order`, `duplicate ${label} order ${order}`);
    }
    seen.add(order);
  });
}

function checkCount(ctx, list, p, min, max, label) {
  if (!Array.isArray(list)) return;
  if (list.length < min || list.length > max) {
    const range = min === max ? `${min}` : `${min}–${max}`;
    ctx.issue('floors', p, `${label} count must be ${range} (found ${list.length})`);
  }
}

function urlMatchesResolvedSource(item, url, ctx) {
  if (!Array.isArray(item.sourceIds)) return false;
  return item.sourceIds.some((id) => {
    const source = ctx.sourceMap.get(id);
    return source && typeof source.url === 'string' && source.url === url;
  });
}

function validateSources(data, ctx) {
  if (!isPlainObject(data)) {
    ctx.issue('structure', 'sources', 'sources.json must be an object with a "sources" array');
    return;
  }
  if (data.schemaVersion !== 1) {
    ctx.issue('structure', 'sources.schemaVersion', 'sources.json schemaVersion must be 1');
  }
  if (!Array.isArray(data.sources)) {
    ctx.issue('structure', 'sources.sources', 'sources.sources must be an array');
    return;
  }
  if (ctx.mode === 'release' && data.sources.length === 0) {
    ctx.issue('sources', 'sources.sources', 'source registry must not be empty in release mode');
  }
  data.sources.forEach((source, index) => {
    const p = `sources.sources[${index}]`;
    if (!isPlainObject(source)) {
      ctx.issue('structure', p, 'source entry must be an object');
      return;
    }
    if (!isNonEmptyString(source.id)) {
      ctx.issue('structure', `${p}.id`, 'source id must be a non-empty string');
    } else {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(source.id)) {
        ctx.issue('structure', `${p}.id`, `source id "${source.id}" must be lowercase kebab-case`);
      }
      if (ctx.sourceMap.has(source.id)) {
        ctx.issue('sources', `${p}.id`, `duplicate source id "${source.id}"`);
      } else {
        ctx.sourceMap.set(source.id, source);
        ctx.sourceIds.add(source.id);
      }
    }
    if (!isNonEmptyString(source.title)) {
      ctx.issue('sources', `${p}.title`, 'source title must be a non-empty string');
    }
    if (!isNonEmptyString(source.publisher)) {
      ctx.issue('sources', `${p}.publisher`, 'source publisher must be a non-empty string');
    }
    if (source.official !== true) {
      ctx.issue('sources', `${p}.official`, 'only official sources are allowed (official must be true)');
    }
    const classified = classifyContentUrl(source.url);
    if (!classified.ok) {
      ctx.issue('sources', `${p}.url`, `source URL rejected: ${classified.reason}`);
    }

    const checkedOn = source.checkedOn;
    if (checkedOn === null || checkedOn === undefined) {
      if (ctx.mode === 'release') {
        ctx.issue('sources', `${p}.checkedOn`, 'checkedOn is required in release mode');
      }
    } else if (!isNonEmptyString(checkedOn) || !isValidIsoDate(checkedOn)) {
      ctx.issue('sources', `${p}.checkedOn`, 'checkedOn must be a valid ISO date or null');
    } else if (checkedOn > ctx.now) {
      ctx.issue('sources', `${p}.checkedOn`, `checkedOn ${checkedOn} is in the future relative to now ${ctx.now}`);
    }

    const checkedBy = source.checkedBy;
    if (checkedBy === null || checkedBy === undefined) {
      if (ctx.mode === 'release') {
        ctx.issue('sources', `${p}.checkedBy`, 'checkedBy is required in release mode');
      }
    } else if (!isNonEmptyString(checkedBy)) {
      ctx.issue('sources', `${p}.checkedBy`, 'checkedBy must be a non-empty string or null');
    } else if (hasBracketToken(checkedBy)) {
      ctx.issue('sources', `${p}.checkedBy`, 'checkedBy contains a placeholder token');
    }
  });
}

function validateWaivers(data, ctx) {
  if (!isPlainObject(data)) {
    ctx.issue('structure', 'waivers', 'waivers.json must be an object with a "waivers" array');
    return;
  }
  if (data.schemaVersion !== 1) {
    ctx.issue('structure', 'waivers.schemaVersion', 'waivers.json schemaVersion must be 1');
  }
  if (!Array.isArray(data.waivers)) {
    ctx.issue('structure', 'waivers.waivers', 'waivers.waivers must be an array');
    return;
  }
  const seen = new Set();
  data.waivers.forEach((waiver, index) => {
    const p = `waivers.waivers[${index}]`;
    if (!isPlainObject(waiver)) {
      ctx.issue('structure', p, 'waiver entry must be an object');
      return;
    }
    if (!ALLOWED_WAIVER_IDS.includes(waiver.id)) {
      ctx.issue('waivers', `${p}.id`, `unknown waiver id "${String(waiver.id)}" (allowed: ${ALLOWED_WAIVER_IDS.join(', ')})`);
    } else {
      if (seen.has(waiver.id)) {
        ctx.issue('waivers', `${p}.id`, `duplicate waiver id "${waiver.id}"`);
      }
      seen.add(waiver.id);
      if (waiver.id === 'p1-cheque-six-fields') ctx.waivers.p1 = true;
      if (waiver.id === 'd5-text-only-audio') ctx.waivers.d5 = true;
    }
    if (!isNonEmptyString(waiver.recordedBy)) {
      ctx.issue('waivers', `${p}.recordedBy`, 'waiver requires recordedBy (the owner who signed off)');
    } else if (hasBracketToken(waiver.recordedBy)) {
      ctx.issue('waivers', `${p}.recordedBy`, 'waiver recordedBy contains a placeholder token');
    }
    if (!isNonEmptyString(waiver.recordedOn) || !isValidIsoDate(waiver.recordedOn)) {
      ctx.issue('waivers', `${p}.recordedOn`, 'waiver requires recordedOn as a valid ISO date');
    } else if (waiver.recordedOn > ctx.now) {
      ctx.issue('waivers', `${p}.recordedOn`, `waiver recordedOn ${waiver.recordedOn} is in the future relative to now ${ctx.now}`);
    }
    if (waiver.note !== undefined && typeof waiver.note !== 'string') {
      ctx.issue('structure', `${p}.note`, 'waiver note must be a string when present');
    }
  });
}

function validateChecklist(data, ctx) {
  if (!isPlainObject(data)) {
    ctx.issue('structure', 'checklist', 'checklist.json must be an object');
    return;
  }
  if (data.schemaVersion !== 1) {
    ctx.issue('structure', 'checklist.schemaVersion', 'checklist.json schemaVersion must be 1');
  }
  const idSet = new Set();

  if (!isPlainObject(data.realityCheck)) {
    ctx.issue('structure', 'checklist.realityCheck', 'realityCheck item is required');
  } else {
    const p = 'checklist.realityCheck';
    if (validateCommonItem(data.realityCheck, p, ctx, { idSet })) {
      checkLocalized(data.realityCheck.text, `${p}.text`, ctx, {
        requiredHindi: requiresHindi(data.realityCheck, ctx),
        label: 'realityCheck text',
      });
    }
  }

  const collections = [
    ['steps', 'step'],
    ['bagItems', 'bag item'],
    ['fees', 'fee row'],
    ['redFlags', 'red flag'],
    ['complaintLinks', 'complaint link'],
  ];
  for (const [key, label] of collections) {
    if (!Array.isArray(data[key])) {
      ctx.issue('structure', `checklist.${key}`, `checklist.${key} must be an array of ${label}s`);
    }
  }

  if (Array.isArray(data.steps)) {
    checkCount(ctx, data.steps, 'checklist.steps', LIMITS.checklist.stepsMin, LIMITS.checklist.stepsMax, 'steps');
    validateOrders(data.steps, 'checklist.steps', ctx, 'step');
    const phases = new Set();
    data.steps.forEach((step, index) => {
      const p = `checklist.steps[${index}]`;
      if (!validateCommonItem(step, p, ctx, { idSet })) return;
      const requiredHindi = requiresHindi(step, ctx);
      checkLocalized(step.title, `${p}.title`, ctx, { requiredHindi, label: 'step title' });
      checkLocalized(step.text, `${p}.text`, ctx, { requiredHindi, label: 'step text' });
      if (!CHECKLIST_SECTIONS.includes(step.section)) {
        ctx.issue('structure', `${p}.section`, `step section must be one of ${CHECKLIST_SECTIONS.join(', ')}`);
      } else {
        phases.add(step.section);
      }
      if (isPlainObject(step.text) && isNonEmptyString(step.text['en-IN'])) {
        const words = countWords(step.text['en-IN']);
        if (words > LIMITS.checklist.stepMaxWords) {
          ctx.issue('structure', `${p}.text.en-IN`, `step text is ${words} words (max ${LIMITS.checklist.stepMaxWords})`);
        }
      }
      if (requiredHindi && isPlainObject(step.text) && isNonEmptyString(step.text['hi-IN'])) {
        const words = countWords(step.text['hi-IN']);
        if (words > LIMITS.checklist.stepMaxWords) {
          ctx.issue('structure', `${p}.text.hi-IN`, `step text is ${words} words (max ${LIMITS.checklist.stepMaxWords})`);
        }
      }
    });
    if (data.steps.length > 0) {
      for (const phase of CHECKLIST_SECTIONS) {
        if (!phases.has(phase)) {
          ctx.issue('structure', 'checklist.steps', `steps must cover all three phases (missing "${phase}")`);
        }
      }
    }
  }

  if (Array.isArray(data.bagItems)) {
    checkCount(ctx, data.bagItems, 'checklist.bagItems', LIMITS.checklist.bagMin, LIMITS.checklist.bagMax, 'bag items');
    validateOrders(data.bagItems, 'checklist.bagItems', ctx, 'bag item');
    data.bagItems.forEach((item, index) => {
      const p = `checklist.bagItems[${index}]`;
      if (!validateCommonItem(item, p, ctx, { idSet })) return;
      checkLocalized(item.text, `${p}.text`, ctx, {
        requiredHindi: requiresHindi(item, ctx),
        label: 'bag item text',
      });
      if (!BAG_SECTIONS.includes(item.section)) {
        ctx.issue('structure', `${p}.section`, `bag item section must be "${BAG_SECTIONS[0]}"`);
      }
      if (!BAG_GROUPS.includes(item.group)) {
        ctx.issue('structure', `${p}.group`, `bag item group must be one of ${BAG_GROUPS.join(', ')}`);
      }
      if (!DOC_TAGS.includes(item.docTag)) {
        ctx.issue('structure', `${p}.docTag`, `docTag must be one of ${DOC_TAGS.join(', ')}`);
      }
    });
  }

  if (Array.isArray(data.fees)) {
    checkCount(ctx, data.fees, 'checklist.fees', LIMITS.checklist.feesMin, LIMITS.checklist.feesMax, 'fee rows');
    validateOrders(data.fees, 'checklist.fees', ctx, 'fee row');
    data.fees.forEach((fee, index) => {
      const p = `checklist.fees[${index}]`;
      if (!validateCommonItem(fee, p, ctx, { idSet })) return;
      const requiredHindi = requiresHindi(fee, ctx);
      checkLocalized(fee.amount, `${p}.amount`, ctx, { requiredHindi, label: 'fee amount' });
      checkLocalized(fee.text, `${p}.text`, ctx, { requiredHindi, label: 'fee rule text' });
      if (!FEE_KINDS.includes(fee.kind)) {
        ctx.issue('structure', `${p}.kind`, `fee kind must be one of ${FEE_KINDS.join(', ')}`);
      }
    });
  }

  if (Array.isArray(data.redFlags)) {
    checkCount(ctx, data.redFlags, 'checklist.redFlags', LIMITS.checklist.redFlagsMin, LIMITS.checklist.redFlagsMax, 'red flags');
    validateOrders(data.redFlags, 'checklist.redFlags', ctx, 'red flag');
    data.redFlags.forEach((flag, index) => {
      const p = `checklist.redFlags[${index}]`;
      if (!validateCommonItem(flag, p, ctx, { idSet })) return;
      checkLocalized(flag.text, `${p}.text`, ctx, {
        requiredHindi: requiresHindi(flag, ctx),
        label: 'red flag text',
      });
    });
  }

  if (Array.isArray(data.complaintLinks)) {
    checkCount(
      ctx,
      data.complaintLinks,
      'checklist.complaintLinks',
      LIMITS.checklist.complaintLinksMin,
      LIMITS.checklist.complaintLinksMax,
      'complaint links',
    );
    validateOrders(data.complaintLinks, 'checklist.complaintLinks', ctx, 'complaint link');
    data.complaintLinks.forEach((link, index) => {
      const p = `checklist.complaintLinks[${index}]`;
      if (!validateCommonItem(link, p, ctx, { idSet })) return;
      checkLocalized(link.text, `${p}.text`, ctx, {
        requiredHindi: requiresHindi(link, ctx),
        label: 'complaint link label',
      });
      const classified = classifyContentUrl(link.url);
      if (!classified.ok) {
        ctx.issue('sources', `${p}.url`, `complaint link URL rejected: ${classified.reason}`);
      } else if (ctx.mode === 'release' && !urlMatchesResolvedSource(link, link.url, ctx)) {
        ctx.issue('sources', `${p}.url`, 'complaint link URL must equal the URL of one of its source registry entries');
      }
    });
  }
}

function validateCheque(data, ctx) {
  const expectedFields = ctx.waivers.p1 ? P1_CHEQUE_FIELDS : ALL_CHEQUE_FIELDS;
  const fieldReviewers = new Map();

  if (!isPlainObject(data)) {
    ctx.issue('structure', 'cheque', 'cheque.json must be an object');
  } else {
    if (data.schemaVersion !== 1) {
      ctx.issue('structure', 'cheque.schemaVersion', 'cheque.json schemaVersion must be 1');
    }
    if (!Array.isArray(data.fields)) {
      ctx.issue('structure', 'cheque.fields', 'cheque.fields must be an array');
    } else {
      const actualIds = data.fields.map((field) => (isPlainObject(field) ? field.id : undefined));
      const idsMatch =
        actualIds.length === expectedFields.length &&
        expectedFields.every((id, index) => actualIds[index] === id);
      if (!idsMatch) {
        const waiverNote = ctx.waivers.p1 ? ' (P1 waiver: 6 fields)' : '';
        ctx.issue(
          'floors',
          'cheque.fields',
          `fields must be exactly [${expectedFields.join(', ')}] in order${waiverNote}; found [${actualIds.join(', ')}]`,
        );
      }
      const idSet = new Set();
      validateOrders(data.fields, 'cheque.fields', ctx, 'cheque field');
      data.fields.forEach((field, index) => {
        const p = `cheque.fields[${index}]`;
        if (!validateCommonItem(field, p, ctx, { idSet })) return;
        if (!ALL_CHEQUE_FIELDS.includes(field.id)) {
          ctx.issue('floors', `${p}.id`, `unknown cheque field id "${String(field.id)}"`);
        }
        const requiredHindi = requiresHindi(field, ctx);
        checkLocalized(field.name, `${p}.name`, ctx, { requiredHindi, label: 'field name' });
        checkLocalized(field.text, `${p}.text`, ctx, { requiredHindi, label: 'field tip' });
        checkLocalized(field.mistake, `${p}.mistake`, ctx, { requiredHindi, label: 'field common mistake' });
        if (isNonEmptyString(field.id) && isNonEmptyString(field.hiReviewedBy)) {
          fieldReviewers.set(field.id, field.hiReviewedBy.trim());
        }
        if (
          ctx.mode === 'release' &&
          (field.id === 'payee' || field.id === 'crossing') &&
          isPlainObject(field.text) &&
          typeof field.text['en-IN'] === 'string' &&
          !/or\s+bearer/i.test(field.text['en-IN'])
        ) {
          ctx.issue('floors', `${p}.text.en-IN`, `the ${field.id} tip must cover striking out "OR BEARER" where printed`);
        }
      });
    }
  }
  return { fieldReviewers, expectedFields };
}

function validateSchemes(data, ctx) {
  if (!isPlainObject(data)) {
    ctx.issue('structure', 'schemes', 'schemes.json must be an object');
    return;
  }
  if (data.schemaVersion !== 1) {
    ctx.issue('structure', 'schemes.schemaVersion', 'schemes.json schemaVersion must be 1');
  }
  if (!Array.isArray(data.schemes)) {
    ctx.issue('structure', 'schemes.schemes', 'schemes.schemes must be an array');
    return;
  }

  const ids = data.schemes.map((scheme) => (isPlainObject(scheme) ? scheme.id : undefined));
  const uniqueIds = new Set(ids);
  const idsExact =
    data.schemes.length === LIMITS.schemes.exactCount &&
    uniqueIds.size === LIMITS.schemes.exactCount &&
    APPROVED_SCHEME_IDS.every((id) => uniqueIds.has(id));
  if (!idsExact) {
    ctx.issue(
      'floors',
      'schemes.schemes',
      `schemes must be exactly the ${LIMITS.schemes.exactCount} approved ids [${APPROVED_SCHEME_IDS.join(', ')}]; found [${ids.join(', ')}]`,
    );
  }

  const idSet = new Set();
  data.schemes.forEach((scheme, index) => {
    const p = `schemes.schemes[${index}]`;
    if (!validateCommonItem(scheme, p, ctx, { idSet })) return;
    if (!APPROVED_SCHEME_IDS.includes(scheme.id)) {
      ctx.issue('floors', `${p}.id`, `scheme id "${String(scheme.id)}" is not an approved V1 pick`);
    }
    const requiredHindi = requiresHindi(scheme, ctx);
    for (const field of ['name', 'who', 'benefit', 'catch']) {
      checkLocalized(scheme[field], `${p}.${field}`, ctx, { requiredHindi, label: `scheme ${field}` });
    }

    const classified = classifyContentUrl(scheme.officialUrl);
    if (!classified.ok) {
      ctx.issue('sources', `${p}.officialUrl`, `officialUrl rejected: ${classified.reason}`);
    } else if (ctx.mode === 'release' && !urlMatchesResolvedSource(scheme, scheme.officialUrl, ctx)) {
      ctx.issue('sources', `${p}.officialUrl`, 'officialUrl must equal the URL of one of its source registry entries');
    }

    if (typeof scheme.hasOutsideCondition !== 'boolean') {
      ctx.issue('structure', `${p}.hasOutsideCondition`, 'hasOutsideCondition must be a boolean');
    }

    const fit = scheme.fit;
    if (!isPlainObject(fit)) {
      ctx.issue('structure', `${p}.fit`, 'fit must be an object with age, gender and status');
    } else {
      if (fit.age !== null) {
        if (!isPlainObject(fit.age)) {
          ctx.issue('structure', `${p}.fit.age`, 'fit.age must be null or { min, max }');
        } else {
          const { min, max } = fit.age;
          if (!Number.isInteger(min) || !Number.isInteger(max)) {
            ctx.issue('structure', `${p}.fit.age`, 'fit.age min and max must be integers');
          } else if (min < 5 || max > 120 || min > max) {
            ctx.issue('structure', `${p}.fit.age`, `fit.age bounds ${min}–${max} are invalid`);
          }
        }
      }
      if (!SCHEME_GENDERS.includes(fit.gender)) {
        ctx.issue('structure', `${p}.fit.gender`, `fit.gender must be one of ${SCHEME_GENDERS.join(', ')}`);
      }
      if (!Array.isArray(fit.status) || fit.status.length === 0) {
        ctx.issue('structure', `${p}.fit.status`, 'fit.status must be a non-empty array');
      } else {
        const statusSeen = new Set();
        for (const value of fit.status) {
          if (!SCHEME_STATUSES.includes(value)) {
            ctx.issue('structure', `${p}.fit.status`, `fit.status value "${String(value)}" is not allowed`);
          }
          if (statusSeen.has(value)) {
            ctx.issue('structure', `${p}.fit.status`, `fit.status contains duplicate "${value}"`);
          }
          statusSeen.add(value);
        }
        if (fit.status.length > 1 && (statusSeen.has('any') || statusSeen.has('unspecified'))) {
          ctx.issue('structure', `${p}.fit.status`, '"any" and "unspecified" must be the only status value');
        }
      }
    }
  });
}

function validateAudio(data, ctx, expectedFields, fieldReviewers) {
  if (!Array.isArray(data)) {
    ctx.issue('structure', 'audio', 'audio/manifest.json must be a top-level array of entries');
    return;
  }
  const activeFields = ctx.waivers.p1 ? P1_CHEQUE_FIELDS : ALL_CHEQUE_FIELDS;
  const expectedEntries = ctx.waivers.d5 ? 0 : activeFields.length * 2;
  if (data.length !== expectedEntries) {
    let detail = `expected ${expectedEntries} audio entries`;
    if (ctx.waivers.d5) detail += ' (D5 text-only waiver requires an empty manifest)';
    else if (ctx.waivers.p1) detail += ' (P1 waiver: 6 fields × 2 languages)';
    else if (!ctx.waivers.p1) detail += ' (8 fields × 2 languages)';
    ctx.issue('audio', 'audio', `${detail}; found ${data.length}`);
  }

  const seenPairs = new Set();
  const seenSrc = new Set();
  const countedAssetKeys = new Set();
  const entries = [];
  let totalBytes = 0;
  let actualTotalBytes = 0;

  data.forEach((entry, index) => {
    const p = `audio[${index}]`;
    if (!isPlainObject(entry)) {
      ctx.issue('structure', p, 'audio entry must be an object');
      return;
    }
    const validField = isNonEmptyString(entry.fieldId) && activeFields.includes(entry.fieldId);
    if (!validField) {
      ctx.issue('audio', `${p}.fieldId`, `fieldId "${String(entry.fieldId)}" is not an active cheque field`);
    }
    if (!AUDIO_LANGS.includes(entry.lang)) {
      ctx.issue('audio', `${p}.lang`, `lang must be one of ${AUDIO_LANGS.join(', ')}`);
    }
    if (validField && AUDIO_LANGS.includes(entry.lang)) {
      const pair = `${entry.fieldId}:${entry.lang}`;
      if (seenPairs.has(pair)) {
        ctx.issue('audio', `${p}`, `duplicate audio entry for ${pair}`);
      }
      seenPairs.add(pair);
    }

    const validSrc = typeof entry.src === 'string' && isValidAudioSrc(entry.src);
    if (!isNonEmptyString(entry.src)) {
      ctx.issue('audio', `${p}.src`, 'src must be a same-origin /audio/ path');
    } else if (!validSrc) {
      ctx.issue('audio', `${p}.src`, `src must match /audio/<name>.mp3 or .opus, got "${entry.src}"`);
    } else {
      const srcKey = entry.src.toLowerCase();
      if (seenSrc.has(srcKey)) {
        ctx.issue('audio', `${p}.src`, `duplicate audio src "${entry.src}"`);
      } else {
        seenSrc.add(srcKey);
      }
    }

    const invalid = [];
    const checkOptionalString = (name) => {
      const value = entry[name];
      if (value === null || value === undefined) {
        if (ctx.mode === 'release') invalid.push(name);
        return;
      }
      if (!isNonEmptyString(value)) {
        invalid.push(name);
      }
    };
    const scriptHash = entry.scriptHash;
    if (scriptHash === null || scriptHash === undefined) {
      if (ctx.mode === 'release') invalid.push('scriptHash');
    } else if (!isValidScriptHash(scriptHash)) {
      ctx.issue(
        'audio',
        `${p}.scriptHash`,
        'scriptHash must be a 64-character lowercase SHA-256 hex digest (SHA-256 of the approved script text)',
      );
    }
    checkOptionalString('qaBy');
    checkOptionalString('licence');

    const qaOn = entry.qaOn;
    if (qaOn === null || qaOn === undefined) {
      if (ctx.mode === 'release') invalid.push('qaOn');
    } else if (!isValidIsoDate(qaOn)) {
      invalid.push('qaOn');
    } else if (qaOn > ctx.now) {
      ctx.issue('audio', `${p}.qaOn`, `qaOn ${qaOn} is in the future relative to now ${ctx.now}`);
    }

    const durationOk = typeof entry.durationSec === 'number' && Number.isFinite(entry.durationSec) && entry.durationSec > 0 && entry.durationSec <= LIMITS.audio.maxDurationSec;
    if (entry.durationSec === null || entry.durationSec === undefined) {
      if (ctx.mode === 'release') invalid.push('durationSec');
    } else if (!durationOk) {
      invalid.push('durationSec');
    }

    const sizeOk = Number.isInteger(entry.sizeBytes) && entry.sizeBytes > 0;
    if (entry.sizeBytes === null || entry.sizeBytes === undefined) {
      if (ctx.mode === 'release') invalid.push('sizeBytes');
    } else if (!sizeOk) {
      invalid.push('sizeBytes');
    } else if (ctx.mode === 'release') {
      totalBytes += entry.sizeBytes;
    }

    if (invalid.length > 0) {
      ctx.issue('audio', p, `missing or invalid audio metadata: ${[...new Set(invalid)].join(', ')}`);
    }

    if (ctx.mode === 'release' && validSrc) {
      const inspection = inspectAudioAsset({ entry, publicRoot: ctx.publicRoot });
      for (const issue of inspection.issues) {
        const issuePath = issue.field === 'sizeBytes' ? `${p}.sizeBytes` : `${p}.src`;
        ctx.issue('audio', issuePath, issue.message);
      }
      if (inspection.size !== null) {
        const srcKey = entry.src.toLowerCase();
        if (!countedAssetKeys.has(srcKey)) {
          countedAssetKeys.add(srcKey);
          actualTotalBytes += inspection.size;
        }
      }
    }

    if (ctx.mode === 'release' && entry.lang === 'hi' && isNonEmptyString(entry.qaBy) && validField) {
      const reviewer = fieldReviewers.get(entry.fieldId);
      if (reviewer && reviewer !== entry.qaBy.trim()) {
        ctx.issue('audio', `${p}.qaBy`, `Hinglish audio qaBy must be the field's hiReviewedBy ("${reviewer}")`);
      }
    }
    entries.push(entry);
  });

  if (ctx.mode === 'release' && !ctx.waivers.d5) {
    for (const fieldId of activeFields) {
      for (const lang of AUDIO_LANGS) {
        if (!seenPairs.has(`${fieldId}:${lang}`)) {
          ctx.issue('audio', 'audio', `missing audio entry for ${fieldId} (${lang})`);
        }
      }
    }
    if (totalBytes > LIMITS.audio.maxTotalBytes) {
      ctx.issue(
        'audio',
        'audio',
        `total audio size ${totalBytes} bytes exceeds 3 MB (${LIMITS.audio.maxTotalBytes} bytes)`,
      );
    }
    if (actualTotalBytes > LIMITS.audio.maxTotalBytes) {
      ctx.issue(
        'audio',
        'audio',
        `total actual audio size ${actualTotalBytes} bytes exceeds 3 MB (${LIMITS.audio.maxTotalBytes} bytes)`,
      );
    }
  }
  return entries;
}

function walkJson(value, p, visit) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkJson(item, `${p}[${index}]`, visit));
  } else if (isPlainObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      visit(key, item, p ? `${p}.${key}` : key);
      walkJson(item, p ? `${p}.${key}` : key, visit);
    }
  }
}

function scanShippedStrings(entries, ctx) {
  // entries: [fileLabel, parsedData][]
  for (const [label, data] of entries) {
    walkJson(data, label, (key, value, valuePath) => {
      if (typeof value !== 'string') return;
      // Item status is validated by the status/audio/waiver rules; in release
      // an "unverified" status is already reported there and should not be
      // double-counted as a shipped string.
      if (key === 'status' && (value === 'unverified' || value === 'verified')) return;
      if (BRACKET_TOKEN.test(value)) {
        ctx.issue('strings', valuePath, 'bracketed placeholder token found in ship content');
      }
      const banned = value.match(BANNED_SHIPPED_STRING);
      if (banned) {
        ctx.issue('strings', valuePath, `banned shipped string "${banned[0]}" found`);
      }
      const claim = value.match(TRUST_CLAIM);
      if (claim) {
        ctx.issue('claims', valuePath, `banned trust claim "${claim[0]}" found`);
      }
    });
  }
}

function scanVerdictWording(entries, ctx) {
  for (const [label, data] of entries) {
    walkJson(data, label, (key, value, valuePath) => {
      const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!VERDICT_KEYS.has(normalized)) return;
      const strings = [];
      if (typeof value === 'string') strings.push(value);
      else if (isPlainObject(value)) {
        for (const locale of LOCALES) {
          if (typeof value[locale] === 'string') strings.push(value[locale]);
        }
      }
      for (const text of strings) {
        const match = text.match(VERDICT_WORD);
        if (match) {
          ctx.issue(
            'claims',
            `${valuePath}`,
            `verdict wording "${match[0]}" is not allowed in structured heading/label fields`,
          );
        }
      }
    });
  }
}

function scanUserDataKeys(entries, ctx) {
  for (const [label, data] of entries) {
    walkJson(data, label, (key, _value, valuePath) => {
      const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (USER_DATA_KEYS.has(normalized)) {
        ctx.issue('privacy', valuePath, `key "${key}" looks like user data or a runtime API field; content must not carry user data`);
      }
    });
  }
}

export function validateContent({ root, mode = 'release', now, publicRoot, assetsRoot } = {}) {
  if (mode !== 'draft' && mode !== 'release') {
    throw new Error(`mode must be "draft" or "release": ${mode}`);
  }
  const resolvedNow = resolveNow(now);
  if (!root) throw new Error('root is required');
  const resolvedRoot = path.resolve(root);
  const publicRootOption = publicRoot ?? assetsRoot;
  if (
    publicRootOption !== undefined &&
    publicRootOption !== null &&
    (typeof publicRootOption !== 'string' || publicRootOption.trim() === '')
  ) {
    throw new Error('publicRoot/assetsRoot must be a non-empty directory path');
  }
  const resolvedPublicRoot = publicRootOption
    ? path.resolve(publicRootOption)
    : defaultPublicRoot(resolvedRoot);

  const issues = [];
  const ctx = {
    mode,
    now: resolvedNow,
    root: resolvedRoot,
    publicRoot: resolvedPublicRoot,
    issue(category, issuePath, message) {
      issues.push({ category, path: issuePath, message });
    },
    sourceIds: new Set(),
    sourceMap: new Map(),
    waivers: { p1: false, d5: false },
  };

  const fileSpecs = {
    sources: ['sources.json'],
    waivers: ['waivers.json'],
    checklist: ['checklist.json'],
    cheque: ['cheque.json'],
    schemes: ['schemes.json'],
    audio: ['audio', 'manifest.json'],
  };
  const data = {};
  const loadedEntries = [];
  for (const [key, parts] of Object.entries(fileSpecs)) {
    const filePath = path.join(resolvedRoot, ...parts);
    const relative = path.relative(resolvedRoot, filePath).replace(/\\/g, '/');
    if (!fs.existsSync(filePath)) {
      ctx.issue('files', key, `missing file: ${relative}`);
      continue;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      data[key] = parsed;
      loadedEntries.push([key, parsed, relative]);
    } catch (error) {
      ctx.issue('files', key, `malformed JSON in ${relative}: ${error.message}`);
    }
  }

  if (data.waivers !== undefined) validateWaivers(data.waivers, ctx);
  if (data.sources !== undefined) validateSources(data.sources, ctx);
  if (data.checklist !== undefined) validateChecklist(data.checklist, ctx);
  let expectedFields = ctx.waivers.p1 ? P1_CHEQUE_FIELDS : ALL_CHEQUE_FIELDS;
  let fieldReviewers = new Map();
  if (data.cheque !== undefined) {
    const chequeResult = validateCheque(data.cheque, ctx);
    expectedFields = chequeResult.expectedFields;
    fieldReviewers = chequeResult.fieldReviewers;
  }
  if (data.schemes !== undefined) validateSchemes(data.schemes, ctx);
  if (data.audio !== undefined) {
    validateAudio(data.audio, ctx, expectedFields, fieldReviewers);
  }

  // Privacy-key and verdict checks apply to parsed data in both modes.
  const scanEntries = loadedEntries.map(([key, parsed]) => [key, parsed]);
  scanUserDataKeys(scanEntries, ctx);
  if (mode === 'release') {
    scanShippedStrings(scanEntries, ctx);
    scanVerdictWording(scanEntries, ctx);
  }

  const summary = {};
  for (const issue of issues) {
    summary[issue.category] = (summary[issue.category] ?? 0) + 1;
  }

  return {
    ok: issues.length === 0,
    mode,
    root: resolvedRoot,
    publicRoot: resolvedPublicRoot,
    now: resolvedNow,
    issues,
    summary,
    waivers: { ...ctx.waivers },
  };
}

export function formatReport(result) {
  const lines = [];
  lines.push(`Content validation — mode: ${result.mode}, root: ${result.root}, now: ${result.now}`);
  if (result.waivers.p1) lines.push('Recorded waiver: p1-cheque-six-fields (6 cheque fields, 12 audio entries)');
  if (result.waivers.d5) lines.push('Recorded waiver: d5-text-only-audio (empty audio manifest expected)');
  if (result.ok) {
    lines.push('PASS: all content checks passed.');
    return lines.join('\n');
  }
  const categories = Object.keys(result.summary);
  lines.push(`FAIL: ${result.issues.length} issue(s) across ${categories.length} categor${categories.length === 1 ? 'y' : 'ies'}.`);
  const ordered = [
    ...CATEGORY_ORDER.filter((category) => result.summary[category]),
    ...categories.filter((category) => !CATEGORY_ORDER.includes(category)),
  ];
  for (const category of ordered) {
    const categoryIssues = result.issues.filter((issue) => issue.category === category);
    lines.push('');
    lines.push(`[${category}] ${categoryIssues.length} issue(s)`);
    for (const issue of categoryIssues) {
      lines.push(`  - ${issue.path}: ${issue.message}`);
    }
  }
  return lines.join('\n');
}

function parseCliArgs(argv) {
  const options = {
    mode: 'release',
    root: null,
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
    if (!['--mode', '--root', '--now', '--public-root', '--assets-root'].includes(name)) {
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
    if (name === '--mode') options.mode = value;
    else if (name === '--root') options.root = value;
    else if (name === '--now') options.now = value;
    else if (name === '--public-root') options.publicRoot = value;
    else if (name === '--assets-root') options.assetsRoot = value;
  }
  if (options.mode !== 'draft' && options.mode !== 'release') {
    throw new Error(`--mode must be "draft" or "release" (got "${options.mode}")`);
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
    console.error(`validate-content: ${error.message}`);
    console.error('Usage: node scripts/validate-content.mjs [--mode=draft|release] [--root=DIR] [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]');
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log('Usage: node scripts/validate-content.mjs [--mode=draft|release] [--root=DIR] [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]');
    console.log('  --mode         "draft" (structural, allows unverified drafts) or "release" (ship gate, default)');
    console.log('  --root         content directory to validate (default: <repo>/content)');
    console.log('  --public-root  static asset root for release audio checks (default: sibling public/ next to --root)');
    console.log('  --assets-root  alias for --public-root');
    console.log('  --now          ISO date used for recheckBy/freshness checks (default: today, UTC)');
    return;
  }
  const root = options.root ? path.resolve(process.cwd(), options.root) : path.join(projectRoot, 'content');
  const publicRootOption = options.publicRoot ?? options.assetsRoot;
  const publicRoot = publicRootOption
    ? path.resolve(process.cwd(), publicRootOption)
    : undefined;
  let result;
  try {
    result = validateContent({ root, mode: options.mode, now: options.now ?? undefined, publicRoot });
  } catch (error) {
    console.error(`validate-content: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  console.log(formatReport(result));
  process.exitCode = result.ok ? 0 : 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
