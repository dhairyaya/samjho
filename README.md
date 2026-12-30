1. Unzip into your empty project folder (inside WSL2), then run: git init
2. Install Node.js and OpenCode V2 (https://opencode.ai/docs).
3. Run `opencode`, use /connect to add your API keys, /models to pick a model.
4. Run once: npm i -D @playwright/test && npx playwright install --with-deps
5. Say: "My app idea is ... Start with the griller."
Note: .opencode is a hidden folder (ls -a shows it).

## Project scripts

Stack: Next.js (static export) + TypeScript + Tailwind CSS. The production build is plain static files in `dist/`; there is no server runtime at deploy time.

```bash
npm install

# Local development preview (tooling only)
npm run dev

# Compile verified-only content into src/generated/content.json (auto-runs before dev/build)
npm run compile:content

# Validate only the audio manifest + dropped-in release clips under public/audio/
npm run validate:audio

# Static production build into dist/ (prebuild compiles content, postbuild scans dist)
npm run build

# Scan built dist/ for unverified/draft/fixture content (also runs as postbuild)
npm run scan:dist

# Serve the built dist/ locally at http://localhost:4173
npm run preview

# Unit/scaffold tests (Node built-in test runner)
npm test

# Build, then run the Playwright smoke test
# (one-time browser install if missing: npx playwright install chromium)
npm run test:e2e
```

Project layout:

- `src/app/` — Next.js App Router: `/` (Home), `/checklist`, `/cheque`, `/schemes`, `/about`, custom `not-found.tsx` (404 → Home), active Margin light tokens (`tokens.css`) and self-hosted `@font-face` rules (`fonts.css`)
- `src/config/brand.json` — single brand config source (name, Devanagari name, short/manifest name, tagline)
- `src/components/` — shared UI: global shell (skip link, header/wordmark, primary nav, banner region, footer), hidden-feature notice, feature gate and gated language toggle
- `src/i18n/` — locale model (`en-IN` default, `hi-IN` gated), English/Hindi dictionaries, `samjho:lang` storage and pre-paint boot script, review-gate helpers and provider
- `src/lib/availability.ts` - feature availability seam consumed by the feature gate (delegates to the verified content selectors and fails closed)
- `src/lib/freshness.ts` - pure date helpers (UTC calendar-day comparison; an item is fresh through `recheckBy` and expired the next day)
- `src/lib/featureAvailability.ts` - pure launch-floor and runtime freshness selectors, P1/D5 waiver handling, audio coverage checks, retained source footers and neutral hidden-state notice data
- `src/lib/compiledContent.ts` - typed accessors for build-time compiled, verified-only content
- `src/lib/contentGuard.ts` and `src/components/VerifiedOnly.tsx` — runtime verified-record guard and render component for future feature views
- `src/generated/content.json` — generated, gitignored compiled content (recreated by prebuild)
- `src/lib/audioStop.ts` — stub audio-stop event hook called before a language swap (wired to the cheque audio player in a later task)
- `public/` — static assets (includes the empty `public/audio/` drop-in root for H-03 clips)
- `public/fonts/` — self-hosted Newsreader 600 + Noto Serif Devanagari 600 woff2 subsets (77,752 bytes total), OFL 1.1 licences and `CREDITS.md`
- `content/` — static JSON content: source registry, checklist, cheque fields, scheme cards and audio manifest (currently all-unverified drafts)
- `scripts/validate-content.mjs` — content schema/source/audio validator CLI (draft and release modes)
- `scripts/validate-audio.mjs` — standalone audio manifest + static clip validator (`npm run validate:audio`)
- `scripts/content-allowlist.mjs` — owner-maintained official-domain allowlist
- `scripts/compile-content.mjs` — build-time allowlist compiler that strips unverified content
- `scripts/scan-dist.mjs` — built-bundle scanner for unverified/draft/fixture leaks (including binary audio fixtures)
- `tests/unit/` — Node test runner unit/validator tests
- `tests/e2e/` — Playwright end-to-end tests
- `tests/fixtures/` — test fixtures (`content-verified/` and `content-mixed/` hold synthetic content, and `tests/fixtures/public/audio/` holds 256-byte synthetic sentinel clips for tests only — never ship or copy them into `content/` or `public/`)

## Content model and validation

Content lives as plain JSON under `content/` and is validated by a dependency-free Node script.

| File | Shape | Notes |
|---|---|---|
| `content/sources.json` | `{ schemaVersion: 1, sources: [] }` | Shared source registry: `id`, `title`, `publisher`, `url`, `official`, `checkedOn`, `checkedBy`. HTTPS official allowlisted URLs only; `checkedOn`/`checkedBy` may be `null` in drafts and are required in release. |
| `content/checklist.json` | realityCheck, `steps` (6–8), `bagItems` (8–12), `fees` (2–4), `redFlags` (3–5), `complaintLinks` (1–2) | Every item has `id`, `status`, localized `text` (`en-IN` + `hi-IN`), `sourceIds`, `verifiedBy`, `verifiedOn`, `recheckBy`, `hiReviewedBy`, `hiReviewedOn`. Steps add `title`, `section` (`before`/`at`/`after`), `order` (and body ≤60 words). Bag items add `section: "bag-check"`, `order`, `group` (`must-carry`/`carry-if-you-have`/`photos`), `docTag` (`original`/`self-attested`/`photocopy`/`photo`/`optional`). Fee rows add `order`, `kind`, localized `amount` and `text` (rule). Complaint links add `order` and `url` (must match a resolved source URL in release). |
| `content/cheque.json` | `{ schemaVersion: 1, fields: [] }` | Exactly the 8 approved ids in order (`date`, `payee`, `amount-figures`, `amount-words`, `crossing`, `signature`, `cheque-number`, `micr-band`; 6 under a recorded P1 waiver). Each field has localized `name`, `text` (tip), `mistake` plus common metadata. Release requires the `payee` and `crossing` English tips to cover striking out "OR BEARER". |
| `content/schemes.json` | `{ schemaVersion: 1, schemes: [] }` | Exactly the 5 approved ids (`pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby`). Localized `name`, `who`, `benefit`, `catch`; `fit` (`age` bounds or `null`, `gender`, `status` array), `hasOutsideCondition`, `officialUrl` (must match a resolved source URL in release), common metadata. Cards are atomic. |
| `content/audio/manifest.json` | Top-level array | One entry per active field × `en`/`hi`: `fieldId`, `lang`, `src` (`/audio/<name>.mp3` or `.opus`, same-origin path only), `scriptHash` (lowercase 64-char SHA-256 hex digest of the approved script text), `qaBy`, `qaOn`, `licence`, `durationSec` (positive, ≤ 600), `sizeBytes` (positive integer, must equal the actual clip size). 16 entries for 8 fields (12 under P1); unique `fieldId+lang` pairs and unique `src` paths; total ≤ 3,000,000 bytes; Hinglish `qaBy` must equal the field's `hiReviewedBy`. Empty only with a recorded D5 waiver. |
| `content/waivers.json` | `{ schemaVersion: 1, waivers: [] }` | Explicit written waivers only: `p1-cheque-six-fields` (6 fields + 12 entries) or `d5-text-only-audio` (empty manifest). Each needs `id`, `recordedBy`, `recordedOn`; unknown or duplicate ids fail. Never a silent pass. |

Validation commands:

```bash
# Structural validation of the current drafts (allows status:"unverified", null Hindi, null verification fields)
npm run validate:content:draft

# Ship validation: every item verified + sourced + in-date + Hindi-reviewed, audio QA-signed,
# floors/caps, official HTTPS allowlisted URLs, no placeholders/banned strings/verdict headings.
# Expected to FAIL until H-01/H-02/H-03 verification work is complete.
npm run validate:content

# Audio-only release gate for the default content/public roots (H-03 check)
npm run validate:audio

# CLI with deterministic clock / alternate content root (used by fixtures and tests)
node scripts/validate-content.mjs --mode=release --root=tests/fixtures/content-verified --now=2026-12-30
node scripts/validate-audio.mjs --mode=release --root=tests/fixtures/content-verified --now=2026-12-30
```

- Modes: `--mode=draft` (structural, allows unverified drafts) and `--mode=release` (default for `validate:content` and `validate:audio`; exits non-zero with a report grouped by category). `--now=YYYY-MM-DD` makes freshness checks deterministic; `--root=DIR` validates another content directory (e.g. test fixtures). `--public-root=DIR` (or alias `--assets-root=DIR`) overrides the static asset root; default is the sibling `public/` next to `--root` (`content/` → repo `public/`, `tests/fixtures/content-verified/` → `tests/fixtures/public/`). Exit codes: `0` pass, `1` validation issues, `2` usage error.
- Audio modes: draft mode checks the manifest structure only (real `content/audio/manifest.json` stays all-null and draft-valid). Release mode additionally reads every manifest `src` from the static asset root and rejects missing files, unsupported extensions (only `.mp3`/`.opus`, case-insensitive), empty/truncated files, invalid headers (MP3 expects `ID3` or MPEG frame sync `0xFF Ex/Fx`; Opus expects `OggS` + `OpusHead`), `sizeBytes` mismatches and total actual bytes over 3,000,000. `npm run validate:audio` reports only audio/waiver issues so clips can be checked before H-01/H-02 content is verified.
- H-03 drop-in: put final `en` and `hi` clips in `public/audio/` (never commit the synthetic fixture clips there), update each `content/audio/manifest.json` entry's `fieldId`, `lang`, `src` (`/audio/<name>.mp3` or `/audio/<name>.opus`), `scriptHash`, `qaBy`, `qaOn`, `licence`, `durationSec` and exact `sizeBytes`, then run `npm run validate:audio` (and `npm run validate:content` once all content is verified). Clips must total ≤ 3,000,000 bytes across the 16 entries (12 under P1); empty manifest only with recorded D5 waiver.
- Drafts carry `status:"unverified"`, `null` verification/Hindi fields and no invented Hindi; they must never be rendered or shipped. Release mode reports what still has to be verified/reviewed.
- Official URLs: `scripts/content-allowlist.mjs` holds the owner-maintained allowlist. Add a suffix (e.g. another official TLD) to `OFFICIAL_DOMAIN_SUFFIXES` or an exact official host to `OFFICIAL_HOSTS`; never add third parties, blogs, shorteners or example domains. `http`, credentials, localhost/IP hosts, shorteners and `example.*` are always rejected.
- Scan scope: banned shipped strings (`UNVERIFIED`, `TODO`, `TBD`, `lorem`, `placeholder`, "coming soon") and bracketed placeholders are checked in every string value in release mode. Trust claims (`official Samjho`, `government app`, `best bank`, `best scheme`) are rejected in content. Verdict words (`eligible`, `ineligible`, `qualifies`, `qualified`, `guaranteed`) are rejected in structured heading/label fields (`title`, `name`, `label`, `heading`, `group`, `groupLabel`, `verdict`, `result`, `resultLabel`) — not in prose such as scheme `catch`, where a rule may legitimately say "eligible". Filter/group UI labels live in `src/i18n` and are covered separately. Content also rejects user-data/API-style keys (`aadhaarNumber`, `accountNumber`, `ifsc`, `otp`, `email`, `income`, `endpoint`, `apiUrl`, etc.) and carries no runtime API URLs.
- `tests/fixtures/content-verified/` is synthetic, fully verified fixture content used only by tests (deterministic for `--now=2026-12-30`). It is deliberately outside `src/`, `public/` and `content/`, is marked test-only, and must never ship or be copied into `content/`.
- `tests/fixtures/content-mixed/` is a synthetic mix of verified records and records that must be dropped (drafts, expired, missing Hindi/review metadata, bad sources, banned strings, bracketed tokens). It proves the compiler keeps only verified survivors and leaks nothing omitted.
- `tests/fixtures/public/audio/` holds 16 tiny (256 bytes each, 4,096 bytes total) synthetic `.mp3` test clips with an ID3/frame-sync header and `SAMJHO-FIXTURE-AUDIO-TEST-ONLY` sentinel. They back fixture release validation/compiler tests only and are rejected by the dist scanner if they ever leak into `public/` or `dist/`.

## Build-time compilation and render guard

Content is compiled into the app at build time. `npm run prebuild` (and `predev`) runs `node scripts/compile-content.mjs`, which reads `content/` and writes only shippable records to the gitignored `src/generated/content.json`. A fresh clone gets a correct file automatically on `npm run dev` or `npm run build`.

The compiler keeps a record only when it is `status: "verified"`, every `sourceIds` entry resolves to a valid official allowlisted source with `checkedOn`/`checkedBy`, `verifiedBy`, `verifiedOn`, `recheckBy`, `hiReviewedBy` and `hiReviewedOn` are present and valid, Hindi text is complete (Devanagari where applicable), `recheckBy` is on or after `--now`, and no bracketed token, banned shipped string, trust claim or verdict heading/label appears. Recorded waivers (`waivers.json`) are sanitized the same way (`p1-cheque-six-fields` and `d5-text-only-audio` only, with signer, valid non-future date and safe optional note). Rejected records, invalid waivers and unused sources are omitted completely; no placeholder row, status, id, URL or text is emitted. The current all-draft `content/` therefore compiles to schema-valid empty feature arrays.

```bash
# Compile the default content root to src/generated/content.json
node scripts/compile-content.mjs

# Alternate root, output file and deterministic build clock
node scripts/compile-content.mjs --root=tests/fixtures/content-verified --out=out/content.json --now=2026-12-30

# Help
node scripts/compile-content.mjs --help
```

- `--root=DIR` (default `content/`), `--out=FILE` (default `src/generated/content.json`), `--public-root=DIR`/`--assets-root=DIR` (default sibling `public/` next to `--root`), `--now=YYYY-MM-DD` (default today, UTC).
- Exit codes: `0` compiled, `1` missing/malformed/invalid content or write error (existing output is left untouched), `2` usage error (`--now` invalid, unknown flag, missing value).
- Compilation is deterministic for a fixed `--now` and content root.

At runtime, `src/lib/contentGuard.ts` exposes `isVerifiedRecord(record)` and `guardVerifiedRecords(records)`, and the `VerifiedOnly` component (`src/components/VerifiedOnly.tsx`) renders its children only for a verified record with complete source/date/review metadata and complete bilingual text. Anything else renders no DOM at all (no fallback notice, badge or debug state).

`src/lib/freshness.ts` and `src/lib/featureAvailability.ts` add pure launch-floor and runtime staleness selectors. Dates are date-only UTC calendar days (matching the validator/compiler), callers can inject a frozen `now` (ISO date or `Date`), and an item stays valid through its `recheckBy` date and expires the next day. Launch floors are checked against the compiled build clock: checklist minimums (6 steps, 8 bag items, 2 fee rows, 3 red flags, 1 complaint route), 8 cheque fields with 16 QA-signed audio clips (or 6 fields/12 clips with a recorded P1 waiver, or empty audio only with a recorded D5 text-only waiver), and exactly the 5 approved scheme cards including `pm-usp-csss`. Runtime selectors re-check verified status, source resolution, forbidden markers and freshness on the device date, apply the stale-item floors (checklist minimums, at least 6 cheque fields with a valid EN + Hindi audio pair per field unless D5 is recorded, at least 3 scheme cards), and return only retained items plus per-feature source footers derived from them. Hidden features return no content and only the neutral notice state using the existing `recheckHeading`/`recheckCopy`/`navHome` copy. `src/lib/availability.ts` wires these into `FeatureGate`; the current all-draft compiled content keeps all three routes hidden. All selector output is also filterable through the existing render guard.

`postbuild` runs `node scripts/scan-dist.mjs`, which scans `dist/` HTML/JS/CSS/JSON/audio for `"status":"unverified"`, unverified status strings, banned shipped strings, fixture markers/clips (including binary fixture audio sentinels/names) and any raw `content/` strings not cleared by the compiled output. It exits `0` when clean, `1` on leaks or missing input, `2` on usage errors, and fails the build on any leak.
