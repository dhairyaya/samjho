#!/usr/bin/env node
// Standalone audio manifest + static-clip validator for Samjho.
//
// Runs the content validator and reports only audio-related issues: the
// `content/audio/manifest.json` schema, its recorded P1/D5 waiver context, the
// per-clip metadata/QA fields, and in release mode the dropped-in `.mp3` /
// `.opus` files under the static asset root (default: sibling `public/` next
// to the content root). Other feature content is ignored, so H-03 can check
// audio drop-ins before H-01/H-02 content verification is complete.
//
// CLI:
//   node scripts/validate-audio.mjs [--mode=draft|release] [--root=DIR]
//        [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]
// Exit codes: 0 pass, 1 validation issues, 2 usage error.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent, formatReport, isValidIsoDate } from './validate-content.mjs';

export function isAudioRelatedIssue(issue) {
  if (issue.category === 'audio' || issue.category === 'waivers') return true;
  const issuePath = typeof issue.path === 'string' ? issue.path : '';
  return (
    issuePath === 'audio' ||
    issuePath.startsWith('audio[') ||
    issuePath.startsWith('audio.') ||
    issuePath.startsWith('audio/')
  );
}

export function validateAudioContent({ root, mode = 'release', now, publicRoot, assetsRoot } = {}) {
  const result = validateContent({ root, mode, now, publicRoot, assetsRoot });
  const issues = result.issues.filter(isAudioRelatedIssue);
  const summary = {};
  for (const issue of issues) {
    summary[issue.category] = (summary[issue.category] ?? 0) + 1;
  }
  return {
    ...result,
    ok: issues.length === 0,
    issues,
    summary,
    audioOnly: true,
  };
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

function usage() {
  return 'Usage: node scripts/validate-audio.mjs [--mode=draft|release] [--root=DIR] [--public-root=DIR|--assets-root=DIR] [--now=YYYY-MM-DD]';
}

function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const projectRoot = path.resolve(scriptDir, '..');
  let options;
  try {
    options = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`validate-audio: ${error.message}`);
    console.error(usage());
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log(usage());
    console.log('  --mode         "draft" (schema only, null metadata allowed) or "release" (default; clips required)');
    console.log('  --root         content directory holding audio/manifest.json (default: <repo>/content)');
    console.log('  --public-root  static asset root for release audio checks (default: sibling public/ next to --root)');
    console.log('  --assets-root  alias for --public-root');
    console.log('  --now          ISO date used for QA/freshness checks (default: today, UTC)');
    return;
  }
  const root = options.root ? path.resolve(process.cwd(), options.root) : path.join(projectRoot, 'content');
  const publicRootOption = options.publicRoot ?? options.assetsRoot;
  const publicRoot = publicRootOption
    ? path.resolve(process.cwd(), publicRootOption)
    : undefined;
  let result;
  try {
    result = validateAudioContent({
      root,
      mode: options.mode,
      now: options.now ?? undefined,
      publicRoot,
    });
  } catch (error) {
    console.error(`validate-audio: ${error.message}`);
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
