# Samjho (समझो) — TASKS and status

Working name: **Samjho** (समझो) · working tagline: **Samjho. Check. Then go.** — provisional pending owner availability/trademark check. Single brand config value is the source of truth.

Single source of truth for progress. A new session or model should read this first, then `docs/ORCHESTRATION.md` and the frozen `docs/SPEC.md` (v3 + 29 Dec 2026 Samjho amendment).

Last updated: 29 Dec 2026

## Stage status

| Stage | Owner | Status |
|---|---|---|
| 1. Grill → `docs/SPEC.md` | Griller | **APPROVED & FROZEN v3 + Samjho amendment** 29 Dec 2026 |
| 2a. Design → `docs/DESIGN.md`, `docs/design-tokens/` | Design | **APPROVED** — Direction B · Margin chosen; Samjho wordmark/guidance final; tokens updated |
| 2b. UI/UX → `docs/FLOWS.md` | UI/UX | IN PROGRESS — STOP for owner approval at Gate 2 |
| 3. Plan → tasks below | Orchestrator | Pending (after Flows approved) |
| 4. Build | Backend (content pipeline/validation; no server), frontend | Pending |
| 5. Verify | Userbot, bugfixer | Pending |
| 6. Real users | Owner + 10 testers | Pending |
| 7. Launch | Owner | Quality-gated; target 17 Jan 2027 |

## V1 scope (Spec v3, frozen)

Exactly three features (+ `/` and `/about` support pages):
1. Visit-Ready Guided Checklist — First Bank Account (`/checklist`): KYC/bag check, official fees, scam/OTP red flags, local-only ticks.
2. Interactive Cheque Walkthrough (`/cheque`): original blank-cheque SVG marked SAMPLE, 8 tappable fields, EN + Hindi (Devanagari) tips, pre-rendered English + Hinglish audio.
3. Lean Scheme Decoder (`/schemes`): 5 schemes from static JSON, official source link + verified date, on-device age/gender/status filter.

Everything else is **Later**. Static, offline-ready PWA; no backend, no login, no text inputs, no personal IDs stored. UNVERIFIED facts/URLs stay marked unverified in data and are hidden from users until verified.

## Design decisions (approved 29 Dec 2026)

- Direction **B · Margin** chosen; A Parchi/C Waymark archived.
- Working name **Samjho (समझो)**, tagline **Samjho. Check. Then go.** (provisional; name/trademark check pending).
- Single brand config: name, Devanagari name, shortName, manifestName, tagline, taglineHindi (null until reviewer-approved) — one config value, rename = one edit.
- Dark palettes reserved and unwired (dark mode stays Later).
- Self-hosted fonts capped at 90 KB total with system fallbacks (Margin plan ~79 KB; verify at build/LCP).
- Brand mark (Cleared Tick), Samjho wordmark, tagline approved provisionally.
- Hindi drafts may proceed; no Hindi text ships until fluent reviewer signs off.
- UI copy must not hard-code field or scheme counts.
- No share button or image export in V1 (signature moments on-screen only).
- Cheque illustration marked SAMPLE; no real bank name, logo, account details, customer name, signature or security mimicry.

## Owner decisions

- D1: Content owner & human source verifier = Dhairya Pratap Solanki. Hindi reviewer = `[Real Name]` — **placeholder**, must be replaced with actual name before Hindi review/About/launch.
- D2: V1 scope above approved.
- D3: Static hosting = Cloudflare Pages; cookieless aggregate analytics = Cloudflare Web Analytics (page views only); monitored report email = `[your-real-email]` — **placeholder**, must be replaced with actual address before About/launch.
- D4: Independent guide; no emblems/"official" claims; no "Aadhaar" in brand/logo; no payments/ads.
- D5: EN + HI (Devanagari text, natural Hinglish audio); pre-rendered at build (Kokoro-82M Apache-2.0 or self-recorded). Audio cut-off Wed 6 Jan 2027 18:00 IST.
- Q1 (resolved): 5 schemes = `pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby`. 8 cheque fields = date, payee, amount-figures, amount-words, crossing, signature, cheque-number, micr-band; "strike out OR BEARER" covered in crossing/payee tip. All scheme facts UNVERIFIED until verified.
- Q2 (resolved): default = HOLD launch if cheque audio not ready; hide Listen only with explicit owner sign-off.
- Q3 (resolved): accept 17 Jan target schedule + pre-approved P1 (cheque 8→6 fields) and P2 (checklist floors) contingent cuts with trigger dates; quality gates never cut.
- Q4 (resolved): placeholders recorded; real values still needed.
- D6–D8: open, owner to confirm by 2–3 Jan 2027 (tester profile/recruitment/consent; post-launch review owner & cadence; launch-gate acceptance).

## Content/timeline watch (from Spec v3)

- Content freeze: Sun 3 Jan 2027 18:00 IST; audio QA cut-off Wed 6 Jan; RC1/userbot 9–12 Jan; 10-tester round 13–14 Jan; go/no-go 16 Jan; target launch 17 Jan; first full re-verification by 16 Feb 2027.
- P2 trigger: verification behind at 3 Jan 12:00 IST → checklist floors (6 steps, 8 bag items, 2 fee rows, 3 red flags).
- P1 trigger: cheque verification/audio at risk at 4 Jan 12:00 IST → drop `cheque-number`, `micr-band`.
- All facts/links/scheme rules are UNVERIFIED until human verification.

## Tasks

| ID | Stage | Task | Depends on | Done check | Status |
|---|---|---|---|---|---|
| T-001 | Plan | Create build task breakdown in this file | Spec approved + Design pick + Flows approved | Every task small with a done check | Todo |

## Later (per Spec v3)

- Aadhaar Update, PAN, Passport workflows
- Standalone Fee & Scam Guard; field glossary/form help; extra cheque fields
- Share text/images; checklist or scheme audio; extra schemes; saved schemes/alerts; extra filters
- Extra languages; dark mode; search; print/PDF; in-app feedback form; custom analytics events; offline sync queue
- Any feature needing inputs/accounts/backend/third-party scripts requires a new spec revision

## Open placeholders

- Hindi reviewer: `[Real Name]` → replace before Hindi review (31 Dec target)
- Report email: `[your-real-email]` → replace before About/launch (2 Jan target)
- Hindi tagline: `taglineHindi: null` → reviewer-approved Hindi tagline or owner confirms English-only
- Name/domain/trademark check for Samjho / समझो pending
