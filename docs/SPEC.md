# Samjho — V1 Product Spec

Status: **APPROVED and FROZEN v3 · 29 Dec 2026** (post-approval owner amendment recorded 29 Dec 2026 — see §0.5)
Approved by: **Dhairya Pratap Solanki**, Owner · 29 Dec 2026
Author: Griller · Owner: Dhairya Pratap Solanki
Working name: **Samjho** (Devanagari: **समझो**) — provisional until the owner confirms name availability and trademark.
Working tagline: **Samjho. Check. Then go.** — provisional; no Hindi tagline variant is invented (any Hindi variant waits for the fluent Hindi reviewer).
Supersedes: earlier drafts of 29 Dec 2026 (v1, v2)
Target launch: **17 Jan 2027 — a quality-gated target only.** V1 launches only when the gates in §11 pass; the owner sets the final launch date at go/no-go (§12). Quality is never traded for the date.
Rules, roles and gates: `docs/ORCHESTRATION.md`. **This file is frozen v3; §0.5 records the owner-approved name, tagline and design amendment without unfreezing scope.** Anything not in it is Later. Future new ideas go to Later via `docs/TASKS.md`; changing V1 requires a new approved spec revision.

Now that v3 is approved and frozen, the orchestrator and design reconcile `docs/TASKS.md`, `docs/ORCHESTRATION.md`, `docs/DESIGN.md` and `docs/FLOWS.md` to this file; this spec edits none of them. No app code has been written.

---

## 0. Approval block — APPROVED and FROZEN 29 Dec 2026

Owner approved and froze this v3 on **29 Dec 2026**. D1–D5 are recorded (§0.2), Q1–Q4 are resolved (§0.3), and D6–D8 remain open as scheduled (§0.4). Design can proceed on this frozen spec. This v3 replaces v2's "no launch date" and earlier workflow options with the owner's exact three-feature V1 and brings back 17 Jan 2027 as a **target** under a quality-first rule. Future new ideas go to Later via `docs/TASKS.md`; any change to V1 requires a new approved spec revision.

**Post-approval owner amendment (29 Dec 2026):** the owner approved the working name **Samjho** (समझो), working tagline **Samjho. Check. Then go.**, and the design/build decisions recorded in §0.5. This is an amendment recorded against frozen v3; D1–D5, Q1–Q4, the `[Real Name]` / `[your-real-email]` placeholders and D6–D8 status are unchanged.

### 0.1 What changed in v3

| # | Change | Effect |
|---|---|---|
| 1 | **V1 is exactly three features**: (a) one Visit-Ready Guided Checklist for a first bank account (KYC/bag check, official fees, scam/OTP red flags inside it), (b) one Interactive Cheque Walkthrough (blank cheque illustration, 8 tappable fields, EN + HI Devanagari tips, EN + Hinglish audio), (c) a Lean Scheme Decoder (exactly 5 schemes, verified fields, on-device age/gender/status filter). | Aadhaar Update, PAN, Passport, standalone Fee & Scam Guard, field glossary, form help, share, extra schemes/languages and everything else are in **Later** (§3.2). |
| 2 | **D1–D5 recorded as owner decisions.** | No longer open; Design is not blocked by them. The Q4 tokens `[Real Name]` and `[your-real-email]` are still placeholders and must be replaced with actual values before Hindi review / About / launch (§0.3). |
| 3 | **17 Jan 2027 is the target again — as a planning date only.** | Q3 accepted the target schedule (§12.2) and pre-approved P1–P2 contingent cuts (§12.4). No quality gate may be cut to hit the date; if the gates are not met, launch is held. |
| 4 | **Audio conflict resolved (D5 vs feature b).** | Q2: **HOLD launch if cheque audio is not ready**; hide Listen only with the owner's explicit sign-off. The D5 fallback remains recorded. |
| 5 | **UNVERIFIED-hides hard rule stays and is sharpened.** | `status` field in data, allowlist build, validator, renderer guard, negative tests. Users never see the word "UNVERIFIED", a badge or a placeholder. |
| 6 | **Older v1/v2 decisions and scope assumptions withdrawn.** | Earlier D9–D13, the earlier "must-cut to hit 17 Jan" package, earlier multi-workflow scopes and the earlier launch date are gone. |
| 7 | **Approved and frozen 29 Dec 2026.** | Q1–Q4 resolved (§0.3); D6–D8 remain open as scheduled (§0.4); future new ideas go to Later via `docs/TASKS.md`. |

### 0.2 Recorded owner decisions (D1–D5)

| # | Owner decision (recorded) | Placeholder / note |
|---|---|---|
| **D1** | Content owner and human source verifier = **Dhairya Pratap Solanki**; Hindi reviewer = **`[Real Name]`**. | `[Real Name]` is a placeholder token recorded per Q4, not a real person. It must be replaced with the actual reviewer's name before Hindi review starts (target 31 Dec 2026). Without an actual named reviewer, no Hindi is claimed and V1 cannot launch. |
| **D2** | **Updated V1 scope = exactly the three features in §3.1 and §4**: (a) First Bank Account Visit-Ready Guided Checklist (KYC/bag check, official fees, scam/OTP red flags inside the one checklist; no separate Fee & Scam Guard feature); (b) Interactive Cheque Walkthrough; (c) Lean Scheme Decoder with exactly 5 schemes. Everything else is Later. | Q1 resolved: the final 5 schemes are `pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby` (§4.3) and the 8 cheque fields are approved as written (§4.2). All scheme facts are UNVERIFIED until human verification. |
| **D3** | Static hosting = **Cloudflare Pages**; **cookieless aggregate analytics only** (Cloudflare Web Analytics, page views only — no custom events, no app cookies, no filter/ticks/audio events); monitored report email = **`[your-real-email]`**. | `[your-real-email]` is a placeholder token recorded per Q4, not a real email. It must replace the token and be on About and actively monitored before launch (target 2 Jan 2027). No substitute email is invented. |
| **D4** | **Approved as written:** independent guide; no government emblems or logos and no "official" claims; no "Aadhaar" in brand, logo or domain; no payments; no ads or sponsors; no bank or scheme logos. | Trust stance unchanged (§7.6). |
| **D5** | **EN + HI** (Devanagari text, natural Hinglish audio), pre-rendered at build time (Kokoro-82M Apache-2.0 or self-recorded; no runtime AI speech); owner-recorded fallback: **hide Listen if audio is not ready by the cut date**. | **Cut date: Wed 6 Jan 2027, 18:00 IST** (16 clips, or 12 under an approved P1, QA-signed). **Q2 resolved:** the approved default is to **hold launch** if cheque audio is not ready; the D5 "hide Listen" fallback is used only with the owner's explicit written sign-off, as a scope change. |

### 0.3 Resolved owner items (Q1–Q4) — approved 29 Dec 2026

| # | Resolution recorded | Effect / condition |
|---|---|---|
| **Q1 — RESOLVED** | The final 5 schemes are **`pm-usp-csss`**, **`aicte-pragati`**, **`eshram`**, **`pm-internship`**, **`pmsby`**. Label `pm-usp-csss` as PM Uchchatar Shiksha Protsahan — Central Sector Scheme of Scholarship for College and University Students. The 8 cheque fields are approved as written (§4.2): `date`, `payee`, `amount-figures`, `amount-words`, `crossing`, `signature`, `cheque-number`, `micr-band`; "strike out OR BEARER" is covered inside the crossing/payee tip. | Every scheme fact, name, amount, age/gender/status mapping and URL stays **UNVERIFIED and hidden** until human verification. Replacing a scheme or field now needs a new approved spec revision; no silent swap. |
| **Q2 — RESOLVED** | Approved spec default: **HOLD launch if cheque audio is not ready.** Fallback to hiding Listen only with the owner's explicit written sign-off. | A text-only fallback is a written scope change, removes all Listen controls, amends G4 for audio only, and never waives any other gate. |
| **Q3 — RESOLVED** | Accepted the **17 Jan 2027 target schedule** (§12.2) with **pre-approved P1/P2 contingent cuts** (§12.4), usable only if their trigger dates are missed. | No compromise on quality gates. If P1/P2 are insufficient, move the launch date. Only P1/P2 are pre-agreed; anything else needs a fresh owner decision. |
| **Q4 — RECORDED; PLACEHOLDERS STILL REMAIN** | Hindi reviewer = **`[Real Name]`**; monitored report email = **`[your-real-email]`**. | **Flag:** these tokens are still placeholders, not real values. They must be replaced with actual name/email before Hindi review, About and launch (targets: name 31 Dec 2026; email 2 Jan 2027). Do not invent real values. `[Real Name]` appears in About/credits; `[your-real-email]` appears in About and is monitored. |

**Still open — D6–D8 (do not block Design):**

- **D6 — tester profile, recruitment and consent** — by 2 Jan 2027 (before the 13–14 Jan tester round). Proposed: 10 testers aged 18+, at least 5 women, a mix of students and early workers, Android and iOS, at least 2 Hindi-first, at least 1 low-end Android; minors are not tested; consent recorded; optional 1-week follow-up with consent.
- **D7 — post-launch review owner and re-verification cadence** — by 2 Jan 2027 (before launch). Proposed: owner is review owner; first full re-verification by 16 Feb 2027 (30 days after target launch; shifts with actual launch), then 30-day recheck of fees/links/scheme rules and 90-day recheck of steps/cheque tips, plus a weekly automated link check.
- **D8 — accept the §11 launch gates and the rule "launch waits for gates"** — by 3 Jan 2027 (before build).
- The 3 short owner-run user calls are optional and non-blocking.

### 0.4 Withdrawn from earlier drafts

- v2's "no launch date" rule — replaced by a 17 Jan 2027 target with the quality-first rule and no gate cuts.
- Earlier open D9–D13 and v1's "must-cut to hit 17 Jan" package — withdrawn, replaced by Q1–Q4 and §12.4.
- Earlier multi-workflow V1 scopes, Aadhaar/PAN/Passport in V1, field glossary, per-workflow Form Help, standalone Fee & Scam Guard, scheme translator, Share, checklist/scheme audio, and the earlier launch date — all gone from V1.

### 0.5 Post-approval owner amendment (29 Dec 2026)

These owner-approved decisions amend the frozen v3 without changing V1 scope, D1–D5, Q1–Q4, placeholders or D6–D8 status.

| Topic | Recorded decision |
|---|---|
| **Working name** | **Samjho** (Devanagari: **समझो**) — provisional until the owner confirms availability and trademark. All product references use Samjho. |
| **Working tagline** | **Samjho. Check. Then go.** — provisional. No additional translation is invented; any Hindi tagline variant waits for the fluent Hindi reviewer's sign-off. |
| **Single brand config** | The app name, tagline, and PWA manifest `name` / `short_name` come from **one config source** consumed by the UI header, PWA manifest, page metadata and About. Renaming or changing the tagline must require editing only that one source — no scattered app-name or tagline strings. No framework or file path is prescribed. |
| **Design direction** | **Direction B (Margin)** is chosen. |
| **Dark palettes** | Dark palettes are reserved but **not wired** in V1; dark mode remains Later. |
| **Fonts** | Self-hosted fonts are capped at **90 KB total** with system fallbacks. |
| **Brand mark / wordmark / tagline** | Provisional pending the owner's name availability and trademark check. |
| **Hindi drafting and review** | Hindi drafts may proceed, but **no Hindi text ships** until the fluent Hindi reviewer signs off (D1, G3). The reviewer placeholder `[Real Name]` still applies. |
| **UI copy and counts** | UI copy must **not hard-code cheque-field or scheme counts** anywhere; it describes the feature, so a P1 field trim or scheme-card change needs no copy edit. |
| **Share and export** | No share button and no image export in V1; both remain Later. |
| **Cheque illustration** | Clearly marked as **SAMPLE** and contains no real bank name, logo, account details, customer name, signature or security-feature mimicry (see §4.2, G4). |

---

## 1. Verdict

V1 is now the smallest version of Samjho: **three features**. One visit checklist (open your first bank account), one object explained properly (a blank cheque), and five scheme cards with the catch attached. Everything else is Later. That is the right cut: it is buildable and verifiable by one content owner plus one Hindi reviewer, and it puts the effort into accuracy rather than breadth.

Quality comes before 17 Jan. The date is a real target with a real schedule (§12), not a reason to skip verification, Hindi review, audio QA, accessibility, offline tests, or the 10-tester round. If the gate dates slip, the owner uses §12.4 P1–P2 if they choose to, or moves the date.

The main risk is **pressure on one verifier in a short window**. Five schemes, a bank checklist and eight cheque tips must each be checked against official sources in both languages before the 3 Jan content freeze. The other standing risk is the Scheme Decoder being misheard as an eligibility decision; the wording, the always-visible catch and the tester comprehension question exist to prevent that.

**What would make me kill it (or hold launch):** testers cannot complete the three core tasks; they still read the decoder as an eligibility guarantee after copy fixes; any unverified claim is in the bundle; the walkthrough lacks QA-passed English and Hinglish audio without explicit owner sign-off; or accessibility, offline or privacy checks fail.

**What V1 is:** one static, offline-ready PWA with three features and two support pages, in English and Hindi, no account, no backend, no text inputs, no personal IDs stored, no AI, no payments, no ads, and cookieless aggregate page views only.

---

## 2. Who it is for, and the five questions

### 2.1 Who exactly is this for?

Not "Indian Gen Z / young adults 18–25". That is roughly 200 million people, which is not a user.

The V1 user is **an 18–21-year-old doing a first adult paperwork task** (and up to 24 for the scheme decoder): most likely a student or first-internship starter in a tier-2 or tier-3 town; on an Android phone (often 3–4 GB RAM, prepaid 4G, may share the phone with family); fluent in spoken Hindi/Hinglish and okay with simple English; uses UPI and YouTube daily; has never opened a bank account, filled a cheque or checked a scheme's fine print; earlier official errands were done by a parent. They are on a deadline (admission, stipend, internship), cannot afford a second trip, and are more likely than a young man to be told "bring your father" or "bring an affidavit".

For the cheque walkthrough they have just received a cheque book or been handed a cheque and do not want to get a field wrong. For the Scheme Decoder they are checking what money or cover exists in their own name, usually after a friend, a notice board or a WhatsApp forward mentions a scheme.

They are at home the night before, or at the counter, on mobile data, with a photocopy shop across the road.

Not the V1 user: NRIs; anyone who will hire an agent anyway; people who need legal or financial advice. Minors are not the target, though the decoder does not block them (§7.3). A real secondary user is the slightly older friend or sibling who looks at the phone with them — share is Later (§3.2).

### 2.2 What is the sharpest problem?

Not "information is unavailable". Information is everywhere and mostly stale, unsourced or interested. The sharp problem is **the failed visit and the rent-seeking around it**:

- People do not know the exact document set — original vs self-attested copy, photo spec, whether the address proof is in their own name — so they lose a day and a fare.
- The gap is monetised at the counter: "₹200 for the form", "share the OTP, I'll open it for you", "leave your original with me".
- The scheme version of the same problem: forwarded lists and listicles drop the catch (income limit, course, category, window), and people pay "application agents" or chase schemes they were never eligible for.
- A blank cheque is a small form with money attached; one wrong field, a missing crossing or a signature on a blank cheque can be costly.

They do not need a course on government policy. They need a **visit-ready checklist checked against the official source**, a **blank cheque they can read before signing**, and a **scheme card that shows the catch next to the benefit** with the official link and the date it was checked.

### 2.3 Why would they open it twice?

Honestly: most will not open it daily, and should not. Three uses are built in:

1. **Before the visit** — pack the bag, check the official fees, read the steps.
2. **At the counter or after** — a cheque field is unclear, an extra document is demanded, someone quotes a different price, or the visit splits across two days.
3. **Once or twice a cycle** — the Scheme Decoder, when a scheme is mentioned or a window opens.

Saved ticks (local only) and the Before / At the bank / After structure earn the second look. Streaks, daily tips and push notifications would not, and are cut. A fast exit is success.

### 2.4 Why would they send it to a friend?

In V1, they would not — **there is no share feature or image export**. That is a deliberate consequence of "exactly three features": spreading depends on word of mouth and the owner's networks, and sharing cannot be measured. Text share and image export are Later (§3.2); share text is the first Later candidate.

### 2.5 What do they use today?

| What they use | Good at | Where it fails | What we take |
|---|---|---|---|
| YouTube explainers (Hindi) | Warm, visual, shows the form | Often years old, sometimes agent-sponsored, no date, can't open it at the counter | Plain spoken language; one original simple diagram, never scans |
| Seniors, friends, family | Instant, trusted | One person's branch experience; confidently wrong; no sources | The tone of an older sibling who checked the rules |
| Bank staff, cyber café, agents | Do it for you | Cost, documents exposed, upselling, no receipt | Nothing. We do not compete on "doing it"; we link to official portals so self-service is possible |
| Official portals, PDFs, FAQs | Authoritative | Dense, English-heavy, deep links rot, no explanation | The source link and the date on every claim |
| WhatsApp forwards, coaching-centre lists, scheme listicles | Feel-good, fast | Outdated eligibility; income, course and category conditions dropped; affiliate links; no dates | Who it helps, benefit, the catch, date verified, official link — nothing else |
| ChatGPT and similar | Instant plain language | Confidently wrong about current fees, schemes and links; no dated source; no offline | Plain language only. No AI in the product |

The competition is not another app. It is the photocopy shop, the man at the gate and the forwarded scheme list. We only need to be right about the document list, the official fee and the scheme's catch, at the door, offline.

### 2.6 What can be cut?

The scope is already cut to three features. Anything outside them is Later (§3.2) and is not designed, built or tested in V1. New ideas go to Later; adding them needs a new approved spec revision. The only further cuts on the table are the trigger-based contingencies P1–P2 in §12.4, pre-approved in Q3 and applied only if their triggers are missed.

---

## 3. V1 scope — IN vs LATER

### 3.1 IN: exactly three features

V1 is **three features on one static PWA** plus two support pages. Nothing else is designed, built, tested or linked.

| # | Feature | What ships in V1 | Route |
|---|---|---|---|
| **a** | **First Bank Account — Visit-Ready Guided Checklist** | One workflow. Short reality check; 6–8 steps across Before you go / At the bank / After you leave; KYC Bag Check of 8–12 items with local-only ticks; official fees (2–4 rows); scam/OTP red flags (3–5 behaviours) and a complaint route; sources footer. EN + HI Devanagari text. No separate Fee & Scam Guard. (§4.1) | `/checklist` |
| **b** | **Interactive Cheque Walkthrough** | An original illustrated drawing of a **blank** bank cheque (SVG), not a scan and not a real form; clearly marked **SAMPLE**; 8 tappable fields; short plain-language tips in English and Hindi (Devanagari); pre-rendered audio in English and natural Hinglish for every tip; keyboard, screen-reader and touch accessible; works offline; no inputs. No real bank name, logo or account details. (§4.2) | `/cheque` |
| **c** | **Lean Scheme Decoder** | Exactly 5 schemes from static JSON. Each verified card shows who it helps, actual benefit, fine-print catch, verified official source link and date verified. Age, gender and status filter runs entirely on-device. No answers stored or sent; no eligibility guarantee. UNVERIFIED facts are hidden by a hard build and render rule. (§4.3) | `/schemes` |

**Support pages, not features:** `/` (home, links to the three features) and `/about` (who made it, how verification works, corrections contact, licences, "not a government website"). A 404 falls back to `/`. Both are described in §5.

**Boundaries fixed for V1:**
- The checklist owns KYC/bag check, official fees and scam/OTP red flags **inside itself**; there is no separate Fee & Scam Guard feature.
- Audio exists **only on the cheque walkthrough**; the checklist and scheme cards are text-only (audio elsewhere is Later).
- No share button or image export, no accounts, no text inputs, no uploads, no personal IDs stored.
- The Scheme Decoder checks only age, gender and status. Income, category, course, state, institution and dates stay as visible catches, not filters.

### 3.2 LATER — everything outside the three features

Everything below is **Later**. It is not designed, built, tested, linked or promised in V1. Adding any of it needs a new spec revision approved by the owner; it is not "polish" that can slip into build. Half-built pieces do not ship.

| Moved to Later | Note |
|---|---|
| **Aadhaar Update** workflow | Whole checklist: update types, online vs centre, documents, fees, rejection reasons. |
| **PAN** workflow | Whole checklist: new PAN, e-KYC vs form route, documents, fees, tracking pointer, correction/reprint. |
| **Passport** workflow | Whole checklist; the heaviest to verify. |
| Any other visit guide or second checklist | One checklist only in V1. |
| **Standalone Fee & Scam Guard** | Extended fee tables, scam-pattern library, per-task complaint guides, fee comparisons across banks. The bank checklist keeps only its bounded block (§4.1). |
| **Field glossary and form help** | Term list, term chips, glossary audio, per-workflow Form Help, form walkthroughs, field-by-field form guides, form-filling practice. |
| **Extra cheque fields** | `or-bearer`, `crossing-types`, `date-rules`, `cts-strip` (research ideas, not in V1). |
| **Cheque extras** | Depositing a cheque, clearing times, bounce consequences, cheque-book requests, UPI setup, a "fill a practice cheque" exercise. |
| **Audio beyond the cheque walkthrough** | Checklist steps, Bag Check, fee block, scheme cards; audio in languages other than English and Hindi. |
| **Share and growth** | Checklist text share, scheme share, image cards/image export, referral, custom install prompt/onboarding. |
| **Scheme Decoder extras** | More than 5 schemes; PM Vidyalaxmi and other candidates; saved schemes; deadline tracking or reminders; state/category/course/income filters; per-scheme routes or titles; scheme audio; application help; eligibility assessment; personalised recommendations. |
| **General extras** | Search; dark mode/themes (dark palettes reserved but not wired in V1); extra languages beyond English and Hindi; print/PDF export; in-app feedback form (V1 uses the monitored email); custom analytics events or outcome tracking (V1 is page views only); offline sync queue. |

**Nothing from earlier drafts is half-in.** Extra cheque fields are Later, not "pending a date"; the scheme count stays at exactly 5.

### 3.3 NEVER — not in V1 or Later without replacing D4 and the privacy model

- Accounts, login, profiles or cloud sync.
- Backend, server functions, database or APIs.
- Storing personal data or ID numbers (Aadhaar, PAN, account or cheque numbers, IFSC, MICR, date of birth, income, category).
- Text or ID inputs, file uploads, or camera, microphone, location and contacts access.
- AI: chatbots, runtime LLM text, runtime TTS, recommendation engines.
- Payments, ads, sponsors or affiliate links.
- Government emblems or logos, any "official" claim, "Aadhaar" in the brand/logo/domain, bank or scheme logos.
- Real form scans, real cheque images, tracing a real cheque, or mimicking security features.
- Eligibility verdicts or guarantees ("you are eligible", "guaranteed").
- Legal, financial or tax advice.
- User-generated content, chat or comments.
- Adtech, third-party tracking pixels, session replay, tracking cookies, selling data.
- Engagement dark patterns: streaks, daily tips, push notifications, email/SMS/WhatsApp alerts.
- Auto-playing audio.

### 3.4 What V1 loses vs earlier drafts (honest loss list)

- **Visit workflows:** down from four (or three) to **one** — first bank account. Aadhaar Update, PAN and Passport are not in V1.
- **Guard depth:** no standalone Fee & Scam Guard, extended red-flag library or per-task complaint guides. The one checklist keeps a short, bounded fee-and-refusal block plus its complaint route.
- **Form help:** no field glossary, no form walkthroughs, no form-filling practice. The cheque drawing is the only interactive explainer.
- **Reach:** no share button or image export, so spread is word of mouth only and cannot be measured in-app.
- **Audio:** only the cheque walkthrough has audio; checklist and scheme cards are text-only.
- **Schemes:** 5 only (text-only), no saved schemes, alerts, application help or filters beyond age/gender/status.
- **Finishing extras:** no search, dark mode, extra languages, custom install prompt or in-app feedback form.
- **Kept unchanged:** official sourcing with verified dates, English + Hindi, offline PWA, no login, no personal IDs, no text inputs, accessibility, and the UNVERIFIED-hides hard rule.

---

## 4. Feature detail

### 4.1 First Bank Account — Visit-Ready Guided Checklist (`/checklist`)

**What it is.** The single guided checklist for opening a first bank account. One route, one workflow; every section lives inside `/checklist`. No second checklist exists in V1.

| Section | What ships | Limit / rule |
|---|---|---|
| **Reality check** | Who this is for, and that a first account is usually one branch visit (labelled an estimate). | Short; verified where factual. |
| **Steps** | 6–8 numbered steps in three phases: **Before you go**, **At the bank**, **After you leave**. Each step ≤60 words, plain language, EN + HI text. | 6–8 steps. No field-by-field form help, no glossary. |
| **Bag Check (KYC)** | 8–12 items grouped **Must carry**, **Carry if you have it**, **Photos**. Each item tagged original / self-attested / photocopy / photo / optional. KYC identity and address-proof options are listed as document **types** (e.g. Aadhaar, PAN, passport, driving licence, voter ID — only those the verifier confirms are accepted). Originals vs copies, passport photos, and what to ask the bank. | 8–12 items. Document names only — never numbers, uploads or inputs. Native checkboxes; ticks saved locally; Reset control. |
| **Official fees** | 2–4 official cost rows (e.g. account opening, minimum balance / BSBDA rule, or another fee the verifier confirms), each with amount/rule, source link and date verified. A short "not an official fee" note (e.g. photocopy or shop charges) if verified. | 2–4 verified rows. No unverified price or amount; unverified rows are hidden at build. |
| **Scam and OTP red flags** | 3–5 behaviours written as "If anyone asks you to…" (e.g. share an OTP, PIN or CVV; sign a blank form; pay cash without a receipt; hand over your phone or leave originals with a middleman), plus **If it goes wrong**: the verified bank-grievance route and cyber-fraud route (1930 / cybercrime.gov.in, verified at content freeze). | 3–5 red flags + 1–2 verified complaint links. Inside the checklist, not a separate feature. |
| **Sources footer** | "Checked [date] from N official sources", with the source list and each item's verified date. | Every factual item maps to the source registry (§6). |

**Ticks and local state.**
- Ticks are checkboxes only. They save to `localStorage` key `samjho:checklist-ticks` (an array of item ids) so the user can close and return; a visible **Reset ticks** control clears them.
- No name, date, account, document number or note is ever asked for or stored. Ticks are never sent to analytics. A short note says ticks stay on this device and can be reset on a shared phone.
- Ticks work offline and never affect what content is shown.

**Gating and launch minimums.**
- Every step, bag item, fee row, red flag, link and source must be `status: "verified"` with `sourceIds`, `verifiedBy`, `verifiedOn`, `recheckBy` and `hiReviewedBy` (`[Real Name]`) before it ships. Unverified items are stripped at build and refused at render (§6.3); there is no "UNVERIFIED" badge, greyed row or coming-soon placeholder.
- Launch minimums: **≥6 steps, ≥8 bag items, ≥2 official fee rows, ≥3 red flags, 1 complaint route, sources complete** (the floors of the ranges above). Below any minimum, the checklist is hidden and V1 launch waits (or the owner invokes P2 only to trim to these floors from a larger draft — §12.4).
- Content beyond these caps is Later, not V1.

**Not in it:** field-by-field form help, a glossary, bank comparisons or "best bank" advice, UPI setup, loans, credit cards, insurance sales, tax, other workflows. Technical words are explained inline only when the explanation is verified and sourced.

### 4.2 Interactive Cheque Walkthrough (`/cheque`)

**What it is.** An original illustrated drawing of a **blank** bank cheque (SVG), not a scan and not a real form. The user taps a field, or its button in the list below the drawing, and reads or hears a short plain-language tip: what the field is, what to check before signing or handing it over, and one common mistake. Tips are in English and Hindi (Devanagari); audio is in English and natural Hinglish (§4.4). This is the only interactive explainer in V1 and the only feature with audio.

**Drawing rules.**
- Made for this project and credited in About. No scans, no tracing of a real cheque, no real bank name, branch, logo, account details, customer name, stamp or security-feature mimicry. Layout follows a typical Indian cheque, but is schematic; field tips carry the facts, not the drawing.
- The cheque is drawn **blank** (no filled payee or amount) and clearly marked **SAMPLE** with a visible **"Sample — not a real cheque"** label. Any pre-printed sample numbers (cheque number, MICR band) are obviously fictional, not a real account or person. No real-looking signature or real bank details. The page says: "This is a drawing to learn from. It is not a real cheque or a bank's form. Layout varies by bank."
- Nothing on the drawing is a link to a bank, and no field collects input.

**Fields — 8 required in V1.** Each field's tip ships only when its text is verified, Hindi-reviewed and its audio clip has passed QA.

| # | id | On the drawing | What the tip explains (verified before it can show) |
|---|---|---|---|
| 1 | `date` | Date line | Where the date goes; why not to leave it blank or sign an undated cheque; what to check about the date (any validity rule stated only if verified). |
| 2 | `payee` | "Pay" line | Write the exact name of the person or office being paid; no nicknames; when "self" or "cash" needs care. Covers striking out "OR BEARER" where it is printed on the cheque (with the crossing tip). |
| 3 | `amount-figures` | Amount box | Filling the figure box; matching it to the words; no alterations. |
| 4 | `amount-words` | Amount in words line | Writing the amount in words; where to begin and end; not leaving gaps. |
| 5 | `crossing` | Two parallel lines / "Account Payee" | What crossing and "A/c Payee" mean, why to cross a cheque, and striking out "OR BEARER" where it is printed (shared with the payee tip). |
| 6 | `signature` | Signature line | Sign as registered with the bank; never sign a blank cheque; never hand a signed blank cheque to anyone. |
| 7 | `cheque-number` | Cheque number | Where it is; why to note it in your own record (the app does not store it). |
| 8 | `micr-band` | MICR band at the bottom | What the bottom band is; don't write over it; what its parts mean; don't share cheque photos online. |

The four further field ideas listed in §3.2 are Later. Q1 is resolved: this 8-field set is approved as written, including the "strike out OR BEARER" instruction covered inside the crossing/payee tips. P1 (§12.4) is the pre-approved contingency that reduces it to 6 if the content freeze is at risk.

**Interaction and accessibility (summary; full rules in §9).**
- Selecting a field opens a panel with the tip in the current language, a **Listen** control for that tip (§4.4), and **Close**. No typing, inputs, drag, hover-only information or required animation.
- **Two paths to the same field:** touch/pointer hotspots on the drawing, and a list of field buttons below it in reading order. The list uses 44 px minimum targets and is the keyboard and screen-reader route. Hotspots are not in the tab order and are hidden from assistive tech to avoid duplicate controls. Activating either opens the same panel; the selected field is marked by outline plus text, never colour alone.
- Focus stays on the activating button; the panel is revealed with `aria-expanded` / `aria-controls`, its heading linked, and its opening announced politely. Close returns focus to the same button. No focus trap, no auto-scroll that loses reading position. The visible tip text is the transcript.
- Never autoplay. Audio controls are keyboard operable and labelled.

**Gating and launch minimums.**
- A field ships only when its tip is verified, Hindi-reviewed, and has English + Hinglish audio clips that passed QA. Unverified or audio-missing fields are absent from both the drawing controls and the list; no placeholder fields.
- **V1 launch gate:** all 8 fields present with both audio clips passing QA. Unless the owner invokes the pre-approved P1 contingency (6 fields, Q3) or explicitly signs off the D5 fallback (text-only, Q2) — a partial or silent walkthrough is not launched; V1 waits.
- During development, an incomplete walkthrough is not linked from Home.

**Offline.** The SVG is inline or same-origin; tips are in the verified content JSON; the walkthrough's audio is cached when `/cheque` is visited online (§8).

**Not in it:** depositing a cheque, clearing times, bounce consequences, cheque-book requests, bank-specific rules, a "fill this cheque" exercise, or field-by-field form help.

### 4.3 Lean Scheme Decoder (`/schemes`)

**What it is.** Exactly **five** schemes from static JSON, shown as cards. Each shipped card shows only verified content: **who it helps**, **actual benefit**, **the fine-print catch** (always visible, never behind a toggle), **verified official source link**, and **date verified**. Cards expand in place; there are no per-scheme routes.

**Approved picks — all five are UNVERIFIED until human verification (Q1 resolved).** No fact, name, amount, age or URL below ships until the owner verifies it against official sources. Unverified cards are hidden from users; a card missing any required fact does not exist in the build.

| id | Working name (unverified) | Who it might help (to verify) | Benefit to verify | Catch / fine print to verify | Filter it should exercise |
|---|---|---|---|---|---|
| `pm-usp-csss` | PM Uchchatar Shiksha Protsahan — Central Sector Scheme of Scholarship for College and University Students (official scheme name; verify) | College and university students (eligible streams, institutions and other conditions to verify) | Scholarship support (amounts and rates to verify) | Income ceiling, category/merit criteria, eligible courses and institutions, application window and renewal rules (all to verify) | status: student; gender: verify; age: verify |
| `aicte-pragati` | AICTE Pragati Scholarship for Girls | Girl students in AICTE-approved technical degree or diploma courses | Scholarship amount and duration | Female only; family income cap; approved institution/course; year-of-study limit | gender: female; status: student; age: verify |
| `eshram` | e-Shram | Unorganised, gig and daily-wage workers | Registration and the accidental-cover/benefit currently notified | Age limits (verify 16–59); who counts as an unorganised worker; Aadhaar and bank account needed; benefit amounts can change | status: working (gig, daily wage, unorganised or self-employed); age: verify; gender: any |
| `pm-internship` | PM Internship Scheme | Young people looking for an internship or first job | Monthly stipend plus one-time payment (verify) | Age band (verify 21–24); course and employment exclusions; selection process; current cycle; not a job guarantee | age: verify; status: student or looking for an internship/first job; gender: any |
| `pmsby` | Pradhan Mantri Suraksha Bima Yojana | Bank account holders | Accidental death / disability cover (verify amount) | Accidental only — not natural death or illness; auto-debit premium; age 18–70; bank account needed; annual consent/renewal | age: verify (18–70); status: any; gender: any |

- The five ids above are final per Q1. Every scheme fact, age/gender/status mapping and URL remains **UNVERIFIED** until human verification. PM Vidyalaxmi from an earlier draft is **Later** (narrower, institution-list-based eligibility).
- If the approved `pm-usp-csss` (or any other approved pick) cannot be fully verified, it is not shipped; the owner must approve a replacement by a new spec revision or the decoder is held — never a partial or unverified card.
- If the verifier finds an age/gender/status rule is simply not stated in the official source, it is recorded as **unspecified** (not guessed); that dimension then sends the scheme to "Check the rules" rather than excluding or promising anything. A rule may be recorded as "any" only when the verifier confirms there is no restriction.

**Filter — on-device only, no typing.**
- **Age:** an optional minus/plus stepper (buttons and a readout, 13–35). 13 is the lower bound because siblings share phones and some schemes start below 18; nothing is stored.
- **Gender:** Female / Male / Other / Skip (single choice).
- **Status:** Student / Looking for an internship or first job / Working (gig, daily wage, unorganised or self-employed) / Skip (single choice).
- Every question is optional. With no answers, all verified cards show in one list. Once an answer is given, cards are grouped:
  - **Doesn't look like it fits** — a verified age, gender or status rule is contradicted. This group is collapsed behind **Show all schemes** (always reachable, never deleted).
  - **Check the rules** — not contradicted, but the scheme has a verified condition outside age/gender/status (income, category, course, institution, bank account, window) or a filter question was Skip/Other/unspecified. Most schemes will land here; that is intended.
  - **May fit your answers** — not contradicted and no known condition outside the filter.
- Every results area carries: "This only checks age, gender and status. It does not check income, category, course, institution, state or dates. It is not an eligibility decision — open the official link." Fixed allowed wording; never "eligible", "ineligible", "qualifies" or "guaranteed" as a verdict in filter UI or headings. The card's catch stays visible in every group.
- The result count is announced in a polite live region; focus stays on the control used; no result depends on colour alone.

**State and privacy.**
- Filter answers, groups and the expanded card exist **in memory only**. They are not written to the URL, query string, hash, cookies, `localStorage`, `sessionStorage` or IndexedDB; not sent to analytics or any server; not included in any share (no share in V1). Reloading or leaving the page clears them.
- No per-scheme route or per-scheme page title: aggregate analytics sees `/schemes` only and cannot tell which card was opened.
- No accounts, profiles, saved schemes, alerts or reminders.

**Official links.**
- Each card's official source link is a verified official government portal URL from the source registry. No third-party, affiliate, shortened or redirect-tracking URLs. Link checked at build and weekly; opens in a new tab with `rel="noopener noreferrer"`; the visible text names the destination and says it opens the official portal in a new tab.
- Offline: cards and filter work from cache; an outbound link cannot. Tapping shows "You're offline — this link needs internet" and reveals the URL as selectable text.

**Gating and launch minimums.**
- A card is atomic: it ships only when name, who, benefit, catch, `fit` rules, official URL, source, `verifiedOn`, `verifiedBy`, `recheckBy` and `hiReviewedBy` are all present and verified. Unverified cards are stripped at build and refused at render (§6.3); no "UNVERIFIED" badge, greyed card or coming-soon card.
- **V1 launch gate:** exactly 5 verified cards for the Q1-approved picks, including `pm-usp-csss`. With fewer, the decoder is hidden (no route, no Home card) and V1 waits (or the owner approves a replacement by a new spec revision). Post-launch staleness rules are in §6.4.
- Audio is not part of the decoder in V1.

**Not in it:** an application portal, an eligibility assessment, an income/category/course/state checker, a deadline alert, a personalised recommendation, saved schemes, or anywhere that stores what the user selected.

### 4.4 Audio — cheque walkthrough only (D5)

- **Scope:** 16 required clips (12 if the owner approves P1) = 8 (or 6) cheque fields × 2 tracks (English, natural Hinglish). No other audio in V1; checklist and scheme audio are Later.
- **Script:** derived from the verified tip text. English is the approved English tip; Hinglish is a natural spoken adaptation of the approved Hindi tip. No new facts, no changed conditions, no omissions that alter meaning. The Hindi reviewer approves the Hinglish script and clips.
- **Production:** pre-rendered at build time only — Kokoro-82M (Apache-2.0) or self-recorded. No runtime AI voice, no browser speech synthesis in the product. Model/voice and licence are recorded in the audio manifest and credited in About.
- **QA gate (all required clips — 16, or 12 under P1):** listened to at 1× on a phone speaker; matches the approved script; intelligible; no truncation, added claims or meaning changes; mispronunciations fixed; loudness normalised. English signed off by the owner; Hinglish signed off by `[Real Name]`. The manifest records per-clip `qaEn` / `qaHi` (or owner + reviewer initials), duration, licence and checksum.
- **Playback:** one **Listen** control per field, playing the clip for the current UI language; switching language switches the tip text and audio language. Never autoplay. Keyboard-operable, labelled, with visible pause/stop; the visible tip text is the transcript. No audio for filter controls, ticks or navigation.
- **Size and offline:** mono 32–48 kbps MP3/AAC, total ≤3 MB for all required clips (16, or 12 under P1); precached when `/cheque` is visited online (§8). A clip that is missing from cache offline shows "Audio isn't saved offline — reconnect and open this page"; the tip text remains.
- **Cut date and fallback:** **Wed 6 Jan 2027, 18:00 IST.** If any clip is missing or fails QA by then, the approved default (Q2) is to **hold the walkthrough and launch** until all required clips pass. D5's recorded fallback (hide Listen, text-only walkthrough) is not used unless the owner explicitly signs off in writing; if invoked, it is a written scope change, the Listen controls are removed entirely (no broken controls, no placeholder), G4 is amended only for audio, and every other gate still applies.

---

## 5. Screens, routes and navigation

| Route | Screen | Contents | Notes |
|---|---|---|---|
| `/` | **Home** (support page) | One-line what-this-is, language toggle, three feature cards (Checklist, Cheque walkthrough, Scheme Decoder) with one-line descriptions, About link, "Independent guide. Not a government website." | A feature card renders only when that feature is complete and available; at launch all three are. No "coming soon". No custom install prompt (browser install only). |
| `/checklist` | **Guided checklist** | All §4.1 sections: reality check, steps, Bag Check with ticks, official fees, scam/OTP red flags + complaint route, sources footer. | Text only; no audio; no text inputs. |
| `/cheque` | **Cheque walkthrough** | SVG blank cheque clearly marked SAMPLE with visible "Sample — not a real cheque" label, 8 field hotspots, field button list, tip panel with Listen + Close, sources footer. | No inputs; no autoplay; works offline; no real bank name, logo or account details. |
| `/schemes` | **Scheme Decoder** | Age/gender/status filter, result groups, "Show all schemes", 5 cards that expand in place with who/benefit/catch/official link/date verified, fixed disclaimer. | Filter state memory-only; no per-scheme route. |
| `/about` | **About** (support page) | What Samjho is and is not; how verification works ("we hide anything we cannot verify" — described in plain language, never with an "UNVERIFIED" label); corrections contact `[your-real-email]`; Hindi reviewer `[Real Name]` once confirmed; licences/credits (SVG, audio model/voice, fonts); plain-language privacy summary; under-18 note. | Not a government website; no "official" claims; no form. |

**404:** static fallback to `/`. Unknown routes do not expose content.

**Global chrome.**
- **Header:** **Samjho** wordmark and working tagline **Samjho. Check. Then go.** where shown (both read from the single brand config; provisional, §0.5), no "Aadhaar", no emblem, Home / About links, language toggle **English / हिंदी**. No search, no account, no share, no menu clutter.
- **Single brand config:** the app name/tagline and PWA manifest `name` / `short_name` come from one config source consumed by the UI header, PWA manifest, page metadata and About. Renaming or changing the tagline must require editing only that one source. Hindi tagline variants wait for the fluent Hindi reviewer.
- **UI copy:** never hard-codes cheque-field or scheme counts; it describes the feature, so a P1 field trim or scheme-card change needs no copy edit.
- **Footer:** "Independent guide. Not a government website.", About link, corrections contact on About. Per-feature sources footer with "Checked [date] from N official sources".
- **Language:** English default; toggle switches all UI and content, updates `<html lang>`, and persists only as `samjho:lang`. Audio language follows the toggle. Hindi text is Devanagari; Hinglish is spoken audio only.
- **Offline banner:** when the browser is offline, a small non-blocking banner says "Offline — showing your saved copy." Outbound links explain they need internet and show the URL as selectable text.
- **Hidden features:** if a feature is unavailable (unverified or stale below its floor), its card and links are **absent**; no placeholder or "coming soon". A direct URL shows a neutral "being re-checked" notice with a link home and no unverified facts.
- **No other routes:** no `/terms`, `/form-help`, `/g/*`, `/steps`, `/bag`, `/fees`, `/schemes/{id}`, no preview route in production.

---

## 6. Data and content model

### 6.1 Static build and source registry

- All content is static JSON/TS in the repository, validated and compiled at build time, and deployed as static files to Cloudflare Pages. No CMS, no backend, no database, no runtime content API.
- `content/sources.json` is the shared source registry. Every fact, fee, URL, rule and tip references one or more source ids.

```json
{
  "id": "src-example",
  "title": "Official page title",
  "publisher": "Issuing authority",
  "url": "https://official.example.gov.in/...",
  "official": true,
  "checkedOn": "YYYY-MM-DD",
  "checkedBy": "DPS"
}
```

- Sources must be **official** government / regulator / official portal pages (or an official bank/authority page where that is the primary source), on HTTPS, from the owner-maintained official-domain allowlist. No blogs, listicles, coaching sites, affiliates, shorteners or third-party summaries. Prefer stable official landing pages over brittle deep PDFs; every URL is link-checked at build and weekly.
- Placeholders like `example.gov.in` above are schema illustrations, not real links — the validator rejects example domains.

### 6.2 Item schemas and the `status` field

Every fact-bearing item (checklist step, bag item, fee row, red flag, complaint link, cheque tip, scheme card) carries:

```json
{
  "id": "cheque.signature",
  "status": "unverified",
  "text": { "en-IN": "...", "hi-IN": "..." },
  "sourceIds": ["src-example"],
  "verifiedBy": null,
  "verifiedOn": null,
  "recheckBy": null,
  "hiReviewedBy": null
}
```

- `status` is `"unverified"` or `"verified"`. **Only `"verified"` can be built into anything users can reach.** A missing source, date, reviewer or translation means the item is unverified, whatever the field says.
- `verifiedBy` initials, `verifiedOn` date and `recheckBy` date are required on every verified item. `hiReviewedBy` (the named Hindi reviewer) and a Hindi review date are required on every verified item with Hindi text.
- **Scheme extras:** `who`, `benefit`, `catch` (each localized `en-IN` / `hi-IN`), `fit`, `officialUrl`. `fit` stores the verified filter rule per dimension: explicit age bounds or `null` (not stated — treated as unspecified, never guessed as "any"), gender (`"any" | "female" | "male" | "other" | "unspecified"`), status (array from `"student" | "working" | "job-seeking" | "any" | "unspecified"`). Every dimension must be source-confirmed or explicitly recorded as unspecified. Cards are atomic: no partial scheme cards.
- **Cheque extra:** each of the 8 fields (6 under an owner-approved P1) references its two audio entries in `content/audio/manifest.json`. Audio entries record `fieldId`, `lang` (`en` / `hi`), `src`, `scriptHash`, `qaBy`, `qaOn`, `licence`, `durationSec`, `sizeBytes`. The manifest must have 16 unique entries (8 fields × 2 languages; 12 under an owner-approved P1), English QA by the owner and Hinglish QA by `[Real Name]`; total size ≤3 MB. (If the owner invokes the D5 fallback, the manifest is empty and a written owner waiver is recorded with the spec — it is not a silent pass.)
- **Checklist extras:** items carry `section`, `order`, and for Bag Check `group` and `docTag` (original / self-attested / photocopy / photo / optional); fee rows carry the verified amount/rule string and source; red flags are text-only.
- **No user data** is stored in any content file.

### 6.3 UNVERIFIED means hidden — the hard rule

A user must never see an unverified fact, fee, URL, scheme claim, tip or translation. There is no "UNVERIFIED" badge, greyed item, "coming soon" card or placeholder. Hidden means **absent from the user interface and the shipped bundle**. Five layers enforce this:

1. **Marking in data.** Drafts carry `status: "unverified"`. Only the verifier flips it to `"verified"` after checking the source; the Hindi reviewer adds `hiReviewedBy`; audio QA adds the manifest signatures. Absence of metadata is never treated as verified.
2. **Validator (CI and release).** The content validator fails the release if any required item is not verified; any `recheckBy` has passed; any source id is unresolved; any URL is non-official, malformed or fails the link check; any Hindi text lacks `hiReviewedBy`; any shipped string contains `UNVERIFIED`, `TODO`, `TBD`, `lorem`, `placeholder` or "coming soon"; any audio clip is missing or fails the required clip count (16, or 12 under an owner-approved P1), size or licence rules; or a feature is below its launch floor (unless a written owner waiver for that gate is recorded).
3. **Allowlist build.** The compiler copies **only** verified, in-date, fully reviewed items into the shipped content and pages. Unverified items are omitted entirely, not hidden with CSS. No feature route or Home card is generated while the feature is below its launch minimums (or locked by an owner waiver).
4. **Render guard.** UI components accept only verified records and render nothing for anything else. There is no production UI state that displays unverified content — not even for debugging. The guard is defence in depth against a build mistake.
5. **Tests.** Automated tests render a fixture with unverified items and assert an empty DOM; scan built HTML/JS/JSON for forbidden strings and for any `"status": "unverified"`; confirm incomplete features have no route or Home card; and test the runtime staleness rules (§6.4). A preview of unverified data is local-only and never deployed.

### 6.4 Freshness, staleness and hiding

- **Recheck windows (defaults, set per item by the verifier):** fees, official URLs, scheme facts and scheme rules: **30 days**; steps, KYC items, red flags, complaint links and cheque tips: **90 days**. Weekly automated link checking reports broken or moved URLs to the owner.
- **At build:** a release fails if any shipped item is past `recheckBy`, any source link fails, or a source link check is older than 7 days.
- **At runtime (cached/offline copies):** the page compares the device date with each item's `recheckBy`; expired items are not shown. Users never see stale content alongside a warning — stale means hidden.
  - **Cheque:** expired fields are hidden from drawing controls and the list. If fewer than 6 fields remain, the walkthrough route and Home card are hidden (direct URL shows a neutral notice, no stale tips). UI copy never hard-codes field counts.
  - **Schemes:** an expired card is hidden. If fewer than 3 verified cards remain, `/schemes` and its Home card are hidden (direct URL shows a neutral notice). UI copy never hard-codes scheme counts.
  - **Checklist:** expired items are hidden. If steps <6, bag items <8, fee rows <2, red flags <3, or the complaint route is missing, the checklist route and Home card are hidden (direct URL shows a neutral notice).
  - **Neutral notice:** "Some details are being re-checked, so they are hidden until verified. Check the official source or come back later." No stale fact, no count, no placeholder.
  - **Home:** cards and links exist only for available features.
- **Corrections before expiry:** the owner rebuilds and redeploys promptly (target ≤48 hours of a credible report) after re-verifying; the disputed item is hidden until then. Post-launch cadence is §12.1. If the owner is unavailable, items expire and hide automatically — users see less, never stale or unverified content.

### 6.5 Local state only

- The only `localStorage` keys are **`samjho:lang`** (`"en-IN"` or `"hi-IN"`) and **`samjho:checklist-ticks`** (an array of verified bag-item ids; unknown ids are ignored). Reset ticks deletes the ticks key.
- No `sessionStorage`, no cookies set by the app, no IndexedDB, no other keys. Scheme filter answers, groups and expanded cards exist in memory only. Service-worker Cache Storage holds static assets, content and audio only — no user data. Local ticks are not personal information but can reveal which documents a user holds on a shared phone; the checklist says so and offers Reset.

### 6.6 Static deployment and security headers

- Cloudflare Pages, static output only: no Pages Functions, no edge functions, no server-side redirects that log or track. HTTPS only, one canonical domain.
- Strict security headers configured and tested: Content-Security-Policy with `default-src 'self'`, scripts/images/media/styles/fonts from self (plus only the Cloudflare Web Analytics beacon endpoints), `connect-src` restricted to self + Cloudflare analytics, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'none'`, `object-src 'none'`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` disabling camera, microphone, geolocation, payment, USB and similar APIs. No third-party embeds, fonts (self-hosted or system stack), scripts or iframes beyond the analytics beacon.
- No app-set cookies, no cookie banner. Cloudflare Web Analytics is cookieless and aggregate (D3, §7.4).

---

## 7. Privacy, safety and trust

### 7.1 What we never collect or ask for

- No accounts, profiles, names, emails, phone numbers or logins. No Aadhaar, PAN, account, cheque or card numbers, IFSC, MICR, date of birth, income, category or address.
- No free-text or ID inputs, no file uploads, no camera, microphone, location or contacts access, no payments, no chat, no user-generated content, no ad IDs.
- The checklist lists KYC document **types** only; ticks stay in local storage. Scheme filter answers stay in memory. Neither is transmitted anywhere.
- No backend, database or server API. Cloudflare Web Analytics is cookieless aggregate page views only (§7.4). Every feature is fully usable without giving any personal information.
- Local storage is limited to the two keys in §6.5.

### 7.2 UNVERIFIED means hidden — the user promise

- No unverified fact, fee, URL, scheme claim, tip or translation ever reaches a user; there is no "UNVERIFIED" label, placeholder or coming-soon screen.
- Enforcement is §6.3 (data `status`, validator, allowlist build, render guard, tests), feature floors (§4), runtime staleness (§6.4), and launch gates G1–G2 (§11).
- Every factual item shown carries its source link and verified date in the feature's sources footer; About explains the rule in plain language.
- If verification cannot be completed for a required item, the item is hidden and the affected feature is held — never softened with a disclaimer.

### 7.3 Under-18 users and safety

- Minors are not the target audience, but the app does not block them: no data is collected, no accounts, no chat, no uploads, no payments, so there is nothing to sign up for or leak. The decoder's age stepper starts at 13 because siblings share phones and some schemes (e-Shram, to verify) may start at 16; nothing selected is stored.
- Safety risks addressed:
  - **Financial scams / OTP fraud:** the bank checklist carries the scam/OTP red flags (never share OTP/PIN/CVV, never sign a blank form, never pay cash without a receipt, don't hand over your phone) and the official complaint routes.
  - **Strangers / agents:** no chat, no contact forms, no agent directory, no user-to-user features, no phone numbers collected.
  - **Outbound links:** only verified official portals, shown as external destinations opening in a new tab, with no redirects or tracking parameters; offline they show the URL as text instead.
  - **Data exposure:** no fields to fill, no uploads, no location, no contacts; no data to breach.
  - **Commercial pressure:** no ads, affiliate links, sponsorships, loot-box style mechanics, streaks or notifications.
- Testers must be 18+ (D6); minors are not interviewed or recorded.
- About carries a short, verifier-checked note: "Under 18? A parent or guardian is usually needed for a bank account — ask the bank. Some schemes have different age rules."
- Any future feature that needs personal data is out of scope under §3.3 and needs a privacy review plus a new spec revision.

### 7.4 Cookieless aggregate analytics only (D3)

- **Cloudflare Web Analytics only:** cookieless, aggregate page views per route. No custom events. No tracking of filter answers, checklist ticks, audio plays, link clicks or time on page. No cookies, no localStorage, no IndexedDB, no fingerprinting by the app, no session replay, no heatmaps, no adtech, no A/B testing.
- Aggregate page views tell us which screens are opened, not who opened them or what they did. That limitation is accepted: everything else comes from the 10-tester round (§11) and corrections emails.
- No analytics IDs are created or stored. The privacy summary on About says this plainly. No consent banner is needed because nothing non-essential is stored or tracked; if the host or a jurisdiction requires a notice, the owner's review covers it before launch.
- When offline, the beacon does not load and nothing is queued.

### 7.5 Outbound links and third parties

- Outbound links exist for scheme official sources, checklist source/complaint pages, and About's official references. Only verified official URLs from the registry; no third parties, blogs, affiliates, shorteners or open redirects; no tracking parameters added.
- Each external link opens in a new tab with `rel="noopener noreferrer"`, shows the destination domain, and is labelled "opens the official portal in a new tab". The surrounding text says "You are leaving Samjho — an official portal opens in a new tab."
- No third-party fonts, scripts (except the Cloudflare analytics beacon), embeds, maps, video or social widgets.

### 7.6 Independent trust stance (D4)

- Samjho is an independent guide. It is not a government website and is not affiliated with any government body, bank, scheme or portal. No government emblems or logos, no bank or scheme logos, no "official" claims about Samjho. "Official source" refers to the linked government/authority page, not to Samjho.
- "Aadhaar" never appears in the brand, logo or domain. No payments, ads, sponsors or affiliate links. No "best bank" or "best scheme" picks. Informational only — not legal, financial or tax advice.
- About names who runs it (Dhairya Pratap Solanki, with the Hindi reviewer `[Real Name]` once filled), explains verification and the hide rule in plain language (without printing an "UNVERIFIED" label), lists licences and credits, and gives the monitored corrections email `[your-real-email]`. Corrections hide a disputed item via rebuild (target ≤48h) and then re-verify; the official cyber-fraud route (1930 / cybercrime.gov.in) is shown where verified.

---

## 8. Offline-ready PWA

- **Shape:** static PWA — web app manifest (`name` / `short_name` from the single brand config; working name Samjho, icons, `display: standalone`, `start_url: "/"`, language), service worker, and static hosting. The same config feeds the UI header, page metadata and About; no scattered app-name/tagline strings. No backend, no server rendering, no offline mutation queue. Installed via the browser's normal install UI; no custom install prompt or card.
- **Browser floor:** current Android Chrome/Edge/Firefox and desktop browsers; iOS/iPadOS Safari 16.4+. Without service-worker support the app still works online and ticks still save locally; it simply does not promise offline use.
- **What is cached and when:**
  - On first online load, the service worker precaches the app shell for all five routes, the CSS/JS/icons, the verified content JSON, and the cheque SVG (text-first; no audio yet). Offline navigation to any route works because all shells are precached; a navigation fallback serves `/`.
  - The 16 cheque audio clips (≤3 MB total) are precached in the background **when `/cheque` is opened online** (or when the installed app opens it). Home does not download audio. Tips are readable before audio finishes; if the user goes offline before caching completes, Listen shows "Audio isn't saved offline — reconnect and open this page" and the tip text remains.
  - No third-party resources are cached; outbound official links are never cached and always need the network.
- **Strategies:** cache-first for versioned/hashed static assets and the precached audio; versioned content bundle replaced atomically on update (never mix old HTML with new JSON). Only verified, in-date items exist in the cached bundle — offline mode cannot resurrect hidden content. Runtime staleness hiding (§6.4) still applies using the device date; a wrong device date can only hide content, never show stale or unverified content.
- **Updates:** a new service worker installs and waits. The user sees a "A new version is available — Refresh" banner; accepting activates the new worker, clears old caches and reloads. Never auto-reload mid-task. No background sync, periodic sync, push notifications or offline analytics queue.
- **Offline behaviour by feature:**
  - Home, About, language switch: work from cache.
  - Checklist: all sections and sources; ticks read/write locally and persist; Reset works.
  - Cheque walkthrough: SVG, all tips, Listen (if audio cached) in both languages.
  - Scheme Decoder: all verified cards, filter and groups work in memory; official link taps show the offline message and the URL as selectable text.
  - Analytics beacon: skipped offline, nothing queued.
- **Storage eviction:** if the browser evicts audio (or any cache), text content re-caches on next online load; missing audio is reported per §4.4. If content cache is evicted, the app needs one online open again.
- **Budgets and performance:** first-load HTML + CSS + JS + content + SVG + icons **≤500 KB gzipped** (excluding audio); audio **≤3 MB** for 16 clips; total initial offline cache **≤4 MB**. Self-hosted fonts, if any, total **≤90 KB** with system fallbacks; no blocking web-font loads. Lab target on a mid-range Android profile with throttled 4G: LCP ≤2.5 s, CLS ≤0.1. Text renders before audio caching starts.
- **PWA test:** G9 (§11) verifies installability, offline access after one online visit per feature and one `/cheque` visit, updates, language switch offline, outbound-link fallback, and budgets.

---

## 9. Accessibility

**Target: WCAG 2.2 AA across the three features and the two support pages.** Mobile-first, tested at 320 px wide and 200%/400% zoom; base text ≥16 px; text contrast ≥4.5:1 and UI/icon contrast ≥3:1; visible focus on every control; all targets ≥44×44 px; no information by colour alone; no horizontal scrolling at 320 px; no timing-dependent tasks; `prefers-reduced-motion` respected.

**Global.**
- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, ordered headings, skip-to-content link, descriptive page titles.
- `<html lang>` is `en` or `hi` matching the selected language; the language toggle is a labelled control with visible focus; changing it keeps focus on the toggle, updates the page without losing position, and updates the language attribute. Mixed-language terms inside Hindi text carry `lang="en"` where markup allows.
- All functionality is keyboard operable in a logical order; no keyboard traps; no hover-only or gesture-only actions; no auto-advancing carousels or timers.
- Status messages (language change, ticks reset, result count, offline link notice) use appropriate live regions without double-announcing.

**Cheque walkthrough.**
- SVG has an accessible name and short description and is treated as an image; hotspots are `aria-hidden`, not focusable, and used only for pointer/touch. The field button list below is the single keyboard/screen-reader control set, in reading order, with 44 px targets.
- Each field button is a real `<button>` with `aria-expanded` and `aria-controls` pointing at the tip panel. Activating one opens the panel; focus stays on the button; the panel follows the list in DOM order with a heading linked by `aria-labelledby`; a polite live region announces only "Tip opened: [field name]"; the selected field has an outline plus a visible "Selected" text marker. Pressing Close (or Escape) closes the panel and keeps/returns focus to the same button. No focus trap. Only one tip open at a time.
- The tip panel contains the full tip text (the transcript), the Listen control and Close. Listen is labelled with action and language (e.g. "Listen to tip — English"); it uses a keyboard-operable player with visible pause/stop, never autoplays, and never hides the text behind the audio. If audio is missing, the transcript remains and the message is announced.
- The SAMPLE marker is visible as the real text label "Sample — not a real cheque", not baked only into the SVG.

**Checklist.**
- Each section is a heading; Bag Check groups use `<fieldset>`/`<legend>` with native checkboxes and full-label hit areas; tick state is exposed by the native control (`checked`). Reset is a button with an accessible name; a polite message confirms "Ticks cleared".
- Official fees use a real `<table>` with a caption and header cells (Fee | What to know | Source | Checked), or a definition list where a table is not appropriate; source links are descriptive and note that they open in a new tab.
- Red flags are a plain list, not an image or icon set; the complaint routes are normal links. Sources are headings/lists or a properly labelled disclosure.

**Scheme Decoder.**
- Filter groups are `<fieldset>` with `<legend>`: age is two buttons (decrease/increase) around a readout, with accessible names and disabled states at the bounds; gender and status are native radio inputs styled as 44 px chips, keyboard-operable with arrow keys; each has a Skip/none state. Optional is stated in the legend. No typing.
- On any change, the result count and grouping are announced in a polite live region (not the full card text). Focus stays on the control used. Groups have headings; "Doesn't look like it fits" is collapsed behind a keyboard-reachable "Show all schemes" button with `aria-expanded`; nothing is removed from the DOM or made unreachable.
- Cards are disclosures (native `<details>`/`<summary>` or a button with `aria-expanded`/`aria-controls`): summary shows scheme name, "who it helps" and the catch; expanded content shows benefit, official link and verified date. Official links name the destination and say "opens the official portal in a new tab". The fixed disclaimer is always visible as text before results. Offline link failure is a live message.
- No result or catch depends on colour; no "eligible" badge exists.

**Testing (gate G8).**
- Automated axe-core scan on all five routes in English and Hindi at 320 px and desktop widths: zero critical or serious violations.
- Manual keyboard-only pass: all three features, including opening/closing every cheque field, toggling ticks, changing all filters, expanding cards and reaching official links.
- Screen-reader smoke test: TalkBack (Android Chrome) and VoiceOver (iOS Safari) for the cheque field panel, checklist ticks, scheme filter live region and card disclosure.
- 200% zoom and 320 px reflow check; reduced-motion check; contrast check. Any blocker (a control or piece of content unusable by keyboard or screen reader) blocks launch.

---

## 10. Risks and mitigations

| # | Risk | Why it matters | Mitigation | Gate / owner |
|---|---|---|---|---|
| R1 | **Unverified content leaks to users** | Breaks the core promise; wrong fees or scheme rules cause harm. | Five-layer hard rule (§6.3): data `status`, validator, allowlist build, render guard, negative tests. No badge/placeholder UI exists. | G1, G2; release blocker |
| R2 | **17 Jan pressure pushes teams to skip verification, Hindi review, audio QA or the tester round** | Quality is the stated priority; a rushed launch breaks trust. | Quality-first rule in header/§0/§11; Q3 pre-approves only P1–P2; all other cuts/gate waivers need explicit owner sign-off; D8; launch waits for go/no-go. | G1–G12; owner |
| R3 | **One verifier (the owner) is the bottleneck** for 5 schemes + checklist + 8 cheque fields in a 5-day window | Verification slips could cascade through the whole schedule. | Verification starts 30 Dec; content freeze 3 Jan; Hindi review in parallel; only verified content accepted; if trigger slips, owner invokes Q3 P1/P2 or holds launch. | G1, G3; Q1–Q3 resolved |
| R4 | **Scheme Decoder heard as an eligibility guarantee** | Users could make financial/education decisions on a filter that only checks 3 inputs. | Conservative grouping ("Check the rules" is common), catch always visible, mandatory disclaimer, banned verdict wording, 9/10 comprehension gate; copy fixed and retested until it passes. | G6, G11; kill criterion |
| R5 | **Post-launch staleness** (scheme rules, fees, links change) | Old facts are worse than no facts. | `recheckBy` per item; build fails on expiry; runtime hides expired items and features below floors; weekly link check; D7 cadence. | G9, G12; monthly ops |
| R6 | **A scheme cannot be verified before freeze** | A partial decoder breaks "exactly 5" and the hidden rule forbids shipping the card. | No partial/unverified card. Owner approves a replacement by a new spec revision if there is time, or the decoder is held and launch waits. | G6; Q1 resolved |
| R7 | **Audio fails QA, is mispronounced, or uses an unlicensed voice** | Audio is a core part of feature (b); a bad clip erodes trust. | Pre-rendered Kokoro-82M (Apache-2.0) or self-recorded; 16 clips (12 under P1); human QA by owner + `[Real Name]`; transcripts always visible; 6 Jan cut; Q2 default hold; D5 fallback only with owner's explicit written sign-off. | G4; Q2 resolved |
| R8 | **Cheque illustration mistaken for a real cheque, or misused** | Fraud risk; users may copy layout/values; bank layout varies. | Blank drawing clearly marked SAMPLE with visible "Sample — not a real cheque" label; no real bank name, logo, account details, customer name, signature or security marks; disclaimer; tips stress never signing blank cheques; no scan realism; design review. | Design review; G4 |
| R9 | **Under-18 safety and privacy** | Minors may use a shared phone; scam risk is high; no consent or data process exists. | No accounts/chat/uploads/payments/ads; filter answers memory-only; ticks local with Reset note; scam/OTP red flags; official links only with external notice; under-18 copy review; testers 18+. | G7, G10; §7.3 |
| R10 | **Checklist scope creep** into a full guide, field glossary, form help or separate Fee & Scam Guard | Blows the three-feature limit and the schedule. | Fixed sections and caps (6–8/8–12/2–4/3–5); everything else in §3.2 Later; changes need a new spec revision. | G5; owner |
| R11 | **Data cost / slow load on prepaid 4G** | 3 MB audio on page load would hurt first use. | Audio cached only when `/cheque` is opened; text renders first; 500 KB text and 3 MB audio budgets; no blocking fonts; performance check. | G9; budget |
| R12 | **Users think Samjho is a government or bank site** | Trust and liability confusion. | D4 wording everywhere, no emblems/logos, "not a government website" in footer/About, "official portal" used only for external destinations, external-link notice. | Design/content review |
| R13 | **Link rot / moved official pages** | Broken "verified" links destroy credibility. | Official-domain allowlist, prefer stable landing pages, link check at build + weekly, verified date shown, offline URL text, stale hidden. | G1, G6; weekly ops |
| R14 | **No share button or image export limits reach and word-of-mouth cannot be measured** | Fewer users hear about it; no viral loop. | Accepted trade for three features; share and image export are first Later candidates; no growth metrics invented; word of mouth only. | Accepted |
| R15 | **Local ticks on a shared phone hint at documents held** | Someone else using the phone could see ticks. | Ticks hold only document-type ids; Reset control; in-page note; never sent; no sensitive values. | G7; §6.5 |
| R16 | **Accessibility regressions in dynamic panels / live regions** | Core audience uses phones with TalkBack; dynamic UI is where a11y breaks. | Field buttons as the only tab path; explicit aria wiring; native controls; axe + keyboard + screen-reader gates; blockers stop launch. | G8 |
| R17 | **Static site cannot retract wrong content instantly** | A reported error stays live until rebuild. | Rebuild/redeploy on report (target ≤48h, hide first then verify); runtime date hiding; backups of prior verified build; corrections email monitored. | D7; ops |
| R18 | **Single-person ownership bus factor** | Owner illness or absence stalls verification and corrections. | Items auto-hide at `recheckBy`; written source registry + verified dates let another reviewer continue; owner documents process in `docs/TASKS.md`. | Ops; D7 |
| R19 | **Working name/tagline is provisional and not yet trademark-checked** | Renaming late could scatter old strings across UI, manifest, metadata and About. | Single brand config drives name/tagline/manifest names/metadata/About; owner confirms name availability and trademark before launch; rename is a one-source change. | Owner; brand-config test |

---

## 11. Quality gates, testing and success measures

**Overriding rule:** V1 launches only when every gate below passes and the owner records a go/no-go. 17 Jan 2027 is the target, not a waiver. If a gate fails, the options are: fix and retest; apply a pre-approved P1/P2 contingency before its trigger, or the Q2-resolved D5 fallback only with explicit written owner sign-off; or hold launch and set a new date. No gate is waived silently. Evidence is kept in `docs/TASKS.md` by the orchestrator.

### 11.1 Launch gates (G1–G12)

| Gate | Pass condition | Evidence |
|---|---|---|
| **G1 Content verified** | 100% of shipped items have `status: "verified"`, at least one source in the registry, `verifiedBy`, `verifiedOn`, unexpired `recheckBy`, and `hiReviewedBy` where Hindi is shown. All sources are official, on HTTPS, and returned OK in a link check ≤7 days old. | Validator report, link-check report, content inventory. |
| **G2 UNVERIFIED hidden** | Validator, allowlist build, render guard and negative tests pass (§6.3). Built HTML/JS/JSON contain no `"status": "unverified"` and none of `UNVERIFIED`, `TODO`, `TBD`, `lorem`, `placeholder`, "coming soon". An unverified fixture renders an empty DOM. No unverified field, item or card is reachable; no badge/placeholder UI exists. | CI logs, test results, manual spot check of built bundle. |
| **G3 Hindi reviewed** | Every shipped Hindi string is Devanagari and reviewed by the named reviewer (`[Real Name]` replaced with the actual name, not a placeholder), with `hiReviewedBy` recorded; UI strings included; Hinglish audio scripts approved. No unreviewed machine-only Hindi. | Source registry, reviewer sign-off note. |
| **G4 Cheque walkthrough + audio** | 8/8 fields (or 6/6 under an owner-invoked P1) have verified EN + HI text, the crossing/payee tips cover striking out "OR BEARER" where printed, the blank-cheque SVG obeys §4.2 (clearly marked SAMPLE, no real bank name, logo or account details), and 16/16 (or 12/12) audio clips are QA-signed by owner (English) and `[Real Name]` (Hinglish), listed in the manifest, with licence recorded and total ≤3 MB. Listen works per language, never autoplays, transcript is visible. Alternatively a written owner sign-off invokes the D5 fallback (text-only, all Listen controls removed, this gate amended in writing). | Audio manifest + QA notes, design review, audio test. |
| **G5 Checklist** | Content within caps and at or above floors: 6–8 steps, 8–12 bag items, 2–4 official fee rows, 3–5 red flags, ≥1 complaint route, sources complete. KYC lists document types only (no numbers). Scam/OTP red flags are inside the checklist. Ticks persist and reset using `samjho:checklist-ticks` only. No text inputs. | Content inventory, functional test. |
| **G6 Scheme Decoder** | Exactly 5 verified cards for the Q1-approved picks (`pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby`), each with who, benefit, catch, official URL, date verified and verified `fit` rules. Filter unit tests pass; groups use the fixed wording; disclaimer visible; "Show all schemes" always available; no banned verdict wording in filter UI/content headings; filter writes nothing to URL/storage/network; official links pass link check. | Card inventory, unit tests, link check. |
| **G7 Privacy and security** | No accounts, text/ID inputs or uploads. Network audit shows only static assets, the Cloudflare analytics beacon on page load, and user-initiated outbound links. No app-set cookies. `localStorage` keys are only `samjho:lang` and `samjho:checklist-ticks`; filter answers are never stored or sent. CSP and security headers verified; permissions policy disables camera/mic/location/payment. Under-18 copy review done. Analytics is cookieless, aggregate page views only, no custom events. | Network/console audit, CSP header test, storage audit, review note. |
| **G8 Accessibility** | axe-core: zero critical or serious violations on all 5 routes in EN and HI at 320 px and desktop. Manual keyboard-only pass across all three features. TalkBack + VoiceOver smoke tests pass. 200% zoom, 320 px reflow, contrast, reduced motion, focus management, live regions and audio controls verified. No blocker bugs open. | axe reports, manual test notes. |
| **G9 Offline, PWA and performance** | Installable (manifest + service worker). After one online visit to each feature and one `/cheque` visit, airplane-mode tests pass: checklist content + ticks; cheque tips + all audio clips; scheme filter/cards + language switch; outbound links show message + URL text; update banner works; nothing forbidden is fetched offline. Budgets: text ≤500 KB gzip, audio ≤3 MB (12 clips under P1), self-hosted fonts ≤90 KB total with system fallbacks, total initial cache ≤4 MB. Lab mid-range Android on throttled 4G: LCP ≤2.5 s, CLS ≤0.1. | Offline test record, bundle report, Lighthouse/lab run. |
| **G10 Userbot verification** | Full functional/regression suite green, link checker green, cross-browser smoke (Android Chrome, iOS Safari 16.4+, desktop) passed, zero open blocker/critical bugs; a11y, privacy, offline findings closed. | Userbot report. |
| **G11 10-tester round** | 10 target testers (D6), all 18+, consented. **T1 Checklist:** ≥8/10 unaided find what to carry, tick ≥3 items, state one official fee and two red flags. **T2 Cheque:** ≥8/10 unaided open 3 fields including `crossing` and `signature`, explain one tip, and play audio in English and Hinglish. **T3 Schemes:** ≥8/10 unaided filter a persona, name a scheme and one catch, find the official link; **≥9/10 correctly say the decoder does not decide eligibility or guarantee benefits**. **T4:** ≥8/10 would use it before a bank visit or recommend it; 0/10 report seeing an unverified/placeholder claim or being asked for personal details. Offline and low-end Android subset passes. Failed items are fixed (with re-verification, Hindi re-review and audio re-QA if content changes) and retested before pass. | Consent records, notes, task scores. |
| **G12 Ops ready and go/no-go** | D6, D7 and D8 closed; `[Real Name]` and `[your-real-email]` replaced with actual values (not placeholders); owner confirms working name availability/trademark status; report email tested and monitored; About complete (verification policy, privacy, licences, disclaimers, contact); re-verification calendar scheduled; backup of the verified build kept; owner records go/no-go and final launch date. | Go/no-go note in `docs/TASKS.md`. |

**Hold rule:** if any gate cannot pass after fixes and retest, launch is held and the owner sets a new date. Invoking P1, P2 or the D5 fallback is a written scope change, not a gate pass. In particular, if comprehension of the scheme disclaimer stays below 9/10 after two copy rounds, the Scheme Decoder does not launch.

### 11.2 Required automated checks

- Content schema + validator tests (missing/expired dates, official domains, unresolved sources, missing Hindi review, forbidden strings, feature floors).
- UNVERIFIED negative tests: build strip, render guard, built-bundle scan, incomplete-feature has no route/Home card.
- Scheme filter logic unit tests: every rule combination, `unspecified` handling, default no-answer state, "Show all schemes"; plus assertions that no filter path touches network, URL, cookies or storage.
- Storage-key allowlist test and network-request audit; no-text-input audit (only checkboxes, radios, buttons, details/summary).
- Audio manifest test: exact clip count for the approved field set, QA signatures, licence, duration, total size ≤3 MB.
- Brand-config test: app name/tagline/manifest `name` and `short_name`/page metadata/About resolve from one config source; no scattered app-name/tagline strings; no hard-coded cheque-field or scheme counts in UI copy; self-hosted font bytes ≤90 KB with system fallbacks.
- Link check at build and weekly: every shipped official URL must return a valid response; report to owner.
- Accessibility: axe-core on 5 routes × 2 languages × 2 viewports; keyboard E2E for cheque fields, ticks, filter and cards.
- Offline/PWA test: precache contents, airplane-mode route/tips/audio/filter/ticks, update banner, no unverified content in cached bundle.
- Security headers and CSP test; bundle-size and performance budget test; build must not include any `unverified` content or preview flag.

### 11.3 How success is measured

- **Before launch (primary):** the G11 task results and comprehension check; the optional, consented 1-week follow-up asking whether the user used it, changed what they carried, and avoided an extra trip or an overcharge. This is qualitative and small; it is the real test of "visit-ready".
- **After launch (aggregate only, no tracking):** Cloudflare page views per route (cookieless, page views only); corrections/feedback emails received and time to hide; re-verification completed on time (target 100%); any broken-link reports. We deliberately cannot measure ticks, filter use, audio plays, link clicks or completion — accepted limitation of D3/§7.
- **Anti-metrics (not goals):** time on site, daily active users, sessions, installs, streak length, shares, notification clicks, scroll depth. A fast exit before a bank visit is success. No A/B tests, no custom analytics events, no tracking pixels.

---

## 12. Content operations and quality-gated schedule (17 Jan 2027 target)

### 12.1 Ownership, corrections and re-verification

- **Content owner and verifier — Dhairya Pratap Solanki (D1).** Owns the source registry and every fact, fee, URL, scheme field and `fit` rule; sets `verifiedBy`, `verifiedOn`, `recheckBy`; triages the weekly link-check report; monitors the monitored report email (currently placeholder `[your-real-email]`, to be replaced with the actual email before launch); on a credible correction, hides the disputed item by rebuild/redeploy (target ≤48 hours, sooner if possible) and then re-verifies it before it returns. No unverified fact is ever restored to the bundle.
- **Hindi reviewer — `[Real Name]` (placeholder token recorded under Q4; not a real name).** The actual reviewer's name must replace the token before Hindi review starts. The reviewer reviews all shipped Hindi text (Devanagari), UI strings, and the Hinglish audio scripts and clips; records `hiReviewedBy`. Without an actual named reviewer and recorded review, no Hindi and no Hinglish audio ships.
- **Audio QA.** English clips signed by the owner; Hinglish clips signed by `[Real Name]`; licence/model/voice recorded in the audio manifest and credited in About.
- **Re-verification cadence (D7):** fees, official URLs, scheme facts and scheme rules every **30 days**; steps, KYC items, red flags, complaint links and cheque tips every **90 days**; automated link check **weekly**. First full re-verification by **16 Feb 2027** (30 days after target launch; shifts to actual launch + 30 days). If the owner is unavailable, expired items hide automatically per §6.4 — users see less, never stale content.
- **Change rule after content freeze:** any text change is re-verified (source re-check + new dates), re-reviewed in Hindi, and triggers re-QA of affected audio clips; the validator and gates re-run before redeploy. There are no "minor typo" exceptions for fees, scheme rules or URLs.

### 12.2 Target schedule — 17 Jan 2027 (planning dates; slippage triggers §12.4 or a hold)

| Date (2026–27) | Milestone | Exit criterion / owner check |
|---|---|---|
| **Tue 29 Dec 2026** | Owner approves and freezes SPEC v3; D1–D5 recorded; Q1–Q4 resolved; post-approval owner amendment recorded (§0.5: working name/tagline + design decisions). | Spec frozen for build/design. |
| **Wed 30–Thu 31 Dec** | Design/UI/FLOWS reconciled to this spec (Direction B Margin, single brand config, font cap); source registry seeded; content verification starts; actual Hindi reviewer name entered by 31 Dec (replace `[Real Name]`). | `DESIGN.md` / `FLOWS.md` align; placeholder token replaced with actual name; D6/D7 targets set. |
| **Fri 1–Sun 3 Jan** | Verify all facts, URLs, fees and scheme rules; EN + HI text complete and Hindi-reviewed; fixes. **Content freeze: Sun 3 Jan, 18:00 IST.** | All 3 features at verified launch content with `hiReviewedBy`; sources clean; anything unverified removed. Miss → owner decides P1/P2 by the next morning or holds. |
| **Mon 4–Wed 6 Jan** | Audio scripts frozen Mon 4 Jan; pre-render/record; English + Hinglish QA. **Audio cut-off: Wed 6 Jan, 18:00 IST.** Build in parallel. | 16/16 clips QA-signed in manifest and ≤3 MB (or 12/12 if P1 was invoked by 4 Jan). Miss → Q2 default hold (fallback only on explicit owner sign-off). |
| **Mon 4–Sat 9 Jan** | Build the static PWA: 5 routes, validator, allowlist build, render guard, features, PWA/offline, CSP, automated tests. | **RC1 Sat 9 Jan 18:00 IST**: automated gates G1–G9 (userbot items pending) and bundle/performance report. |
| **Sun 10–Mon 11 Jan** | Userbot verification: functional, cross-browser, keyboard/screen-reader, offline, privacy/network audit, link check; bug fixes. | Zero blocker/critical bugs by **Mon 11 Jan 18:00 IST**. |
| **Tue 12 Jan** | Fix verification and RC2; readiness check. | Tester-round readiness by end of day: G1–G10 content/technical pass; G12 items (About, email, ops notes) in place except the final go/no-go; D6 testers recruited and consented. If not ready, the tester round does not start. |
| **Wed 13–Thu 14 Jan** | 10-tester round (D6): consent, tasks T1–T4, offline/low-end subset. | Notes and scores recorded; no content or feature additions during the round. |
| **Fri 15 Jan** | Triage and fix tester findings; re-verify / re-review / re-QA any changed content; retest failed tasks. | All gate failures re-tested or launch held. |
| **Sat 16 Jan** | Final gate review G1–G12 and **go/no-go** by the owner. | Pass → launch prep (deploy RC3 with the same verified content). Fail → no launch; owner sets a new date. |
| **Sun 17 Jan 2027** | **Target launch**, only if go/no-go passed. | Post-launch smoke: routes, links, monitored report email (actual value, not `[your-real-email]`), install/offline, security headers. |
| **Post-launch** | First full re-verification by **Tue 16 Feb 2027**; then 30-day (fees/links/scheme rules) and 90-day (steps/cheque tips) cycles; weekly link check. | If launch slips, all windows shift from the actual launch date. |

### 12.3 Audio cut date and the Q2 resolution

- **Cut-off: Wed 6 Jan 2027, 18:00 IST.** All 16 clips (or 12 under an approved P1) must be QA-signed by then.
- If any clip fails or is missing: **Q2-resolved default is to hold the walkthrough and launch** until all clips pass. The D5 fallback (hide Listen) remains recorded; invoking it requires the owner's explicit written sign-off. If invoked, all Listen controls are removed (no placeholders), the walkthrough is text-only, G4 is amended in writing for audio only, and every other gate still applies.
- Quality-first position: hold rather than ship text-only; if the blocker is the number of fields, invoke pre-approved P1 early (by 4 Jan) rather than dropping audio. A text-only launch only if the owner explicitly signs off the fallback.

### 12.4 Timeline check and must-cut list — can 17 Jan be hit cleanly?

**Finding (29 Dec 2026):** With V1 cut to the owner's three features, D1–D5 recorded and Q1–Q4 resolved, **17 Jan is achievable without further scope cuts if** (i) content freeze is hit on **3 Jan 18:00 IST**, (ii) audio is QA-signed by **6 Jan 18:00 IST**, (iii) RC1/userbot/readiness hit **9–12 Jan**, and (iv) no gate is waived. There is **no buffer** for a missed verification day or a failed audio retake; the schedule risk sits in content verification (R3) and audio QA (R7), not in build scope or headcount.

**Already removed by owner direction (not decisions still open):** Aadhaar Update, PAN, Passport, standalone Fee & Scam Guard, field glossary/form help, extra cheque fields, extra schemes (including PM Vidyalaxmi), extra languages, dark mode, share, checklist/scheme audio, custom events, etc. — all Later (§3.2).

**Contingent cuts, pre-approved in Q3, only if their trigger is missed, in priority order (apply only when the owner records the trigger in `docs/TASKS.md`; never automatic):**

| # | Trigger | Cut | Cost / what is preserved |
|---|---|---|---|
| **P2** | Checklist verification or Hindi review is behind at **Sun 3 Jan 12:00 IST** (before content freeze). | Cap the checklist at its floors: **6 steps, 8 bag items, 2 official fee rows, 3 red flags** (instead of allowing up to 8 / 12 / 4 / 5). | Cuts depth only. KYC/bag check, official fees, scam/OTP red flags, complaint route and sources all remain; no quality gate removed. |
| **P1** | Cheque verification/Hindi review for 8 fields or its audio load is not on track at **Mon 4 Jan 12:00 IST** (audio at risk by 6 Jan). | Reduce the cheque walkthrough from **8 to 6 fields**: move `cheque-number` and `micr-band` to Later. | Saves 4 audio clips (16→12) and SVG/QA effort. Keeps date, payee, amount-figures, amount-words, crossing, signature. Still needs EN + Hinglish audio for the 6. Amends D2/§4.2 with owner sign-off. |

Apply **P2 first, then P1** if both triggers hit. Both are written scope changes recorded against this spec; the 3 Jan freeze / 6 Jan audio cut-off are re-based only for the reduced set. If the owner wants a safety buffer now, P1+P2 could be adopted up front — recommendation is not to pre-cut; keep the full 3-feature quality bar and decide only if a trigger is actually missed.

**Not candidates for cutting (would break D2/D5 or a quality gate):** skipping Hindi review, dropping verification or dates, shipping fewer than 5 verified schemes without a replacement approved by a new spec revision, shipping an unverified/partial card, fewer than 10 testers, skipping userbot/a11y/offline/privacy gates, silently hiding Listen for the cheque audio (D5 fallback needs the owner's explicit written sign-off per Q2), or skipping post-launch re-verification. If P1+P2 still do not leave enough time, **move the launch date**; never cut these gates.

### 12.5 What happens if launch slips

No partial launch, no "beta" with unverified content, no waiting list. The site is not deployed publicly until gates pass (local previews only); the owner sets a new target from the §12.2 sequence; the verified content already signed remains valid until its `recheckBy` and is re-checked before launch. Re-verification windows start from the actual launch date.

---

## 13. Definition of done — V1 ship manifest

V1 is done when all of the following are true and G1–G12 pass:

- **Five routes:** `/`, `/checklist`, `/cheque`, `/schemes`, `/about`; 404 falls back to `/`; no other routes.
- **Three features only:** First Bank Account checklist (within caps/floors, ticks local-only), cheque walkthrough (8 or owner-invoked 6 fields, crossing/payee tips cover striking out "OR BEARER" where printed, blank SVG clearly marked SAMPLE with no real bank name/logo/account details, 16 or 12 QA-passed clips), Scheme Decoder (exactly 5 verified cards for `pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby`, on-device age/gender/status filter, memory-only).
- **No violations of §3.3:** static, no backend, no accounts/login, no text/ID inputs, no uploads, no personal IDs stored, no runtime AI, no payments/ads, independent trust stance.
- **Hard rule enforced:** verified-only data, validator, allowlist build, render guard, negative tests; zero unverified items in the shipped bundle; no "UNVERIFIED" visible to users.
- **Privacy:** local state only `samjho:lang` + `samjho:checklist-ticks`; cookieless aggregate page views only (Cloudflare Web Analytics); CSP and security headers verified; no app cookies.
- **Brand/config:** single config source drives app name (Samjho, provisional) and tagline (Samjho. Check. Then go., provisional), PWA manifest `name`/`short_name`, UI header, page metadata and About; no scattered strings; no hard-coded field/scheme counts in UI copy; self-hosted fonts ≤90 KB total with system fallbacks.
- **Offline/accessibility:** installable PWA with the stated cache/budgets; WCAG 2.2 AA checks and keyboard/screen-reader smoke tests passed.
- **People and ops:** placeholder tokens `[Real Name]` and `[your-real-email]` replaced with the actual Hindi reviewer name and monitored report email, both filled and working; D6–D8 closed; owner go/no-go recorded; re-verification calendar and weekly link check running.
- **Everything else is Later (§3.2)** — not half-built, not linked, not promised.

