# FormPilot — TASKS and status

Single source of truth for progress. A new session or model should read this first, then `docs/ORCHESTRATION.md` and the frozen `docs/SPEC.md`.

Last updated: 29 Dec 2026

## Stage status

| Stage | Owner | Status |
|---|---|---|
| 1. Grill → `docs/SPEC.md` | Griller | **Approved & frozen** 29 Dec 2026 |
| 2a. Design → `docs/DESIGN.md` | Design | IN PROGRESS — owner must pick a direction |
| 2b. UI/UX → `docs/FLOWS.md` | UI/UX | Blocked on design direction approval |
| 3. Plan → tasks below | Orchestrator | Pending |
| 4. Build | Backend, frontend | Pending |
| 5. Verify | Userbot, bugfixer | Pending |
| 6. Real users | Owner + 10 testers | Pending |
| 7. Launch | Owner | Target 12 Jan 2027 |

## Owner decisions (D1–D5 approved; D6–D8 due 3 Jan)

- D1: Content owner & human source verifier = Dhairya Pratap Solanki. **TODO:** confirm actual Hindi reviewer name (placeholder in SPEC).
- D2: 4 workflows approved; Scheme Translator out; Passport first cut if unverified by 4 Jan.
- D3: Cloudflare Web Analytics + Cloudflare Pages (owner Dhairya). **TODO:** provide monitored report email (placeholder in SPEC).
- D4: Independent guide; no emblems/"official" claims; no "Aadhaar" in brand/logo; no payments/ads.
- D5: EN + HI (Devanagari text, Hinglish audio); pre-rendered audio at build (Kokoro-82M Apache-2.0 or self-recorded); hide Listen if not ready by 5 Jan.
- D6–D8: due 3 Jan — tester recruitment/consent, post-launch re-verification owner, launch gates acceptance.
- Non-blocking: owner to run 3 short user calls 1–3 Jan and log anonymised notes here.

## Tasks

| ID | Stage | Task | Depends on | Done check | Status |
|---|---|---|---|---|---|
| T-001 | Plan | Create build task breakdown in this file | Design + Flows approved | Every task small with a done check | Todo |

## Later (ideas parked after spec freeze)

- Scheme & Policy Translator — static cards, timed to 2027–28 scholarship cycle
- More Indian languages; Latin-script Hinglish
- Share image cards
- Standalone cheque workflow (V1 has one cheque-basics section inside bank-account)
- Any feature needing inputs/accounts/backend/third-party scripts requires a new spec
