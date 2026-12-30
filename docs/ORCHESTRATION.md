# Samjho — Agent Orchestration Plan

Dhairya Pratap Solanki · 29 December 2026 · Reconciled to SPEC v3 + 29 Dec 2026 amendment

## Purpose

This document fixes how the agents build the app: who does what, in what order, and when work counts as done. The product itself is defined in `docs/SPEC.md` (approved and frozen v3 + amendment); the visual system in `docs/DESIGN.md`; the flows/accessibility in `docs/FLOWS.md`.

Target: one static, installable, offline-ready PWA for Android, iOS and laptops, built with free tools. Working name **Samjho (समझो)** — provisional pending owner availability/trademark check. Working tagline **Samjho. Check. Then go.** — provisional. Target launch **17 January 2027**, quality-gated: launch only when every gate in SPEC §11 passes. Quality comes before the date. There is no backend, no login, no text inputs and no stored personal IDs.

## Hierarchy

You approve and decide. The orchestrator plans, delegates, accepts and commits. Seven specialists do the work and report only to the orchestrator.

- Think: griller, design, UI/UX
- Build: backend, frontend
- Verify: userbot, bugfixer

## Roles

| Agent | Job | Produces | Must not |
|---|---|---|---|
| Orchestrator | Plan, delegate, accept, commit, keep status current | `docs/TASKS.md` | Write app code |
| Griller | Challenge the idea, cut scope, own the spec | `docs/SPEC.md` | Write app code |
| Design | Visual identity, motion, tone, tokens | `docs/DESIGN.md`, `docs/design-tokens/` | Use unlicensed assets; stray from approved Direction B |
| UI/UX | Flows, layouts, accessibility | `docs/FLOWS.md` | Add a sign-up wall, inputs or anything outside V1 |
| Frontend | Build the static PWA screens, components, service worker | App code | Add a backend, login, personal-data storage, or stray from design/flows |
| Backend | Content schema, source registry, validation, build-time allowlist, link checks, CI — **no server, no database, no login** | Content/data pipeline, validation scripts, tests | Run a server/database, commit secrets, or invent verified facts |
| Userbot | Test like an impatient first-time user across devices, a11y, offline, privacy | `tests/`, `docs/FEEDBACK.md` | Edit app code |
| Bugfixer | Find root causes and fix, with regression tests | Fixes + regression tests | Delete or weaken tests |
| Owner / content owner / verifier | Verify every fact against official sources; Hindi reviewer; audio QA; 10-tester round; go/no-go | Verified content, `hiReviewedBy`, audio QA signatures, tester notes, go/no-go | Let agents be verifier of record |

## Workflow and gates

| Stage | Who | Gate to pass |
|---|---|---|
| 1. Grill | Griller | Owner approves SPEC (done: v3 + Samjho amendment, 29 Dec 2026) |
| 2. Shape | Design, then UI/UX | Owner approves direction B · Margin (done) and approves FLOWS (done: Gate 2, 29 Dec 2026) |
| 3. Plan | Orchestrator | Owner approves task plan in `docs/TASKS.md`; every task is small and has a done check |
| 4. Build | Backend, frontend | Build and tests pass for each task; one commit per accepted task |
| 5. Verify | Userbot, bugfixer | No crash, data-loss or security bugs open; privacy/offline/a11y checks pass |
| 6. Real users | Owner and 10 testers | Gates G11 + tester round per SPEC §11 |
| 7. Launch | Owner | All gates G1–G12 pass; owner records go/no-go and final launch date |

Content verification, Hindi review and audio QA run in parallel with design/build (OWNER/REVIEWER workstreams in `docs/TASKS.md`) and must meet the SPEC §12 cut-offs; build uses fixtures until verified content is integrated.

## Handoffs

Agents run one at a time to save free quota. They share knowledge through files in the repository, not chat history. Every brief from the orchestrator uses this shape:

- **Task:**
- **Read these files:**
- **Change only:**
- **Done when:**
- **Report back:** files changed, checks run, open problems

## Working rules

1. **Git identity:** always commit using the repository's configured local git identity as-is. Do NOT change `user.name` or `user.email`, and do NOT pass `--author` or `GIT_AUTHOR_*` environment variables when committing.
2. **One atomic commit per completed task** (T-001, T-002, ...). After each completed task: update `docs/TASKS.md`, commit the task's changes + TASKS update with the repo identity, and push to `origin/main`. A push needs the owner's approval except these routine task pushes (owner approved 30 Dec 2026).
3. After two failed fixes of the same bug, stop and ask the owner.
4. The spec is frozen once approved. New ideas go to the "Later" list in `docs/TASKS.md`; no silent scope drift.
5. `docs/TASKS.md` stays current so a new session or model can resume.
6. No real user data or API keys go into free AI tools.
7. Quality comes before the date. Never cut verification, Hindi review, audio QA, accessibility, offline, privacy or tester gates to hit 17 Jan; use P1/P2 only per SPEC §12.4 or move the date.
8. UNVERIFIED facts/URLs stay marked unverified in data and hidden from users by build allowlist + render guard; users never see an "UNVERIFIED" badge or claim.
9. No backend, login, text/ID inputs, uploads, personal-ID storage, AI at runtime, payments or ads. Only local keys `samjho:lang` and `samjho:checklist-ticks`; scheme filter answers stay in memory.
10. **Owner-approved build adjustments (30 Dec 2026):**
    - O-4, O-5, O-6, O-9 defaults approved as written. O-5 placeholder tokens (`[Real Name]`, `[your-real-email]`) must fail **production builds only**, so the dev server and fixture-based tests run cleanly while H-04 is pending.
    - T-008 is strictly the audio manifest schema, static asset validation and stub/fixture clips (accept dropped-in `.mp3`/`.opus` files) — do not install heavy local TTS runtimes.
    - T-009 (link checker + weekly CI) is deferred until after T-018 so core UI features land first.
11. **Checkpoints (pause and report to the owner, do not start the next stage until approved):**
    - After Foundation (T-001–T-008): show the running app locally before continuing. (Approved by owner 30 Dec 2026.)
    - After Features (T-010–T-019, with T-009 after T-018): show the running app locally before PWA hardening (T-020) and Userbot (T-023) begin.
12. **Target dates are no longer constraints (owner decision 30 Dec 2026):** dates in SPEC §12 and the timeline below are planning references only. Start the next task as soon as the previous task passes. Quality gates and human gates (H-01–H-06) stay in force; never mark content verified or Hindi reviewed without the human verifier/reviewer. If a task is blocked by a human gate, continue with unblocked work.

## Model routing

| Situation | Use |
|---|---|
| Default | NVIDIA hosted models |
| Rate limited | OpenRouter free models, then Gemini free tier |
| Hard bug or design problem | Google Antigravity |
| Offline small fix | Ollama with qwen3.5:4b |

Free limits change often, so check them before a long session. Switching models never changes the rules or gates.

## Definition of done

- [ ] Works on desktop Chrome, Android Chrome and iPhone Safari (PWA installable; SPEC §11 G9)
- [ ] Loading, empty, error and offline states handled (FLOWS §2, §5)
- [ ] Readable contrast, touch targets 44px or more, reduced motion respected (SPEC §9, DESIGN)
- [ ] Static PWA only: no backend/database; no login; no text/ID inputs; no uploads; only `samjho:lang` + `samjho:checklist-ticks` stored; filter answers memory-only
- [ ] UNVERIFIED facts/URLs marked in data and hidden from users; built bundle contains no unverified content
- [ ] Every shipped fact has an official source + verified date + verifier/reviewer metadata; Hindi reviewed; audio QA-signed (if audio in scope)
- [ ] Trust stance: independent guide, no emblems/"official" claims, no "Aadhaar" in brand/logo/domain, no payments/ads; cheque marked SAMPLE with no real bank details
- [ ] Single brand config drives app name/tagline/manifest/metadata/About; self-hosted fonts ≤90 KB with system fallbacks
- [ ] Accessibility: axe zero critical/serious; keyboard-only pass; TalkBack + VoiceOver smoke pass
- [ ] Offline/PWA: airplane-mode checks pass for checklist, cheque tips + audio, scheme filter, language switch
- [ ] Privacy/security: CSP + headers verified; no app cookies; cookieless aggregate Cloudflare Web Analytics page views only; no custom events
- [ ] Report email and Hindi reviewer placeholders replaced with actual values before launch; about/privacy/report options present
- [ ] Tested on at least one real Android phone and one real iPhone
- [ ] 10-tester round passed per SPEC §11 G11; owner go/no-go recorded

## Timeline (17 Jan 2027 target; planning dates per SPEC §12.2)

| Dates | Milestone |
|---|---|
| 29 December | SPEC v3 + amendment approved; Direction B approved; FLOWS approved at Gate 2; task plan drafted |
| 30–31 December | Task plan approved; project scaffold/build foundation; source registry seeded; content verification starts; Hindi reviewer actual name entered by 31 Dec (replace `[Real Name]`) |
| 1–3 January | Verify facts/URLs/fees/scheme rules; EN + HI complete and Hindi-reviewed; **content freeze Sun 3 Jan 18:00 IST** |
| 4–6 January | Audio scripts frozen Mon 4 Jan; pre-render/record + EN/Hinglish QA; **audio cut-off Wed 6 Jan 18:00 IST**; build in parallel |
| 4–9 January | Build the static PWA; **RC1 Sat 9 Jan 18:00 IST** |
| 10–11 January | Userbot verification; bug fixes; zero blocker/critical by Mon 11 Jan 18:00 IST |
| 12 January | Fix verification and RC2; tester-round readiness |
| 13–14 January | 10-tester round (D6) |
| 15 January | Triage/fix tester findings; re-verify/re-review/re-QA changed content |
| 16 January | Final gate review G1–G12; owner go/no-go |
| 17 January | Target launch if go/no-go passed (otherwise hold and set a new date) |
| 16 February 2027 | First full re-verification; then 30-day / 90-day cycles + weekly link check |

If a date slips, quality gates stay; use SPEC §12.4 P1/P2 only at their triggers with owner sign-off, or move the date. Never cut checks to save a date.
