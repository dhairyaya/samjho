#!/usr/bin/env node
// Built-bundle scan for Samjho.
//
// Fails if built static output (dist/) contains forbidden content markers,
// test-fixture markers, or strings that only exist in draft/uncompiled
// content. Runs as `postbuild` and is also exported for unit tests.
//
// CLI:
//   node scripts/scan-dist.mjs [--dist=DIR] [--content=DIR] [--generated=FILE]
// Exit codes: 0 clean, 1 issues or missing input, 2 usage error.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export class DistScanError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DistScanError';
  }
}

const SCAN_EXTENSIONS = /\.(html|js|css|json|txt|webmanifest|xml|svg)$/i;
const AUDIO_EXTENSIONS = /\.(mp3|opus)$/i;
const AUDIO_ASSET_PATH = /(?:^|[\\/])audio[\\/]/i;
const FIXTURE_AUDIO_FILENAME = /(?:^|[\\/])fixture-[^\\/]+\.(?:mp3|opus)$/i;
const BINARY_FIXTURE_MARKERS = [
  { name: 'fixture-audio-sentinel', pattern: /SAMJHO-FIXTURE-AUDIO-TEST-ONLY/ },
  { name: 'fixture-audio-dir', pattern: /tests[\\/]fixtures[\\/]public[\\/]audio/i },
];

const FORBIDDEN_MARKERS = [
  { name: 'status:unverified', pattern: /["']status["']\s*:\s*["']unverified["']/i },
  { name: 'UNVERIFIED', pattern: /UNVERIFIED/i },
  { name: 'TODO', pattern: /\bTODO\b/i },
  { name: 'TBD', pattern: /\bTBD\b/i },
  { name: 'lorem', pattern: /\blorem\b/i },
  { name: 'placeholder', pattern: /placeholder/i },
  { name: 'coming soon', pattern: /coming\s+soon/i },
  { name: 'fixture-verifier', pattern: /Fixture\s+Verifier\s+\(test only\)/i },
  { name: 'fixture-reviewer', pattern: /Fixture\s+Reviewer\s+\(test only\)/i },
  { name: 'fixture-qa', pattern: /Fixture\s+Owner\s+QA\s+\(test only\)/i },
  { name: 'fixture-url', pattern: /fixture-test-page/i },
  { name: 'fixture-dir', pattern: /tests[\\/]fixtures[\\/]content-(?:verified|mixed)/i },
  { name: 'fixture-hindi-sentinel', pattern: /SYNTHETIC-HINDI-FIXTURE-NOT-FOR-PRODUCTION/ },
  { name: 'fixture-mixed-sentinel', pattern: /MIXED-DROP-CONTENT-SENTINEL/ },
  { name: 'fixture-audio-sentinel', pattern: /SAMJHO-FIXTURE-AUDIO-TEST-ONLY/ },
];

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new DistScanError(`malformed JSON in ${filePath}: ${error.message}`);
  }
}

function walkFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, files);
    else files.push(full);
  }
  return files;
}

function collectStringValues(value, out) {
  if (typeof value === 'string') {
    if (value.length > 0) out.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collectStringValues(entry, out);
    return;
  }
  if (value && typeof value === 'object') {
    for (const entry of Object.values(value)) collectStringValues(entry, out);
  }
}

function addCandidate(set, value, minLength = 10) {
  if (typeof value !== 'string') return;
  const trimmed = value.trim();
  if (trimmed.length < minLength) return;
  set.add(value);
}

function addLocalized(set, value, minLength = 8) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  for (const locale of ['en-IN', 'hi-IN']) addCandidate(set, value[locale], minLength);
}

function collectContentCandidates(contentRoot) {
  const candidates = new Set();
  const read = (relative) => {
    const parsed = readJsonIfExists(path.join(contentRoot, relative));
    return parsed;
  };

  const sources = read('sources.json');
  if (sources && Array.isArray(sources.sources)) {
    for (const source of sources.sources) {
      if (!source || typeof source !== 'object') continue;
      addCandidate(candidates, source.id, 6);
      addCandidate(candidates, source.title, 10);
      addCandidate(candidates, source.publisher, 10);
      addCandidate(candidates, source.url, 12);
    }
  }

  const checklist = read('checklist.json');
  if (checklist && typeof checklist === 'object') {
    const addItem = (item, fields) => {
      if (!item || typeof item !== 'object') return;
      addCandidate(candidates, item.id, 6);
      for (const field of fields) addLocalized(candidates, item[field]);
      for (const urlKey of ['url']) addCandidate(candidates, item[urlKey], 12);
    };
    addItem(checklist.realityCheck, ['text']);
    for (const key of ['steps', 'bagItems', 'fees', 'redFlags', 'complaintLinks']) {
      if (!Array.isArray(checklist[key])) continue;
      for (const item of checklist[key]) {
        const fields =
          key === 'steps'
            ? ['title', 'text']
            : key === 'fees'
              ? ['amount', 'text']
              : ['text'];
        addItem(item, fields);
      }
    }
  }

  const cheque = read('cheque.json');
  if (cheque && Array.isArray(cheque.fields)) {
    for (const field of cheque.fields) {
      if (!field || typeof field !== 'object') continue;
      addCandidate(candidates, field.id, 6);
      addLocalized(candidates, field.name);
      addLocalized(candidates, field.text);
      addLocalized(candidates, field.mistake);
    }
  }

  const schemes = read('schemes.json');
  if (schemes && Array.isArray(schemes.schemes)) {
    for (const scheme of schemes.schemes) {
      if (!scheme || typeof scheme !== 'object') continue;
      addCandidate(candidates, scheme.id, 1);
      for (const key of ['name', 'who', 'benefit', 'catch']) {
        addLocalized(candidates, scheme[key]);
      }
      addCandidate(candidates, scheme.officialUrl, 12);
    }
  }

  const manifest = read(path.join('audio', 'manifest.json'));
  if (Array.isArray(manifest)) {
    for (const entry of manifest) {
      if (!entry || typeof entry !== 'object') continue;
      addCandidate(candidates, entry.fieldId, 6);
      addCandidate(candidates, entry.src, 10);
      addCandidate(candidates, entry.qaBy, 10);
      addCandidate(candidates, entry.licence, 10);
    }
  }

  return candidates;
}

const DEFAULT_FIXTURE_ROOTS = ['content-verified', 'content-mixed'].map((name) =>
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'tests', 'fixtures', name),
);

function collectFixtureCandidates(excluded) {
  const candidates = new Set();
  for (const fixtureRoot of DEFAULT_FIXTURE_ROOTS) {
    if (!fs.existsSync(fixtureRoot) || !fs.statSync(fixtureRoot).isDirectory()) continue;
    for (const candidate of collectContentCandidates(fixtureRoot)) {
      if (!excluded.has(candidate)) candidates.add(candidate);
    }
  }
  return candidates;
}

function isCoveredByCompiled(candidate, compiledStrings, compiledUrlPrefixes) {
  if (compiledStrings.has(candidate)) return true;
  if (candidate.startsWith('https://')) {
    for (const compiled of compiledUrlPrefixes) {
      if (compiled.startsWith(candidate)) return true;
    }
  }
  return false;
}

export function scanDist({ distDir, contentRoot, generatedPath } = {}) {
  if (!distDir) throw new DistScanError('dist directory is required');
  const resolvedDist = path.resolve(distDir);
  if (!fs.existsSync(resolvedDist) || !fs.statSync(resolvedDist).isDirectory()) {
    throw new DistScanError(`dist directory not found: ${resolvedDist}`);
  }

  const compiled = generatedPath ? readJsonIfExists(path.resolve(generatedPath)) : null;
  if (generatedPath && compiled === null && !fs.existsSync(path.resolve(generatedPath))) {
    throw new DistScanError(`missing generated content file: ${generatedPath}`);
  }
  const compiledStrings = new Set();
  collectStringValues(compiled, compiledStrings);
  const compiledUrlPrefixes = [...compiledStrings].filter((value) => value.startsWith('https://'));

  let candidates = new Set();
  if (contentRoot) {
    const resolvedContent = path.resolve(contentRoot);
    if (!fs.existsSync(resolvedContent) || !fs.statSync(resolvedContent).isDirectory()) {
      throw new DistScanError(`content directory not found: ${resolvedContent}`);
    }
    candidates = collectContentCandidates(resolvedContent);
  }
  const excludedCandidates = new Set([...candidates, ...compiledStrings]);
  const fixtureCandidates = collectFixtureCandidates(excludedCandidates);

  const allFiles = walkFiles(resolvedDist);
  const files = allFiles.filter((file) => SCAN_EXTENSIONS.test(file));
  const audioFiles = allFiles.filter((file) => {
    if (SCAN_EXTENSIONS.test(file)) return false;
    const relative = path.relative(resolvedDist, file).replace(/\\/g, '/');
    return AUDIO_EXTENSIONS.test(file) || AUDIO_ASSET_PATH.test(relative);
  });
  if (files.length === 0 && audioFiles.length === 0) {
    throw new DistScanError(`no scanable files found in ${resolvedDist}`);
  }

  const issues = [];
  const recorded = new Set();
  const addIssue = (file, kind, message) => {
    const key = `${file}|${kind}|${message}`;
    if (recorded.has(key)) return;
    recorded.add(key);
    issues.push({ file: path.relative(resolvedDist, file).replace(/\\/g, '/'), kind, message });
  };

  for (const file of files) {
    const contents = fs.readFileSync(file, 'utf8');
    for (const marker of FORBIDDEN_MARKERS) {
      if (marker.pattern.test(contents)) {
        addIssue(file, 'forbidden', `contains forbidden marker ${marker.name}`);
      }
    }
    for (const candidate of candidates) {
      if (isCoveredByCompiled(candidate, compiledStrings, compiledUrlPrefixes)) continue;
      if (contents.includes(candidate)) {
        const preview =
          candidate.length > 80 ? `${candidate.slice(0, 77)}...` : candidate;
        addIssue(
          file,
          'draft-leak',
          `contains content not cleared by the compiler: ${JSON.stringify(preview)}`,
        );
      }
    }
    for (const candidate of fixtureCandidates) {
      if (contents.includes(candidate)) {
        const preview =
          candidate.length > 80 ? `${candidate.slice(0, 77)}...` : candidate;
        addIssue(
          file,
          'fixture-leak',
          `contains test fixture content: ${JSON.stringify(preview)}`,
        );
      }
    }
  }

  // Audio clips are binary, so scan them as latin1 text for fixture sentinels,
  // fixture paths/names and uncompiled content references.
  for (const file of audioFiles) {
    const relative = path.relative(resolvedDist, file).replace(/\\/g, '/');
    if (FIXTURE_AUDIO_FILENAME.test(relative)) {
      addIssue(file, 'fixture-leak', `test fixture audio file must not ship: ${relative}`);
    }
    const contents = fs.readFileSync(file).toString('latin1');
    for (const marker of BINARY_FIXTURE_MARKERS) {
      if (marker.pattern.test(contents)) {
        addIssue(
          file,
          'fixture-leak',
          `contains test fixture audio marker ${marker.name}`,
        );
      }
    }
    for (const candidate of candidates) {
      if (isCoveredByCompiled(candidate, compiledStrings, compiledUrlPrefixes)) continue;
      if (contents.includes(candidate)) {
        const preview =
          candidate.length > 80 ? `${candidate.slice(0, 77)}...` : candidate;
        addIssue(
          file,
          'draft-leak',
          `contains content not cleared by the compiler: ${JSON.stringify(preview)}`,
        );
      }
    }
    for (const candidate of fixtureCandidates) {
      if (contents.includes(candidate)) {
        const preview =
          candidate.length > 80 ? `${candidate.slice(0, 77)}...` : candidate;
        addIssue(
          file,
          'fixture-leak',
          `contains test fixture content: ${JSON.stringify(preview)}`,
        );
      }
    }
  }

  return {
    ok: issues.length === 0,
    dist: resolvedDist,
    scannedFiles: files.length + audioFiles.length,
    candidateCount: candidates.size + fixtureCandidates.size,
    issues,
  };
}

export function formatScanReport(result) {
  const lines = [];
  lines.push(`Dist scan — ${result.scannedFiles} file(s) in ${result.dist}`);
  if (result.ok) {
    lines.push('PASS: no forbidden markers, fixture data or uncompiled content found.');
    return lines.join('\n');
  }
  lines.push(`FAIL: ${result.issues.length} issue(s) found.`);
  for (const issue of result.issues) {
    lines.push(`  - ${issue.file}: ${issue.message}`);
  }
  return lines.join('\n');
}

function parseCliArgs(argv) {
  const options = { dist: null, content: null, generated: null, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    const eq = arg.indexOf('=');
    const name = eq >= 0 ? arg.slice(0, eq) : arg;
    if (!['--dist', '--content', '--generated'].includes(name)) {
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
    if (name === '--dist') options.dist = value;
    else if (name === '--content') options.content = value;
    else if (name === '--generated') options.generated = value;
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
    console.error(`scan-dist: ${error.message}`);
    console.error('Usage: node scripts/scan-dist.mjs [--dist=DIR] [--content=DIR] [--generated=FILE]');
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log('Usage: node scripts/scan-dist.mjs [--dist=DIR] [--content=DIR] [--generated=FILE]');
    console.log('  --dist       built output directory (default: <repo>/dist)');
    console.log('  --content    raw content directory (default: <repo>/content)');
    console.log('  --generated  compiled content JSON (default: <repo>/src/generated/content.json)');
    return;
  }
  const distDir = options.dist ? path.resolve(process.cwd(), options.dist) : path.join(projectRoot, 'dist');
  const contentRoot = options.content
    ? path.resolve(process.cwd(), options.content)
    : path.join(projectRoot, 'content');
  const generatedPath = options.generated
    ? path.resolve(process.cwd(), options.generated)
    : path.join(projectRoot, 'src', 'generated', 'content.json');

  try {
    const result = scanDist({ distDir, contentRoot, generatedPath });
    console.log(formatScanReport(result));
    process.exitCode = result.ok ? 0 : 1;
  } catch (error) {
    console.error(`scan-dist: ${error.message}`);
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
