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

# Static production build into dist/
npm run build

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
- `src/lib/availability.ts` — placeholder feature availability source consumed by the feature gate (verified content selectors arrive in a later task)
- `src/lib/audioStop.ts` — stub audio-stop event hook called before a language swap (wired to the cheque audio player in a later task)
- `public/` — static assets
- `public/fonts/` — self-hosted Newsreader 600 + Noto Serif Devanagari 600 woff2 subsets (77,752 bytes total), OFL 1.1 licences and `CREDITS.md`
- `content/` — static JSON content: source registry, checklist, cheque fields, scheme cards and audio manifest (currently all-unverified drafts)
- `scripts/validate-content.mjs` — content schema/source/audio validator CLI (draft and release modes)
- `scripts/content-allowlist.mjs` — owner-maintained official-domain allowlist
- `tests/unit/` — Node test runner unit/validator tests
- `tests/e2e/` — Playwright end-to-end tests
- `tests/fixtures/` — test fixtures (`content-verified/` holds synthetic fully verified content for tests only — never ship it)

## Content model and validation

Content lives as plain JSON under `content/` and is validated by a dependency-free Node script.

| File | Shape | Notes |
|---|---|---|
| `content/sources.json` | `{ schemaVersion: 1, sources: [] }` | Shared source registry: `id`, `title`, `publisher`, `url`, `official`, `checkedOn`, `checkedBy`. HTTPS official allowlisted URLs only; `checkedOn`/`checkedBy` may be `null` in drafts and are required in release. |
| `content/checklist.json` | realityCheck, `steps` (6–8), `bagItems` (8–12), `fees` (2–4), `redFlags` (3–5), `complaintLinks` (1–2) | Every item has `id`, `status`, localized `text` (`en-IN` + `hi-IN`), `sourceIds`, `verifiedBy`, `verifiedOn`, `recheckBy`, `hiReviewedBy`, `hiReviewedOn`. Steps add `title`, `section` (`before`/`at`/`after`), `order` (and body ≤60 words). Bag items add `section: "bag-check"`, `order`, `group` (`must-carry`/`carry-if-you-have`/`photos`), `docTag` (`original`/`self-attested`/`photocopy`/`photo`/`optional`). Fee rows add `order`, `kind`, localized `amount` and `text` (rule). Complaint links add `order` and `url` (must match a resolved source URL in release). |
| `content/cheque.json` | `{ schemaVersion: 1, fields: [] }` | Exactly the 8 approved ids in order (`date`, `payee`, `amount-figures`, `amount-words`, `crossing`, `signature`, `cheque-number`, `micr-band`; 6 under a recorded P1 waiver). Each field has localized `name`, `text` (tip), `mistake` plus common metadata. Release requires the `payee` and `crossing` English tips to cover striking out "OR BEARER". |
| `content/schemes.json` | `{ schemaVersion: 1, schemes: [] }` | Exactly the 5 approved ids (`pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby`). Localized `name`, `who`, `benefit`, `catch`; `fit` (`age` bounds or `null`, `gender`, `status` array), `hasOutsideCondition`, `officialUrl` (must match a resolved source URL in release), common metadata. Cards are atomic. |
| `content/audio/manifest.json` | Top-level array | One entry per active field × `en`/`hi`: `fieldId`, `lang`, `src` (`/audio/<name>.mp3` or `.opus`), `scriptHash`, `qaBy`, `qaOn`, `licence`, `durationSec`, `sizeBytes`. 16 entries for 8 fields (12 under P1); total ≤ 3,000,000 bytes; Hinglish `qaBy` must equal the field's `hiReviewedBy`. Empty only with a recorded D5 waiver. |
| `content/waivers.json` | `{ schemaVersion: 1, waivers: [] }` | Explicit written waivers only: `p1-cheque-six-fields` (6 fields + 12 entries) or `d5-text-only-audio` (empty manifest). Each needs `id`, `recordedBy`, `recordedOn`; unknown or duplicate ids fail. Never a silent pass. |

Validation commands:

```bash
# Structural validation of the current drafts (allows status:"unverified", null Hindi, null verification fields)
npm run validate:content:draft

# Ship validation: every item verified + sourced + in-date + Hindi-reviewed, audio QA-signed,
# floors/caps, official HTTPS allowlisted URLs, no placeholders/banned strings/verdict headings.
# Expected to FAIL until H-01/H-02/H-03 verification work is complete.
npm run validate:content

# CLI with deterministic clock / alternate content root (used by fixtures and tests)
node scripts/validate-content.mjs --mode=release --root=tests/fixtures/content-verified --now=2026-12-30
```

- Modes: `--mode=draft` (structural, allows unverified drafts) and `--mode=release` (default for `validate:content`; exits non-zero with a report grouped by category). `--now=YYYY-MM-DD` makes freshness checks deterministic; `--root=DIR` validates another content directory (e.g. test fixtures). Exit codes: `0` pass, `1` validation issues, `2` usage error.
- Drafts carry `status:"unverified"`, `null` verification/Hindi fields and no invented Hindi; they must never be rendered or shipped. Release mode reports what still has to be verified/reviewed.
- Official URLs: `scripts/content-allowlist.mjs` holds the owner-maintained allowlist. Add a suffix (e.g. another official TLD) to `OFFICIAL_DOMAIN_SUFFIXES` or an exact official host to `OFFICIAL_HOSTS`; never add third parties, blogs, shorteners or example domains. `http`, credentials, localhost/IP hosts, shorteners and `example.*` are always rejected.
- Scan scope: banned shipped strings (`UNVERIFIED`, `TODO`, `TBD`, `lorem`, `placeholder`, "coming soon") and bracketed placeholders are checked in every string value in release mode. Trust claims (`official Samjho`, `government app`, `best bank`, `best scheme`) are rejected in content. Verdict words (`eligible`, `ineligible`, `qualifies`, `qualified`, `guaranteed`) are rejected in structured heading/label fields (`title`, `name`, `label`, `heading`, `group`, `groupLabel`, `verdict`, `result`, `resultLabel`) — not in prose such as scheme `catch`, where a rule may legitimately say "eligible". Filter/group UI labels live in `src/i18n` and are covered separately. Content also rejects user-data/API-style keys (`aadhaarNumber`, `accountNumber`, `ifsc`, `otp`, `email`, `income`, `endpoint`, `apiUrl`, etc.) and carries no runtime API URLs.
- `tests/fixtures/content-verified/` is synthetic, fully verified fixture content used only by tests (deterministic for `--now=2026-12-30`). It is deliberately outside `src/`, `public/` and `content/`, is marked test-only, and must never ship or be copied into `content/`.
