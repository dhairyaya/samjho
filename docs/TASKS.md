# Samjho (समझो) — TASKS and status

Working name: **Samjho** (समझो) · working tagline: **Samjho. Check. Then go.** — provisional pending owner availability/trademark check. Single brand config value is the source of truth.

Single source of truth for progress. A new session or model should read this first, then `docs/ORCHESTRATION.md`, the frozen `docs/SPEC.md` (v3 + 29 Dec 2026 amendment), `docs/DESIGN.md` (Direction B · Margin), and `docs/FLOWS.md` (approved Gate 2).

Last updated: 30 Dec 2026

## Stage status

| Stage | Owner | Status |
|---|---|---|
| 1. Grill → `docs/SPEC.md` | Griller | **APPROVED & FROZEN v3 + Samjho amendment** 29 Dec 2026 |
| 2a. Design → `docs/DESIGN.md`, `docs/design-tokens/` | Design | **APPROVED** — Direction B · Margin; Samjho wordmark/guidance |
| 2b. UI/UX → `docs/FLOWS.md` | UI/UX | **APPROVED (Gate 2)** 29 Dec 2026; O-1/O-2/O-3/O-7/O-8 defaults approved; localStorage keys `samjho:lang`, `samjho:checklist-ticks` |
| 3. Plan → tasks below | Orchestrator | **APPROVED 30 Dec 2026** — plan accepted with build adjustments |
| 4. Build | Backend, frontend | **IN PROGRESS — T-001–T-010 done; next: T-011** (T-009 deferred until after T-018); Features checkpoint after T-010–T-019 |
| 5. Verify | Userbot, bugfixer | Pending (after owner inspects running app at Feature checkpoint) |
| 6. Real users | Owner + 10 testers | Pending (13–14 Jan) |
| 7. Launch | Owner | Quality-gated target 17 Jan 2027 |

## V1 scope (SPEC v3, frozen)

Exactly three features (+ `/` and `/about`):
1. **Visit-Ready Guided Checklist — First Bank Account** (`/checklist`): KYC/bag check, official fees, scam/OTP red flags, local-only ticks.
2. **Interactive Cheque Walkthrough** (`/cheque`): original blank-cheque SVG marked SAMPLE, 8 tappable fields, EN + Hindi (Devanagari) tips, pre-rendered English + natural Hinglish audio.
3. **Lean Scheme Decoder** (`/schemes`): `pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby` from static JSON, official source link + verified date, on-device age/gender/status filter.

Routes: `/`, `/checklist`, `/cheque`, `/schemes`, `/about` (5 total). Everything else is **Later**. Static, offline-ready PWA; no backend/database, no login, no text/ID inputs, no uploads, no personal IDs stored; only `samjho:lang` and `samjho:checklist-ticks` in localStorage; scheme filter answers memory-only. **UNVERIFIED** facts/URLs are marked in data and hidden from users until verified.

## Owner decisions (frozen)

- D1: Content owner & human source verifier = Dhairya Pratap Solanki. Hindi reviewer = `[Real Name]` placeholder (actual name needed by 31 Dec).
- D2: V1 scope above.
- D3: Cloudflare Pages static hosting; Cloudflare Web Analytics cookieless page views only; report email `[your-real-email]` placeholder (actual address needed by 2 Jan).
- D4: Independent guide; no emblems/"official" claims; no "Aadhaar" in brand/logo; no payments/ads.
- D5: EN + HI Devanagari text, natural Hinglish pre-rendered audio (Kokoro-82M Apache-2.0 or self-recorded); audio cut-off 6 Jan 18:00 IST.
- Q1: final 5 schemes + 8 cheque fields as above; OR BEARER covered in payee/crossing tip; all scheme facts UNVERIFIED until verified.
- Q2: hold launch if cheque audio not ready; hide Listen only with explicit owner sign-off.
- Q3: 17 Jan target + P1 (8→6 cheque fields) / P2 (checklist floors) contingent cuts only at triggers with owner sign-off.
- Q4: placeholders still to be replaced with real values.
- D6–D8: owner to confirm by 2–3 Jan.
- Design/Brand: Direction B · Margin; Samjho (समझो) + tagline provisional; single brand config; dark reserved/unwired; fonts ≤90 KB self-hosted with system fallbacks; Hindi drafts until reviewer signoff; no hard-coded field/scheme counts; no share/export; SAMPLE cheque rule.
- Flows Gate 2: O-1 Next field button; O-2 footer report link to `/about#corrections` (email only on About); O-3 no provisional badge; O-7 single scroll if tip panel fully off-screen; O-8 single Listen/Pause pill (no Stop).

## Build notes (owner-approved 30 Dec 2026)

- O-4 approved defaults: first press from unset sets 18; Clear age; conservative Skip/Other/unspecified; zero-card groups omitted; "Show all schemes" always available; "May fit your answers" only with no verified outside condition.
- O-5 approved handling: `[Real Name]` and `[your-real-email]` placeholders remain pending owner values and must fail **production builds only**; dev server and fixture-based tests run cleanly while H-04 is pending.
- O-6 approved default: D5 text-only fallback Home copy variants only if owner invokes fallback in writing.
- O-9 approved default: hidden-feature direct URL serves the neutral notice shell; the 5 paths are reserved; other paths serve Home/404.
- O-10 done: ORCHESTRATION.md reconciled to SPEC v3 on 29 Dec 2026.
- T-008 scope: audio manifest schema, static asset validation, stub/fixture clips (accept dropped-in `.mp3`/`.opus`) only — no heavy local TTS runtimes.
- T-009 deferred until after T-018 so core UI features land first.
- Checkpoints: pause and report after Foundation (T-001–T-008), and after Features (T-010–T-019; T-009 runs after T-018) before T-020/T-023.
- Git rule: commit with repo's configured local identity as-is (no changes/overrides); one atomic commit per completed task; update TASKS; push to `origin/main` after each completed task.
- **Target dates removed as constraints (owner, 30 Dec 2026):** finish tasks as soon as the previous passes; quality gates and human gates H-01–H-06 remain; never self-mark content verified or Hindi reviewed; if a task is blocked by a human gate, continue with unblocked work.

---

## Content & owner workstreams (parallel; human gates, not agent build tasks)

| ID | Owner | Task | Done when | Target |
|---|---|---|---|---|
| H-01 | Owner / verifier (Dhairya) | Verify all facts for checklist, 8 cheque fields, 5 schemes; fill `content/sources.json` with official HTTPS URLs, `verifiedOn`, `verifiedBy`, `recheckBy`; flip status to `verified`; hidden if not verified | G1 + G5 + G6 content evidence: every shipped fact has source + date; exact 5 verified schemes; 8 fields; OR BEARER tip; no unverified launch content | Freeze Sun 3 Jan 18:00 IST |
| H-02 | Hindi reviewer (`[Real Name]` → replace with real name) | Review all Hindi (Devanagari) UI/content strings and Hinglish audio scripts; record `hiReviewedBy`; sign off | G3: every shipped Hindi string/script reviewed; actual reviewer name recorded (not placeholder) | Name by 31 Dec; review freeze 3 Jan |
| H-03 | Owner + Hindi reviewer | Lock audio scripts (Mon 4 Jan); pre-render/record 16 clips (8 fields × EN + Hinglish; or 12 under approved P1); QA listen; manifest QA signatures + licence; ≤3 MB | G4: all clips QA-signed in `content/audio/manifest.json`; English by owner, Hinglish by reviewer; no truncation/mispronunciation | Cut-off Wed 6 Jan 18:00 IST |
| H-04 | Owner | Replace `[Real Name]` and `[your-real-email]` everywhere with real values; confirm working name/tagline availability + trademark; provide monitored report email; confirm About/credits content | No placeholder tokens in production content/config; About credits/contact live; name/trademark status confirmed | Email by 2 Jan; before build deploy/launch |
| H-05 | Owner | Close D6–D8: recruit/consent 10 testers per SPEC §11.2; name post-launch review owner + cadence; accept §11 gates; confirm P1/P2 trigger decisions if needed | Tester roster (anonymised codes), consent records, D6–D8 recorded in TASKS; re-verification calendar set | 2–3 Jan (decisions); testers by 6 Jan |
| H-06 | Owner | Run 10-tester round (13–14 Jan) per G11; record anonymised notes/scores; triage failures; retest after fixes; go/no-go 16 Jan | G11 result documented; go/no-go recorded; launch only if all gates pass | 13–16 Jan |

---

## Stage 3 task plan (agent tasks — awaiting owner approval)

Status key: `Proposed` = awaiting Stage 3 approval; then per task `In progress` / `Done` / `Blocked`.

### A. Foundation

| ID | Owner | Task | Depends on | Done check | Status |
|---|---|---|---|---|---|
| T-001 | Frontend | Scaffold static PWA project + build/test scripts (frontend chooses framework; no server runtime) | Spec/Flows approved | `build` outputs static site; test runner (unit + Playwright) runs; no backend/DB/server code; scripts documented | **Done** |
| T-002 | Frontend | Single brand config + Margin tokens + self-hosted fonts | T-001 | `brand` config drives app name (Samjho), समझो, shortName, manifestName, tagline, metadata, About; no scattered app-name/tagline strings; active light Margin tokens wired, dark reserved not wired; self-hosted woff2 ≤90 KB total + system fallbacks; automated brand-config + font-byte test passes | **Done** |
| T-003 | Frontend | App shell + routing: header, footer, skip link, landmarks, 5 routes + reserved hidden-route notice shell + 404 fallback | T-001, T-002 | FLOWS §1 shell + §2.1 titles/landmarks; header wordmark EN/समझो, Home/About, lang toggle slot; footer trust line + Report a correction → `/about#corrections`; skip link; no search/account/share/install prompt; hidden feature path shows neutral notice shell; other paths → Home/404; keyboard focus works; tests | **Done** |
| T-004 | Frontend | i18n foundation + language toggle mechanics gated on reviewed Hindi bundle | T-002, T-003 | EN default; strings externalized; toggle control updates `<html lang>`, `samjho:lang` (validated `en-IN`/`hi-IN`, read before first paint), swaps wordmark/tagline slot, in place without reload, preserves ticks/open field/filter/expanded state, no tagline in Hindi; toggle hidden until full verified+reviewed Hindi bundle flag; tests | **Done** |
| T-005 | Backend | Content JSON schemas + source-registry validator + test fixtures | T-001 | Schemas for sources, checklist, cheque fields, scheme cards, audio manifest; validator enforces status, official HTTPS domains, source id resolution, verifiedBy/verifiedOn/recheckBy/hiReviewedBy, floors/caps, no placeholder tokens in ship content, no banned verdict wording; positive/negative unit tests; CLI exits non-zero with readable report | **Done** |
| T-006 | Backend | Build-time allowlist (strip unverified) + runtime render guard + negative tests | T-005 | Unverified/expired/placeholder content excluded from built JSON/HTML/JS; render guard refuses unverified items (empty DOM, no badge/placeholder); bundle scan test asserts no `status:"unverified"` / `UNVERIFIED` / `TODO` / `TBD` / `lorem` / `placeholder` / "coming soon"; fixtures prove hidden from users | **Done** |
| T-007 | Backend | Freshness/staleness selectors + feature hiding below floors | T-005, T-006 | Selectors hide items past `recheckBy` (device date) and hide features below floors (checklist floors, 5 verified schemes, cheque field/audio manifest requirements); unit tests with frozen clock; neutral notice state data for hidden features; no content leaks | **Done** |
| T-008 | Backend | Audio manifest schema + static asset validation + stub/fixture clips | T-005 | Manifest schema fields (`fieldId`, `lang`, `src`, `scriptHash`, `qaBy`, `qaOn`, `licence`, `durationSec`, `sizeBytes`) for 16 entries (8 fields × EN/Hinglish; 12 under P1); static-asset validator accepts dropped-in `.mp3`/`.opus` files, rejects missing/unsigned/oversized (>3 MB total) clips, missing files; synthetic/stub fixture clips load in tests; NO heavy local TTS runtime installed; no runtime AI | **Done** |
| T-009 | Backend | Link checker + CI content validation (weekly schedule) — **DEFERRED until after T-018** | T-005, T-018 | Script checks every source URL (HTTPS official only, returns OK), fails on broken/redirected invalid domains; CI runs validator + link check + bundle scan on build; test with mocked fetch; report artifact | Deferred — start after T-018 |

### B. Features

| ID | Owner | Task | Depends on | Done check | Status |
|---|---|---|---|---|---|
| T-010 | Frontend | Home page (`/`) | T-003, T-004, T-007 | FLOWS §2.1: trust line, 01/02/03 feature entries (single link per entry, numerals re-pack when feature hidden), how-we-check pointer; loading/partial/empty/error/offline states; ≤1 tap to any feature; no hard-coded field/scheme counts; tests | **Done** |
| T-011 | Frontend | Checklist content UI (`/checklist`) | T-004, T-007 | FLOWS §2.2: reality check, Before/At/After steps, Bag Check fieldsets, fee table (stacks <480px), red flags + "If it goes wrong" + complaint links, sources footer, outbound-link notice; unverified/expired omitted; no text inputs; copy count-agnostic; tests with fixtures | Approved — todo |
| T-012 | Frontend | Checklist ticks + Reset + localStorage persistence | T-011 | Native checkboxes only; ticks persist to `samjho:checklist-ticks` (validated unique id array, unknown/expired ids dropped, malformed ignored/removed, no animation on restore); Reset removes key, unchecks, `aria-disabled` when none, focus stays, live status "Ticks cleared"; storage-blocked falls back to memory with no error UI; tests S-09 | Approved — todo |
| T-013 | Frontend | Cheque SVG illustration + hotspots + accessible field list | T-003, T-004 | Original blank-cheque SVG marked clearly SAMPLE (real-text label), schematic only, no real bank name/logo/account/customer/signature/security mimicry; 8 hotspots ≥44×44px `aria-hidden` not focusable; accessible field-button list (works for 8 or P1 6 fields, no count copy); keyboard/touch; tests | Approved — todo |
| T-014 | Frontend | Cheque tip panel + Next field/Close/Escape + focus/live region/scroll + sources footer | T-013 | FLOWS §2.3: in-flow tip panel showing selected field's EN + Hindi draft tip, OR BEARER in payee/crossing tip, sources footer; quiet Next field button between Listen and Close; Close/Escape; focus management; live region; single instant scroll only if panel fully off-screen; no inputs; tests | Approved — todo |
| T-015 | Frontend | Cheque Listen/Pause audio UI + all audio states + manifest integration | T-008, T-014 | Single Listen/Pause pill (no Stop); EN + Hinglish clips follow language, no autoplay, transcript visible; states idle/loading>300ms/playing/paused/finished/not-saved-offline/failed/unsupported; no audio requests on other routes; controls hidden if audio manifest absent (D5 fallback only); audio QA/licence metadata not exposed wrongly; tests | Approved — todo |
| T-016 | Frontend | Scheme cards UI (`/schemes`) | T-004, T-007 | FLOWS §2.4: exactly 5 verified fixture cards render (no hard-coded count in copy); each shows who it helps, actual benefit, fine-print catch (always visible), verified official source link + "Checked [date]" + domain/new-tab notice; hidden unverified/expired cards absent; no logos/verdict words; tests | Approved — todo |
| T-017 | Frontend | Scheme filter + result groups + disclaimer + Show all + Reset | T-016 | O-4 defaults implemented: optional age stepper 13–35 (−/+ 48px, from unset first press =18, Clear age), gender Female/Male/Other/Skip, status Student/Internship-first-job/Working/Skip; Reset; answers memory-only (no URL/storage/network/cookies); truth table for conservative groups; fixed disclaimer always before results; zero-count groups omitted; "Doesn't look like it fits" behind "Show all schemes" (always available); banned verdict wording absent; keyboard/a11y; unit + privacy tests S-23 | Approved — todo |
| T-018 | Frontend | About page (`/about`) | T-003, T-004 | FLOWS §2.5: stable ids #what/#who/#verification/#corrections/#licences/#privacy/#under-18; what Samjho is/isn't, plain-language verification/hide rule (never "UNVERIFIED"), corrections email caution, credits/licences (TTS/fonts/SVG), privacy summary (2 local keys, cookieless page views), under-18 note, provisional-name note; no forms/inputs; placeholders cause build failure per T-005; tests | Approved — todo |
| T-019 | Frontend | Hindi bundle integration + reviewer sign-off gate | T-004, T-010–T-018 (H-02 for production content) | Gating mechanism + tests with a synthetic/fixture reviewed Hindi bundle: toggle hidden when bundle missing/unreviewed; when verified + `hiReviewedBy` complete, toggle appears, swaps in place without reload, preserves ticks/open field/filter/expanded card, stops audio, updates `<html lang>`, `samjho:lang`, wordmark समझो, no Hindi tagline (`taglineHindi:null`); no unreviewed Hindi ships. Production Hindi content enablement tracked via H-02/H-04. | Approved — todo |

### C. PWA, security, quality

| ID | Owner | Task | Depends on | Done check | Status |
|---|---|---|---|---|---|
| T-020 | Frontend | PWA manifest + icons + service worker + offline pack + update banner | T-003, T-010–T-017 | Manifest from brand config (name/short_name/display standalone/start_url/lang/theme/background), icons 192/512/maskable 512/apple 180 ≤25 KB mark only; SW precaches 5 routes/assets/content/audio after visit; offline behavior per FLOWS §5 (checklist + ticks, cheque tips + audio, scheme filter/cards, language switch, outbound notice+URL, update banner, 404 fallback); no forbidden fetches; cache ≤4 MB; tests | Approved — todo |
| T-021 | Frontend | Security headers/CSP/permissions + cookieless Cloudflare Web Analytics + privacy audit hooks | T-003, T-017 | Cloudflare Pages `_headers` with CSP, permissions policy disabling camera/mic/location/payment, other headers; analytics page views only (no events, no cookies); automated audit: localStorage keys ⊆ {`samjho:lang`,`samjho:checklist-ticks`}, sessionStorage empty, no app cookies/IndexedDB, no filter network/storage, no text inputs; tests | Approved — todo |
| T-022 | Frontend | Accessibility + performance hardening | T-010–T-018, T-020 | axe zero critical/serious on 5 routes EN+HI at 320px + desktop; keyboard-only pass; focus/live regions/contrast/reduced motion/200% zoom/320px reflow verified; bundle budgets: text ≤500 KB gzip, audio ≤3 MB, fonts ≤90 KB, initial cache ≤4 MB; lab mid-range Android 4G LCP ≤2.5 s, CLS ≤0.1; fixes recorded | Approved — todo |

### D. Verification & release candidate

| ID | Owner | Task | Depends on | Done check | Status |
|---|---|---|---|---|---|
| T-023 | Userbot | Functional E2E + cross-browser suite + `docs/FEEDBACK.md` | T-010–T-021, H-04 (real values for placeholder gates as applicable) | Playwright suite covering FLOWS §9.2 scenarios (S-01…S-34), routes/states/404, hidden-unverified fixtures, tick persistence/reset, cheque fields/tips/SAMPLE, scheme filter privacy, About, no inputs/share/export, brand single-source, copy has no hard-coded field/scheme counts; run on Chromium/WebKit + mobile viewports; FEEDBACK.md written with pass/fail evidence | Approved — todo |
| T-024 | Userbot | A11y, offline/PWA, privacy/network and performance audits | T-022, T-023 | axe reports; keyboard-only + TalkBack/VoiceOver protocol results; airplane-mode offline tests by route; storage/network allowlist/CSP audit; font/text/audio/cache budget report; Lighthouse lab run; all findings in FEEDBACK.md | Approved — todo |
| T-025 | Bugfixer | Bug-fix loop (one bug = one task/commit + regression test) + userbot retest | T-023, T-024 | Every blocker/critical/important finding fixed with regression test; userbot retests and closes each; after 2 failed fixes of same bug stop and ask owner; final FEEDBACK.md shows zero open blocker/critical | Approved — todo |
| T-026 | Orchestrator + Frontend | Release candidate build + Cloudflare Pages preview config + gate evidence pack | T-025, T-021, T-009, H-04 | Clean `build` RC artifact; preview deployment verified (routes, headers, CSP, manifest, 404, offline SW); G1–G12 evidence checklist compiled in TASKS; owner approval required for any push/deploy; no placeholder tokens in bundle; go/no-go ready | Approved — todo |

---

## Verification commands (expected after scaffold)

- `npm run build` — static production build
- `npm test` — unit/validator/content/privacy checks
- `npm run test:e2e` — Playwright acceptance suite
- `npm run validate:content` — schema + source + hidden rule + audio manifest
- `npm run check:links` — official source link check

## Later (per Spec v3)

- Aadhaar Update, PAN, Passport workflows
- Standalone Fee & Scam Guard; field glossary/form help; extra cheque fields
- Share text/images; checklist or scheme audio; extra schemes; saved schemes/alerts; extra filters
- Extra languages; dark mode; search; print/PDF; in-app feedback form; custom analytics events; offline sync queue
- Any feature needing inputs/accounts/backend/third-party scripts requires a new spec revision

## Open placeholders

- Hindi reviewer: `[Real Name]` → actual name needed by 31 Dec (H-02, H-04)
- Report email: `[your-real-email]` → actual monitored address needed by 2 Jan (H-04)
- Hindi tagline: `taglineHindi: null` → reviewer-approved Hindi tagline or owner confirms English-only
- Name/domain/trademark check for Samjho / समझो pending (H-04)
- D6–D8 owner confirmations due 2–3 Jan (H-05)
