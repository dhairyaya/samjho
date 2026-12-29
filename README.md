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
- `content/` — static JSON content/data (added in later tasks)
- `tests/unit/` — Node test runner unit/validator tests
- `tests/e2e/` — Playwright end-to-end tests
- `tests/fixtures/` — test fixtures
