# FormPilot — V1 Product Spec

Status: APPROVED and FROZEN · 29 Dec 2026
Author: Griller · Owner: Dhairya Pratap Solanki
Target: launch 12 Jan 2027 (build 1–7 Jan, test 8–11 Jan)
Rules, roles and gates: `docs/ORCHESTRATION.md`. Once approved, this file is frozen; anything not in it goes to "Later".

---

## 0. Approval block — answered; design may start

**Owner approval recorded 29 Dec 2026.**

| # | Owner decision |
|---|---|
| D1 | Content owner & human source verifier = Dhairya Pratap Solanki. Hindi reviewer = TBD placeholder ("name of friend/family member") — owner must confirm the actual name before content freeze (4 Jan). |
| D2 | Approved as written — 4 workflows (bank-account, aadhaar-update, pan-apply, passport-first); Scheme Translator out of V1; Passport is first cut if unverified by 4 Jan. |
| D3 | Approved as written — static JSON only; no backend/accounts/AI/uploads/text inputs; cookieless aggregate analytics = Cloudflare Web Analytics; hosting = Cloudflare Pages (owner: Dhairya); report email = TBD placeholder ("your-email") — owner must provide the monitored address before About page/launch. |
| D4 | Approved as written — independent civic guide; no government emblems or "official" claims; no "Aadhaar" in brand/logo; no payments or ads. |
| D5 | Approved as written — English + Hindi (Devanagari text, natural Hinglish audio); pre-rendered audio at build time using Apache-2.0 Kokoro-82M or self-recorded clips; if audio not ready by 5 Jan, hide the Listen button. |

D6–D8 remain due 3 Jan (do not block design). Full table in §13.

| # | Decision | Recommendation / default if no reply | By |
|---|---|---|---|
| D1 | Name the content owner, the human source verifier, and a fluent Hindi reviewer. Without them, launch is blocked. | Owner is content owner; one Hindi reviewer. If not confirmed by 31 Dec: **Passport is cut**, V1 ships 3 workflows. | 31 Dec, 6 pm IST |
| D2 | Confirm V1 = 4 workflows, Scheme & Policy Translator is **out**, and the pre-agreed cut order. | As written in §3 and §4. If the owner wants schemes in V1, one of the 4 workflows must be cut instead. Static cards only, never an eligibility filter. | 31 Dec |
| D3 | Privacy posture: no backend, no accounts, no AI, no uploads; cookieless aggregate analytics only; a monitored report email; domain and hosting owner. | As written in §7 and §12. | 31 Dec |
| D4 | Trust and brand stance: FormPilot is not a government app, uses no emblems or logos, makes no "official" claim, takes no payments, never shows ads. | As written in §7. | 31 Dec |
| D5 | Language and audio: English + Hindi (Devanagari text, conversational Hindi/Hinglish narration); audio pre-rendered at build; no runtime AI speech. | As written in §9. If no licensed voice is confirmed by 5 Jan, Listen buttons are hidden and text ships alone. | 31 Dec |
| D6 | Tester profile, recruitment and consent. | Owner recruits 10 testers to the profile in §11 by 6 Jan. | 3 Jan |
| D7 | Post-launch review owner and stale-content degradation. | Same content owner; automatic degradation as in §6.5. | 3 Jan |
| D8 | Owner accepts the launch-blocking gates in §11: delay or cut scope rather than launch with unverified content or an untested core flow. | Accept. | 3 Jan |

---

## 1. Verdict

FormPilot is a good utility wrapped in a platform-sized idea. Keep the utility; cut the platform.

The utility is: **tell me, in my language, before I leave home and while I am standing at the counter, exactly what to carry, what the official fee is, how not to get overcharged, and what the form's words mean — with a dated official source for every fact, working without network, with no login and no data collection.** That is useful, hard for a YouTube video or a tout to beat on trust, and buildable in the window.

The platform — scheme eligibility, AI helpers, accounts, many languages, document tools — is a six-month product with real legal exposure, and none of it makes the first visit succeed. Three parts of the original idea would make V1 worse if kept:

- **Scheme & Policy Translator**: a second product, with the most harmful failure mode we could ship (wrong eligibility or wrong deadline), aimed at a January launch when scholarship windows are closed. Out of V1. Later, as static cards, timed to the 2027–28 scholarship cycle.
- **Form walkthrough as a form trainer**: there is no single "bank form"; every bank has its own. A shared, verified **field glossary** plus per-workflow "fields you will meet" covers the real confusion without pretending to be the form. No interactive replica, no pre-filled forms, no signatures.
- **Offline Queue Mode**: with no backend there is nothing to queue or sync. It becomes **Offline Pack** (save a guide and its audio to this device). Progress ticks are stored locally and never leave the phone.

**What V1 is:** one core feature — **Visit-Ready Guides** for four first-time tasks — in English and Hindi, online and offline, with optional audio, no account, no AI, no server.

**What would make me kill it:** if testers do not change what they carry or what they are willing to pay because of it, or would not open it while standing at the counter, then it is a blog post with extra steps. That is what the 8–11 Jan test exists to falsify.

---

## 2. The five questions

### 2.1 Who exactly is this for?

Not "Indian Gen Z / young adults 18–25". That is roughly 200 million people, which is not a user.

The V1 user is **an 18–21-year-old doing a first adult paperwork task**: most likely a student or first-internship starter in a tier-2 or tier-3 town; on an Android phone (often 3–4 GB RAM, prepaid 4G, may share the phone with family); fluent in spoken Hindi/Hinglish and okay with simple English; uses UPI and YouTube daily; has never filled a bank form, applied for PAN or a passport; every earlier official errand was done by a parent. They are on a deadline (admission, stipend, internship, hostel address change), cannot afford a second trip, and are more likely than a young man to be told "bring your father" or "bring an affidavit".

They are at home the night before, or at the counter, on mobile data, with a photocopy shop across the road.

Not the V1 user: minors; NRIs; anyone who will hire an agent anyway; people who need legal or financial advice. A real secondary user is the slightly older friend or sibling who forwards the checklist — design the share for them.

### 2.2 What is the sharpest problem?

Not "information is unavailable". Information is everywhere and mostly stale, unsourced or interested. The sharp problem is **the failed visit and the rent-seeking around it**:

- People do not know the exact document set — original vs self-attested copy, photo spec, whether the address proof is in their own name — so they lose a day and a fare.
- The gap is monetised at the counter: "₹200 for the form", "₹500 for faster update", "give me your OTP, I'll do it", "leave your original with me".

They do not need a course on government policy. They need a **visit-ready checklist, checked against the official source, readable in three minutes at the door**. That is the whole product.

### 2.3 Why would they open it twice?

Honestly: most will not open it daily, and should not. Two opens are built into the task:

1. **Before leaving home** — pack the bag, check the fee, read the steps.
2. **At or after the counter** — a form word is unclear, an extra document is demanded, someone quotes a different price, or the visit splits across two days.

The app earns the second open with saved progress, a **Before / At the counter / After** structure, and an "After the visit" section (what to check next: update request number, dispatch, police verification — without the app ever asking for or storing those numbers). It does not earn it with streaks, daily tips or push notifications. A fast exit is success.

### 2.4 Why would they send it to a friend?

Because "my friend is going to the bank tomorrow" is a frequent, concrete moment, and a checklist is useful without the app. So sharing is part of the feature, not a growth hack: one tap opens the phone's share sheet with a plain-text checklist — title, must-carry items, the official fee line, the source link, the "verified on" date and the canonical URL. No account, no referral code, no personal data (there is none to include). If a shared checklist is not useful without installing the app, the loop is dead; so text first. Image cards are Later.

### 2.5 What do they use today?

| What they use | Good at | Where it fails | What we take |
|---|---|---|---|
| YouTube explainers (Hindi) | Warm, visual, shows the form | Often 1–4 years old, agent-sponsored, no date, no checklist, can't open it at the counter | Plain spoken language; simple diagrams (schematic, not form scans) |
| Seniors, friends, family | Instant, trusted | One person's branch experience; confidently wrong; no sources | The tone of an older sibling who checked the rules |
| Cyber café, CSC, agents | Do it for you | Cost, documents exposed, upselling, no receipt | Nothing. We do not compete on "doing it"; we link to official portals so self-service is possible |
| Official portals, PDFs, FAQs | Authoritative | Dense, English-heavy, deep links rot, no explanation | The source link and the date, on every claim |
| ChatGPT and similar | Instant plain language | Confidently wrong about current fees and links; no dated source; no offline | Plain language only. No AI in the product |

The competition is not another app. It is the photocopy shop and the man at the gate. We only need to be right about the document list and the official fee, at the door, offline.

### 2.6 What can be cut?

Most of the original brief: the scheme translator, the eligibility filter, AI of every kind, accounts, any server, document tools, five-plus languages, the offline sync queue, and standalone cheque lessons. The full cuts list is §4.

---

## 3. V1 scope — one core feature

### 3.1 The feature: Visit-Ready Guides

For each of four tasks, one guide answers five questions, in English and Hindi, with a dated official source for every fact:

1. **Is this me?** Who it is for, who it is not for, how many visits and how long.
2. **What do I do?** Ordered steps for Before / At the counter (or online) / After.
3. **What do I carry?** Bag Check: originals, self-attested photocopies, photos with specs, optional items, what to leave at home; how to cross-mark a photocopy safely; tickable list.
4. **What does it really cost, and how do I not get cheated?** Official fee table with source and date; private charges that are legitimate; red flags; what to do if it goes wrong.
5. **What do the form's words mean?** The fields you will actually meet, what to write, common mistakes, and the shared glossary.

The quality bar (non-negotiable for a workflow to ship): every fee, document, step and link traces to a source registry entry with URL, `verifiedOn` date and verifier initials; English and Hindi are both complete; every step has an audio block (unless the D5 no-licensed-voice fallback applies); the guide works offline after one online open; there are no text inputs anywhere.

### 3.2 The four workflows

| id | Title | What is in it | What is explicitly not in it |
|---|---|---|---|
| `bank-account` | Open your first bank account | KYC papers; account-opening form fields (e.g. CIF, nominee, occupation, income, Aadhaar/PAN fields); zero-balance/BSBDA basics; DBT seeding for scholarships (pointer only); optional micro-insurance ticks on the form; one "cheque basics" section (parts of a cheque, account-payee crossing, MICR/IFSC, safe use) | Bank-specific minimum balances or product recommendations; naming individual banks as "best"; loan/credit-card advice; writing a cheque as its own workflow; UPI setup tutorials |
| `aadhaar-update` | Update your Aadhaar | Which update types exist (address, mobile, name, date of birth, biometric); which can be started online vs need a centre; documents; fee; update request number; common rejection reasons; self-update vs centre | First-time enrolment for children; Bal Aadhaar; Aadhaar-based verification, e-KYC or authentication for third parties; linking services (PAN, SIM, bank) beyond a pointer; any handling of Aadhaar numbers |
| `pan-apply` | Apply for a PAN | New PAN for an Indian citizen; official portals only; Aadhaar e-KYC route vs Form 49A route; documents; fee; e-PAN vs physical card; delivery/tracking (what to note down, not store); a short "if you already have a PAN" section for correction and reprint; PAN 2.0 changes flagged where relevant | Filing returns, tax advice; PAN-Aadhaar linking walkthrough; applying for someone else; a full minor application path (one guardian note only); ITR, TDS, investments |
| `passport-first` | Apply for your first passport | Fresh ordinary passport; online application; appointment at Passport Seva Kendra / Nagar Seva Kendra; documents; photo spec; fee tier; police verification; ECR/ECNR basics; what tatkal changes (one note) | Reissue; minor passports; appointment booking inside the app; status tracking; emigration checks; visas; travel advice |

**Passport is the pre-approved first cut** (D1, D2). If content is not verified by 4 Jan, V1 launches with three workflows and every shipped workflow is complete. No half-workflows.

### 3.3 Inside each workflow: what every guide must contain

- **Reality check block**: "right for you if / not for you if / usually N visits, about N minutes / you may be asked for more — here is what to say". Estimates are labelled as estimates.
- **Steps**: 6–10 steps, each under 60 words, phase-labelled `before`, `at-counter` or `online`, `after`. Each has a Listen control.
- **Bag Check**: 8–15 items grouped into "Must carry", "Carry if you have it", "Photos", "Leave at home". Each item is tagged original / self-attested / photocopy / photo / optional (leave-at-home items are a separate group). Shared explainers for self-attestation and photocopy cross-marking.
- **Fees & Red Flags**: official fee rows (kind: free, official fixed, official varies) each with source and verified date; a separate "not an official fee" list (photocopy, courier, shop service charge — legitimate, ask for a receipt); 5–8 red flags written as behaviours, not names ("someone asks you to…"); "If it goes wrong" with official complaint links and the cyber-fraud route (1930 / cybercrime.gov.in, verified at content freeze).
- **Form Help**: 6–15 fields per workflow, each with: label exactly as on the form, plain meaning (linked to glossary), how to fill it, one common mistake. "This is a typical form, not the bank's or office's form."
- **Sources footer** on every content screen: "Verified [date] from N official sources" linking to the source list.
- **"After the visit"** steps and an optional anonymous outcome chip row (§11.4).

### 3.4 Why these four, and why not schemes in January

Bank account, Aadhaar update and PAN are year-round, high-frequency and block other things (stipends, scholarships, SIM, passport). Passport is year-round, high-anxiety and the highest-tout workflow; PAN 2.0 and passport process changes mean older content is least trustworthy exactly here. The scheme calendar is wrong for a 12 Jan launch: NSP and most state scholarship windows are closed, so the only honest scheme content in January would be "prepare documents for next cycle". That is a June job. The shared 25–35 term glossary is part of the feature, not a separate one.

---

## 4. Cuts: out of V1, and the "Later" list

### 4.1 Cut from the original brief

| Cut | Reason |
|---|---|
| **Scheme & Policy Translator** (age/gender/status filter, eligibility) | Second product; eligibility answers are the most harmful thing we could get wrong; state vs central variation; deadlines closed in January. Replaced by nothing in V1. Later: static cards, no filter, timed to the 2027–28 cycle. |
| **AI in any form** (chat, explanations, translation at runtime, voice, signatures) | Cannot verify, cannot work offline, adds a runtime dependency and liability, and invites users to share IDs with it. Content is written and human-verified before build. No signature capture ever. |
| **Accounts, login, profiles, sync** | No backend means no user data to lose. Nothing in the feature needs identity. "No login before first value" becomes "no login". |
| **Backend / database / CMS** | Static content, validated at build, deployed to free static hosting. The backend role is redirected to the content pipeline and CI checks (§12). |
| **Eligibility checker / "am I eligible" quiz** | A wrong verdict costs someone money or a deadline. Plain "who it's for" plus official link. |
| **Document tools** (upload, camera scan, DigiLocker pull, pre-filled forms, form downloads) | Would create the exact sensitive-data store we refuse to keep. Link to official portals only. |
| **Offline Queue / sync** | Nothing to sync. Renamed **Offline Pack** (saved guide + audio on device). |
| **Cheque writing as a standalone workflow** | Low frequency for under-25s; kept as one safe-use section inside `bank-account`. |
| **5+ languages / Latin-script Hinglish** | Two locales, complete and reviewed, beat six machine-translated ones. Architecture allows more (§6.1); launch does not. |
| **Search, notifications, reminders, calendar sync, dark mode, onboarding tour, home-screen widgets** | Four workflows do not need search; push needs a server and a permission ask that damages trust; everything else is polish. |
| **Share images, referral, community Q&A, ratings** | Text share first. No user-generated content. No growth mechanics that need identity. |

### 4.2 Later (with a trigger, not a vague someday)

| Item | Trigger |
|---|---|
| Passport (if cut per D1) | Content owner and verifier confirmed and first three workflows reviewed once |
| Scheme cards: NSP / post-matric, PM-Vidyalaxmi, e-Shram, PM-JAY, PMSBY/PMJJBY cards — static only, **no eligibility filter** | 2027–28 NSP guidelines published (usually ~June–July 2027); a named verifier is available |
| Voter ID, driving licence, income/caste certificates, Aadhaar-PAN linking, ITR basics, SIM/port, rent agreement, PM Internship | After V1 has one full 30-day review cycle with no stale-content incident |
| Bengali, Marathi, Tamil, Telugu, Latin-script Hinglish | After Hindi survives one full review cycle and the cost per language is measured |
| Additional workflows beyond V1, per-workflow "check status" pointer, calendar reminders | Same as above |
| Image share card, install prompt experiments, saved "my visit" history | After 4 weeks of usage data |

### 4.3 Never (in V1 or later, without a new spec)

Collecting Aadhaar/PAN/account/OTP numbers; document uploads; signature capture; payments or fee collection; ads, sponsorship or affiliate links; selling or sharing user data; session replay or fingerprinting; government emblems or logos; "guaranteed" or "official app" claims; eligibility verdicts; AI-generated advice presented as verified content.

---

## 5. Screens

Visual design is not decided here (Design / UI/UX own `docs/DESIGN.md` and `docs/FLOWS.md`). These are the surfaces and what each must show. Eight routes; no login, no sign-up, no onboarding carousel, no search.

| Route | Purpose | Must show / do |
|---|---|---|
| `/` | Pick a task | One card per shipped workflow (four, or three if Passport is cut): title, one-line promise, "usually N visits · about N minutes" (labelled estimate), "Updated [verified date]". "Continue" block if local progress exists. Language switch (EN / हिंदी). "How we check information" link. Persistent line: "Not a government app. We show you the official source." Share/install never blocks content. |
| `/g/{workflow}` | Guide hub | "Right for you if / not for you if", time and visits, preview of what to carry, the four section links (Steps, Bag Check, Fees & Red Flags, Form Help), "Save for offline" with honest status and size, "Share this guide", "Verified on [date]". |
| `/g/{workflow}/steps` | Steps | Three phase groups (Before · At the counter / online · After). Numbered step cards under 60 words, each with Listen. Term chips open the glossary entry. "What to say at the counter" lines. |
| `/g/{workflow}/bag` | Bag Check | Grouped checklist; tag per item (original, self-attested, photocopy, photo, optional); "packed" counter; "How to self-attest and cross-mark safely" explainer; "Share checklist"; "Clear ticks". Ticks saved locally. No text fields. |
| `/g/{workflow}/fees` | Fees & Red Flags | Official fee table: item, amount, paid to, source link, verified date. Separate "not an official fee" list. Red-flag cards (what someone may say / why it matters / what to do). "If it goes wrong": official complaint links, 1930 and cybercrime.gov.in. Optional outcome chips (§11.4). |
| `/g/{workflow}/form-help` | Form Help | "Typical form, not the official form." Fields grouped by form: label as printed, plain meaning, how to fill, common mistake. No samples with personal data, no fillable inputs, no signature area. |
| `/terms` | Glossary | 25–35 terms, A–Z, each with plain meaning and Listen. Deep-linkable anchors from term chips. |
| `/about` | Trust, privacy, report | How we verify (sources, dates, cadence); who we are; not a government app; what is stored on this device and what is never collected; analytics and how to opt out; "Report a problem" (mailto, pre-filled with workflow id + content version, with a warning not to include ID numbers); "Clear my saved data"; content version and changelog; voice/illustration licences. |

**Global elements and states**

- Header: back, guide title, language switch, offline/saved indicator.
- **Stale banner** (client-side date check, §6.5) and **update available** bar ("A newer version is ready — refresh").
- **Offline banner**: "You're offline. Saved guides still work." Never a blank screen; a missing page shows saved guides and a retry.
- **Install offer**: inline card, shown only after the user has opened a step or a checklist, never on first paint, dismissible permanently; Android install prompt or iOS "Share → Add to Home Screen" instructions. Installing is never required.
- **Share**: `navigator.share` with plain-text checklist; fallback copy-to-clipboard. Text includes canonical URL and verified date. No ticks, no personal data.
- **Audio controls**: one Listen/Pause button per listenable block, 44 px minimum, state announced to screen readers, never autoplay.

---

## 6. Data and content

### 6.1 Content model (static JSON, two locales in every string)

Content ships with the app as static JSON. No server, no database, no CMS. Every user-facing string is an object keyed by locale (`en-IN`, `hi-IN`); a missing locale fails the build. Abbreviated example (values are placeholders, not content):

```json
{
  "id": "bank-account",
  "title": { "en-IN": "Open your first bank account", "hi-IN": "..." },
  "lastVerified": "2027-01-04",
  "reviewBy": "2027-02-03",
  "typical": { "visits": 1, "minutes": 60, "isEstimate": true },
  "forYou": { "en-IN": "...", "hi-IN": "..." },
  "notForYou": { "en-IN": "...", "hi-IN": "..." },
  "steps": [
    { "id": "s1", "phase": "before", "title": { "en-IN": "...", "hi-IN": "..." },
      "body": { "en-IN": "...", "hi-IN": "..." },
      "terms": ["kyc", "self-attestation"],
      "speech": { "hi-IN": "optional pronunciation override" } }
  ],
  "bag": [
    { "id": "b1", "group": "must-carry", "type": "original",
      "label": { "en-IN": "...", "hi-IN": "..." },
      "note": { "en-IN": "...", "hi-IN": "..." } }
  ],
  "fees": [
    { "id": "f1", "kind": "free", "amountINR": 0,
      "label": { "en-IN": "...", "hi-IN": "..." },
      "payableTo": { "en-IN": "...", "hi-IN": "..." },
      "sourceId": "rbi-bsbda" },
    { "id": "f2", "kind": "official_varies",
      "label": { "en-IN": "...", "hi-IN": "..." },
      "payableTo": { "en-IN": "...", "hi-IN": "..." },
      "sourceId": "uidai-fees" }
  ],
  "redFlags": [
    { "id": "r1", "pattern": { "en-IN": "...", "hi-IN": "..." },
      "why": { "en-IN": "...", "hi-IN": "..." },
      "do": { "en-IN": "...", "hi-IN": "..." } }
  ],
  "formHelp": [
    { "formName": { "en-IN": "...", "hi-IN": "..." },
      "fields": [
        { "id": "cif", "labelAsPrinted": "CIF / Customer ID", "term": "cif",
          "howToFill": { "en-IN": "...", "hi-IN": "..." },
          "mistake": { "en-IN": "...", "hi-IN": "..." } }
      ] }
  ],
  "sourceIds": ["rbi-kyc", "rbi-bsbda", "sbi-account-docs"]
}
```

- **Fee kinds** (closed list): `free`, `official_fixed` (requires `amountINR`), `official_varies` (text explains what it depends on; never a number in prose), `shop_charge` (not official; no amount claim). Official amounts appear only in fee records, never in step or glossary prose.
- **Bag types** (closed list): `original`, `self-attested`, `photocopy`, `photo`, `optional`, `leave-home`.
- **Glossary** (`content/glossary.json`): `{ id, term, expansion, meaning, speech? }` per locale. Shared explainers (`content/shared/`) for self-attestation, photocopy cross-marking, OTP safety, paying at the counter and receipts, complaint routes.
- **Audio**: pre-rendered at build for every listenable block in both locales; key is `{workflow}/{blockId}/{locale}`. English script is the block text; Hindi script is written for speaking (numbers in words, English form labels pronounced in English). Tables are not read cell by cell; each section has a short spoken summary. Steps get full audio. Download on play, then cached; a guide's "Save for offline" control also caches that guide's audio.

### 6.2 Source registry (`content/sources.json`)

Every fact points to a source; no fact exists without one.

```json
{ "id": "sbi-account-docs", "publisher": "State Bank of India",
  "title": "Documents required for account opening", "url": "https://...",
  "verifiedOn": "2027-01-03", "verifiedBy": "DP", "recheckBy": "2027-02-02",
  "covers": ["bank-account.bag", "bank-account.fees"] }
```

Rules: HTTPS only; links go to the most stable official landing page, not a deep PDF where a landing page exists; allowed hosts are `*.gov.in`, `*.nic.in` and an explicit short allowlist of official service-provider domains (e.g. the PAN portals run by Protean/UTIITSL) recorded in the registry with a reason; no blogs, YouTube, forums, agents, banks' marketing pages beyond the specific document list; no shorteners. Every URL is checked in CI on every build and monthly by a scheduled job.

### 6.3 Build-time validation (release is blocked if any fails)

1. Every string has both locales. No silent English fallback in Hindi (proper nouns may be identical).
2. Every workflow has its six parts (reality check, steps, bag, fees and red flags, form help, sources); every fee, red flag and field references an existing source or term; IDs unique.
3. Every fee, document, step and link traces to a source whose `verifiedOn` is in the past and whose `recheckBy` is in the future at build time. Fee amounts exist only on `official_fixed` records.
4. Forbidden-claims lint over all locales: "guaranteed", "government app", "official app", "government-approved", "100%", "will be approved", "we will apply", "no one will ask for more", and any "₹" in step/glossary prose.
5. Link check: every registry URL returns 2xx (or an allowlisted redirect), no non-allowlisted host.
6. Input audit (automated + review): zero text inputs, textareas, contenteditable, file inputs; no camera, microphone, geolocation, notification or clipboard-read permissions requested; no third-party script except the approved analytics snippet; CSP and Permissions-Policy headers present (§7.4).
7. Audio: a file exists for every listenable block and locale, or the block is marked no-audio and no Listen control renders.
8. Weight budgets: app shell JS+CSS ≤ 200 KB gzipped; text for all workflows ≤ 200 KB gzipped; audio ≤ 3 MB per workflow per language; icons/images ≤ 300 KB total.

### 6.4 Local storage (the only user data that exists)

`localStorage` only: `fp:locale`; `fp:ticks:{workflow}` (bag item ids + timestamp); `fp:lastOpened`; `fp:installDismissed`; `fp:staleNoticeDismissed:{workflow}`. Nothing else. No names, no numbers, no free text, no identifiers, no analytics IDs. "Clear my saved data" wipes these and caches on request. Because there is no account, "delete" means clearing this device; the About page says exactly that.

### 6.5 Freshness without a backend

Fees and links change faster than procedures, and a deploy is the only update mechanism. So the app must **fail safe, not fail silent**:

- `reviewBy` for a workflow = earliest `recheckBy` of its sources (fees/links: 30 days; procedure steps: 90 days).
- Every fee and the workflow hub show "Verified [date]". If the device date is after `reviewBy`, a yellow banner appears: "Some details may have changed since [date]. Check the official link before you pay."
- If the device date is more than 30 days past `reviewBy`, fee amounts for that workflow are replaced by "Check official link (last verified [date])"; steps and red flags remain, with the banner. Official links are never hidden. A wrong device clock can only make the app more cautious, never less.
- Content is served network-first with cache fallback; the service worker checks for a new build on every online launch and shows "Update available — refresh" rather than silently serving old content.
- CI blocks a release whose sources are already past `recheckBy`, so a stale build cannot ship.
- A scheduled free CI job (e.g. GitHub Actions) re-checks every link monthly and opens an issue for anything broken. The content owner commits to a manual re-verification of all four workflows on **12 Feb 2027**, then every 30 days for fees/links. Launch without that commitment is blocked (D7).

### 6.6 Architecture constraints

Static site with service worker; no server runtime, no database, no secrets, no server-side redirects. Free static hosting with HTTPS. Hosting choice is the owner's (D3), but must support custom headers so CSP can be set. Type of framework is the frontend's call; the budgets in §6.3 apply. No remote fonts; self-hosted or system. No third-party runtime dependency other than the optional analytics snippet.

---

## 7. Privacy, trust and safety (hard rules)

### 7.1 What the app never does

- Never asks for, accepts, displays back or stores an Aadhaar number, EID, URN, PAN, account number, IFSC, mobile number, OTP, PIN, date of birth, address, photo or document. There are no text inputs on any screen, so this is structurally enforced, not just a policy. The automated input audit (§6.3) fails the build if one appears.
- No camera, microphone, file picker, location, contacts, calendar, notifications, clipboard read, or payments. No signature pad. No "upload your form" or "we'll check your documents".
- No accounts, no email/phone collection, no login, no password, no sync, no server log of user activity.
- No ads, no sponsorship, no affiliate links, no data sale, no session replay, no heatmaps, no fingerprinting, no tracking pixels, no social embeds.
- No free-text input, comments, reviews, or user-generated content.

### 7.2 Analytics

Optional and only this: a cookieless, aggregate, privacy-friendly analytics tool (candidates to evaluate: GoatCounter, Umami Cloud, Cloudflare Web Analytics — owner approves in D3), no cookies, no user IDs, no cross-site tracking. If the chosen tool cannot count custom events, use distinct page views for the funnel and skip chip events. If the owner declines analytics, the funnel is measured only from tester sessions. Analytics must be named in the privacy notice, and must never be required for any feature.

Events allowed (no free text): `workflow_open`, `steps_view`, `bag_view`, `bag_complete` (all items ticked), `fees_view`, `form_help_view`, `audio_play`, `share`, `save_offline`, `report_click`, and optional outcome chips (§11.4). Each carries workflow id, locale and content version only.

### 7.3 Under-18 users and other vulnerable users

The target is 18+, and there is no age gate (an age gate collects data and blocks nobody). Safety comes from design:

- Because the app collects nothing, a minor using it creates no child-data processing. The privacy notice says the app is intended for 18+ and collects no personal data from anyone.
- Where a step legally needs a parent or guardian (e.g. some Aadhaar biometric updates for minors, PAN for minors), the content says so plainly and up front. No guide tells an under-18 to do an adult-only step alone.
- Nothing in the app involves money, accounts, identity documents, strangers or messaging. There is no way to contact another user, and no one can contact the user through the app.
- Tone: never shame the user for not knowing; never imply the app is an authority that can fix things or has "contacts".

### 7.4 Trust and liability rules

- **Not a government app.** Persistent, visible line on Home and About: "FormPilot is an independent guide. It is not a government app and is not affiliated with UIDAI, any bank, Protean, UTIITSL or the Passport Seva programme." No government emblems, no ministry/bank/UIDAI logos, no flag motifs, no "seal" graphics, no "official" in copy. "Aadhaar" is a UIDAI trademark: do not put it in the app name, logo or domain; use it in text only to name the task.
- **Sourced, not authoritative.** Copy says "Official fee listed by [publisher] on [date]" and "The official source says…", never "You must pay" or "This is the correct fee". Every workflow shows its source list and verified date.
- **Practice can differ from the page.** A branch may ask for more. Content includes: "Offices sometimes ask for extra documents. Ask them to show you the requirement or give it to you in writing." The app never claims to know what a specific branch or officer will do.
- **Fees vs private charges.** Never "never pay more than X". Official fee and private charges are displayed separately; authorised service points (CSCs, bank agents, cyber cafés) may legally charge their own service fee — the red flags target behaviours (no receipt, keeping originals, asking for OTP, offering "guaranteed" approval, remote-access apps, cash above the official fee with no receipt), not the existence of a service charge.
- **No advice.** No legal, financial, tax or immigration advice; no recommendation of a bank, insurer, loan or scheme. Optional micro-insurance ticks on a bank form are described neutrally as optional with "read the official terms".
- **No guarantees.** No "approved", "guaranteed", "fast track", "100%". No "we will apply for you". The app does not apply, pay, book, fill, upload or submit anything.
- **When someone has already been cheated**: show the official complaint route and the cyber-fraud route (dial 1930, cybercrime.gov.in — verify at content freeze), tell them not to share OTPs or install remote-access apps, and collect nothing. No incident intake.
- **No named individuals or shops** in red flags. No defamation risk, no "this bank is a scam".
- **Security headers**: CSP `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self' <approved analytics endpoint>; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`; `Permissions-Policy` denying camera, microphone, geolocation, payment, usb, bluetooth; HTTPS only, HSTS. Same-origin assets only. Report links are plain `mailto:` anchors, not forms.
- **The report channel** (D3) is an owner-monitored email address shown in About. The mailto pre-fills only workflow id and content version. Beside it: "Don't include Aadhaar, PAN, account or OTP details." Response target: 48 hours. Every report becomes a content issue in the repo; no reporter identity is stored in the repo.

### 7.5 Copy rules (English and Hindi)

Short sentences. Common spoken words. The official English term always appears in the field help so the user can match it to the paper. A technical term is explained at first use and linked to the glossary. No slang that will age in six months. No fear-mongering; say what can go wrong and what to do. Numbers in audio scripts are written as words. Hindi is written as people speak it (common English loanwords in Devanagari where that is natural), not as a Sanskritised translation.

---

## 8. Offline and PWA behaviour

### 8.1 Requirements

- Installable PWA: web app manifest, maskable icons, standalone display, theme colour, name; install offer only after value (§5). Works fully in the browser without installing.
- **First online open**: app shell, all text for all shipped workflows, glossary and images are cached automatically (text is small). Audio downloads when played, then is cached; "Save for offline" on a guide caches that guide's audio and shows progress and total size.
- **Offline**: workflow hub, Steps, Bag Check, Fees & Red Flags, Form Help, Glossary and About all open from cache. Ticks save immediately (localStorage, no network). No "you must be online" state for reading.
- **Offline Pack is honest**: "Available offline on this device" only after the cache write succeeds; read the cache back to verify before showing the label. The label adds "until you clear browser data or don't open it for a long time".
- **iOS reality**: Safari may clear cached data for sites not added to the Home Screen after a period of non-use. Offline is therefore best-effort in an iOS browser tab and more reliable when installed. Never promise "works forever offline". The install card explains Add to Home Screen on iOS. Test on a real iPhone; do not assume.
- **Update flow**: new deploy → service worker detects → "A newer version is ready — refresh"; never serve stale content without its verified date and stale banner (§6.5). No silent cache-first HTML.
- **Network state**: do not rely on `navigator.onLine` alone (captive portals); handle failed fetches with honest messages and cached fallback. Share falls back to copy when Web Share is unavailable.
- No push notifications, no background sync, no periodic sync, no background fetch (not supported on iOS and needs a server).
- **Browser floor**: latest two versions of Chrome, Edge and Firefox on desktop; Chrome on Android (current and one previous major); Safari on iOS 16.4+ and current iPadOS. Others should degrade to text, not break. No IE, no Opera Mini, no KaiOS in V1.
- **Budgets**: targets in §6.3; first load on a mid-range Android over 4G should be usable in under 3 seconds on a warm CDN; every route works with JavaScript-independent content where practical (progressive enhancement is preferred, not required beyond the offline behaviour).

---

## 9. Accessibility, language and audio

### 9.1 Accessibility (target WCAG 2.2 AA on all four guides; verified by automated checks plus manual device tests)

- Contrast ≥ 4.5:1 for body text and ≥ 3:1 for large text and UI outlines; colour is never the only carrier of meaning (red flags use icon + heading + words).
- Touch targets ≥ 44 × 44 px with 8 px spacing; full-row tap areas for checkboxes and Listen; visible focus ring; keyboard-operable on desktop; logical heading order; landmarks; skip link.
- Text resizes to 200% without loss and reflows at 320 px width; no horizontal scrolling for prose; tables stack on narrow screens.
- `lang="en-IN"` / `lang="hi-IN"` set on the document and on mixed-language spans so screen readers pronounce correctly.
- No motion that carries meaning; honour `prefers-reduced-motion`; no autoplay, no flashing, no timing pressure, no carousels.
- Forms: there are no inputs, but checkboxes are real labelled controls with a 44 px hit area, state announced, and a working "select all / clear" where offered.
- Tested with TalkBack (Android) and VoiceOver (iOS) on at least Home → guide → Bag Check tick and Home → guide → Listen. Screen-reader pass is a launch gate, not a nice-to-have.
- Audio is never the only way to get information: every audio block has its text on screen. Listen controls have accessible names and announce playing/paused. If audio is missing or fails, the button is hidden or shows a plain failure message; the task never depends on it.

### 9.2 Language

- Two locales in V1: `en-IN` (simple English) and `hi-IN` (Devanagari, conversational Hindi with common English words; the official English form label is shown alongside in Form Help). One language switch, persisted locally. UI and content switch together; no mixed-language screens.
- No other languages in V1. Scaling rule: every string already lives under a locale key, and the build fails on a missing locale, so adding a language later is content + audio + a fluent reviewer, not a rewrite. Do not add a third locale until Hindi has survived one full review cycle (§4.2).
- No Latin-script Hinglish text in V1 (it would double content, audio and review for one script). Hindi audio narration is conversational Hinglish by design.
- Translation is written for the Indian reader, then edited by a fluent reviewer; no unreviewed machine translation ships. The glossary fixes one Hindi rendering per term and the build checks term references.
- Errors and empty states are written in the same plain-language style, in both locales.

### 9.3 Audio

- Pre-rendered at build from approved scripts, one clear voice per locale; no cloned or celebrity voices; the voice/TTS licence must permit public use and be credited in About. If no licensed voice is confirmed by 5 Jan, hide Listen and ship text (D5).
- Steps get full audio; other sections get short spoken summaries. One tap per block, no autoplay, no auto-advance, no speed control in V1. Playback pauses when navigating away.
- Hindi audio QA: a human listens to every Hindi file once and to every English step file once before launch; fix pronunciation by respelling the speech script, not the on-screen text.
- Device speech synthesis is not used in V1 (quality and offline support vary by phone); if ever added later, it is a fallback with a visible "device voice" label.

---

## 10. Risks that could kill V1

Likelihood/impact: H/M/L. "Kill/early warning" is what we watch before 12 Jan.

| # | Risk | L/I | Mitigation in this spec | Kill / early warning |
|---|---|---|---|---|
| R1 | **Stale or wrong content** (fee, document list, portal URL) causes a wasted trip or wrong payment, and destroys trust | H / H | Source registry with dates and initials; build blocks stale sources; UI shows verified date; client-side stale banner and fee masking (§6.5); CI link check weekly; 12 Feb re-verification owned | No named content owner/verifier by 31 Dec → no launch. Any fee without a source or date → block release |
| R2 | **Real counters differ from official pages** (extra documents, "bring affidavit", branch-specific rules) and users blame the app | H / M | Frame every claim as "the official source says"; never claim branch practice; tell users to ask for the requirement in writing; tester debrief logs mismatches as content issues | Two or more testers report the same unexplained mismatch → add an "offices sometimes ask for" note with tester evidence or remove the claim |
| R3 | **Liability and perception** (mistaken for government, seen as advice, trademark/emblem misuse) | M / H | Not-a-government-app line; no emblems/logos; no "official"; no advice; no money flows; sourced wording; "Aadhaar" kept out of name/logo; grievance contact | Any complaint about impersonation or a government body → owner reviews before continuing |
| R4 | **Low trust / no distribution**: "who are you?" and no install | H / M | Sources and dates on every claim; About explains verification; share is a useful checklist by itself; no install gate; testers' own networks and college groups; custom domain recommended | Testers would not open it at a counter or won't send it → do not spend on growth; fix the guide first |
| R5 | **Hindi quality**: machine-sounding translation, wrong official terms, poor audio | M / H | Fluent reviewer; fixed glossary; English form labels kept; audio script written for speech and fully QA'd; Hindi-first testers in the sample | No Hindi reviewer → Hindi is not claimed; launch blocked until reviewed or D5 fallback applied |
| R6 | **Device failure**: audio missing on some phones, offline lost on iOS, slow on low-end Android | M / M | Pre-rendered cached audio; honest offline wording; read-back before "saved" label; real Android + real iPhone tests; weight budgets | Audio fails on more than 2 of 10 tester phones, or offline fails on a tested iPhone → hide/repair, do not ship a broken promise |
| R7 | **Scope and schedule**: 12 Jan with a 7-day build, content and audio in parallel, no content role in the plan | H / H | No backend; one feature; pre-agreed cut order; content freeze 4 Jan; parallel content with design; fixed schema | Content for a workflow not verified by 4 Jan → cut it (Passport first) and ship complete guides only. Never cut sources/dates, Hindi review, or the test gate |
| R8 | **Privacy incident from a future feature or misconfigured analytics** (IDs accidentally collected or sent) | L / H | No inputs, no uploads, no backend; CSP; input audit; no session replay; analytics cookieless and minimal; any new input/account/third party needs a new spec | Any PR adding a text field, upload, account or tracking script without spec change → block |
| R9 | **Impersonation/misuse** of the checklist (a tout prints it with their number, a lookalike app, users thinking we take payments) | M / M | Share text carries canonical URL and verified date; app never asks for money or IDs; no emblems; brand rules; report channel | Lookalike site or misuse reported → owner publishes a note on the About page |
| R10 | **Voice/licence and IP** (TTS voice not licensed for public use, copied text or form images) | L / M | Licence check before generating audio; credit in About; no scans of real forms, only original schematic diagrams; content written, not copied | No licence evidence for a voice by 5 Jan → no audio (D5 fallback) |
| R11 | **Content capacity and burnout**: the owner is the only verifier and must re-verify in February | M / H | Scope cut to what one owner can verify; 4 Jan freeze; explicit February commitment; CI does the link checking | Owner cannot commit to the 12 Feb recheck → limit launch to fewer workflows or delay |
| R12 | **Under-18 or guardian-required steps** handled wrongly (a minor wastes a trip) | L / M | Guardian notes where required, verified at freeze; no data collected; no adult-only claims for steps that need a guardian | Any tester under 18 reports being blocked by a guardian rule not mentioned → content bug, fix before launch |

**Launch-blocking conditions (any one stops 12 Jan):** no human-verified sources and dates; a broken official link in a shipped guide; Hindi unreviewed; offline fails on iOS or Android; the input audit fails; fewer than 9 of 10 testers complete the core action unaided; any unresolved impersonation or safety complaint.

---

## 11. How success is measured

### 11.1 What "done" means for a user (the core action)

**Prepare for one visit, unaided:** pick the right guide → open Bag Check → tick the items they need to carry → find the official fee and one red flag → find the official source link and its verified date. "Finish the core action without help" in `docs/ORCHESTRATION.md` means this, not getting a bank account approved. Offline use is a separate gate (G4).

The launch test cannot prove a real visit succeeded — that takes weeks and depends on the office. It can prove people understood what to carry and what not to pay. Outcome is measured later, by follow-up, and reported as learning, not proof.

### 11.2 Launch test (8–11 Jan, n = 10; owner recruits by 6 Jan)

Profile: ages 18–24 (at least 7 aged 18–21); at least 4 women; at least 5 Hindi-first; at least 6 on Android including one phone with 4 GB RAM or less; at least 2 on iPhone; at least 3 who have never opened a bank account or applied for PAN; mix of metro and tier-2/3. Testers use their own phones and their own context ("you are opening your first bank account on Saturday"). No real documents are shown, photographed or entered; notes use codes T1–T10, no names or phone numbers in the repo; recordings deleted after the debrief and never put in AI tools.

Tasks: T1 core action above; T2 after three minutes, without looking: name two things to carry, the official fee (or where it is shown), one thing someone might try; T3 find the official source and say why they trust it; T4 switch language and play one audio clip; T5 save offline, turn on airplane mode, open Bag Check, tick an item, return to Home, confirm the tick is still there; T6 send the checklist to a real person.

**Launch gates — all must pass, or delay/cut scope (D8):**

| Gate | Target |
|---|---|
| G1 Core action, unaided, on own phone, ≤ 5 minutes | ≥ 9 of 10 |
| G2 Comprehension: two must-carry items, official fee or where shown, one red flag | ≥ 8 of 10 |
| G3 Can point to the official link and explain trust (source + date) | ≥ 8 of 10 |
| G4 Offline: save then airplane mode works for Steps + Bag Check, ticks persist | Pass on 2 Android, 2 iPhone (one installed), 1 laptop |
| G5 Audio plays and is understandable; if audio is in scope | ≥ 8 of 10 phones; ≥ 4 of 5 Hindi-first testers find Hindi clear; ≥ 2 use Listen unprompted |
| G6 Share | ≥ 3 of 10 send a checklist to a real person; ≥ 6 say they would |
| G7 Accessibility | Automated checks pass; TalkBack and VoiceOver run-through of Home → Bag Check tick and Listen with no blocker |
| G8 Privacy audit | Zero input fields; no network requests other than app assets and approved analytics; no personal data in local storage |
| G9 Content audit | 100% of fee/rule claims carry source + date; 100% of links resolve on launch day; no unresolved official-vs-counter discrepancy |

If a gate fails: fix the failure if it is a bug in the window; otherwise cut scope (pre-agreed order) or move the date. Never launch with a failed G1–G4 or G8.

### 11.3 First four weeks after launch

Cookieless aggregate only; no user IDs, so no per-person return rate or cohort analysis in production (state this when reporting numbers).

- **Use**: Bag Check opened on ≥ 50% of guide opens; "all items ticked" on ≥ 25% of Bag Check opens; Fees & Red Flags opened on ≥ 40%. Directional, small numbers.
- **Sharing**: share taps ≥ 5 per 100 guide opens; copy-fallback taps counted.
- **Offline**: "Save for offline" used on ≥ 10% of guide hubs; no crashes reported offline.
- **Freshness**: 100% of workflows re-verified by 12 Feb; links 100% resolving; median time to fix a content report ≤ 7 days; zero unresolved reports older than 48 hours at launch.
- **Safety**: zero reports of the app asking for ID, OTP or money (should be structurally impossible); every "asked for more money than the official fee" chip becomes a content issue within 7 days and is either matched to a warning in the guide or added.
- **Tester follow-up** (consenting testers who actually visited, 2–4 weeks after launch, n ≥ 6): ≥ 5 report no extra trip caused by a missing document; ≥ 5 knew the official fee before paying. Reported as self-reported, small-sample learning.
- **Return**: only measurable with the tester cohort (target ≥ 30% reopened a guide within 7 days); not measured in production.

### 11.4 Instrumentation

- Page-view routes already give the funnel by workflow and locale: `/g/{id}`, `/steps`, `/bag`, `/fees`, `/form-help`, `/terms`, `/about`.
- Optional custom events if the analytics tool supports them: §7.2 list. No free text, no IDs.
- Optional anonymous outcome chips at the end of each guide ("After the visit: did it work?" — Done / Not yet / Extra documents asked / Asked for more money than the official fee / Other problem). One tap, not stored on device, sent only as an aggregate event, hidden if analytics is not approved. No follow-up contact is collected, so the guide's own "If it goes wrong" section must carry the next step.
- **Anti-metrics**: installs, daily active users, session length, pages per visit, notifications opened. Short sessions and fast exits are the goal. No streaks, no re-engagement prompts, no push.

---

## 12. Content operations and schedule

### 12.1 Who does what

| Work | Who | Rule |
|---|---|---|
| Spec, scope, cuts | Griller | This file |
| Content drafting (EN + HI), source registry, audio scripts | Content owner (human; may use AI for drafting from public official pages only) | No tester data, no personal data, no unpublished user stories in AI tools |
| Source verification of record | Verifier (human, may be the same person) | Opens every URL on the date; checks fee, document, step, date; initials in `sources.json`; an agent can prepare the checklist but cannot be verifier of record |
| Hindi edit and audio read-through | Fluent Hindi reviewer (human) | Edits for meaning, fixes terms, listens to every Hindi audio file |
| Build, audio generation, PWA/offline | Frontend | Follows this spec; content pipeline and validation scripts are the backend role's job (there is no server) |
| Link check, scheduled jobs | Backend role / CI | Free CI on every build and monthly |
| Testing | User bot, then owner's 10 testers | Synthetic data only; no real IDs |
| Bug fixes, re-verification | Bug fixer + verifier | Any factual change re-opens verification for that fact |

The orchestration plan has no content role. That is the single biggest planning gap: **a named human content owner and a human verifier are launch requirements** (D1). Without them, cut to fewer workflows; do not let agents verify facts.

### 12.2 Schedule (content runs in parallel with design and build)

Dates are deliberately tight because the orchestration plan allows one week of build. D1–D5 must be answered on 31 Dec for design to start, and content drafting must start the same day. Nothing below is optional except the workflows marked for cutting.

| Date | What happens | Gate |
|---|---|---|
| 29–31 Dec | Owner approves this spec (D1–D5). Design and UI/UX start only after. Content owner and Hindi reviewer confirmed. | Spec approved |
| 31 Dec–2 Jan | Draft all four workflows in English against sources; draft Hindi; book testers; build audio scripts | Drafts exist for 4 workflows |
| 3 Jan | Verifier opens every source, confirms every fee/document/step/date; initials recorded | Every claim sourced and dated |
| 4 Jan | Hindi review done; audio scripts locked; **content freeze**. Any workflow not verified is cut (Passport first) | Frozen, verified content |
| 5–6 Jan | Audio generated and QA'd; content integrated into the build; validation, link check, input audit pass | Build contains verified content only |
| 1–7 Jan | Frontend/backend work; daily build; user bot tests from 5 Jan | Build and tests pass |
| 8–11 Jan | Owner's 10 testers; bug triage daily; factual fixes re-verified; no new content | Launch gates in §11.2 |
| 11 Jan | Owner reviews gates; go/no-go | Go or delay/cut |
| 12 Jan | Launch | — |
| 12 Feb | First full re-verification of all sources (fees and links), then every 30 days | Review cadence met |

After content freeze, a factual change needs re-verification and a content version bump. Typo and copy fixes in both locales do not.

---

## 13. Owner decisions (full)

| ID | Decision | Why it matters | Recommendation / default | Needed by |
|---|---|---|---|---|
| **D1** | Name the human content owner, the human source verifier, and a fluent Hindi reviewer. Commit roughly 4–5 hours a day from 31 Dec to 4 Jan. | Every screen is a factual claim; no agent can be verifier of record; the plan has no content role | Owner is content owner and verifier; hire or recruit one Hindi reviewer. If not confirmed by 31 Dec: **cut Passport**, ship 3 workflows | 31 Dec, 6 pm IST (blocks design) |
| **D2** | Confirm the four workflows; confirm Scheme & Policy Translator is out of V1; confirm the pre-agreed cut order (Passport → cheque-basics section → PAN correction/reprint section → audio summaries). | Locks navigation, content templates and the later list; protects the date | Approve as written. If schemes must be in V1, cut one workflow and allow static cards only, no eligibility filter | 31 Dec (blocks design) |
| **D3** | Privacy posture and operations: no backend, no accounts, no AI, no uploads; cookieless aggregate analytics (which tool, or none); monitored report email and 48-hour response; domain, hosting and who owns them. | Blocks privacy notice, About page, share URL and the test plan | No backend; one cookieless tool; owner-monitored email; custom domain owned by the owner (recommended for trust) | 31 Dec (blocks design) |
| **D4** | Trust and brand stance: independent, not a government app; no emblems or logos; no "official" language; no payments; no ads or sponsors, now or later; "Aadhaar" kept out of name, logo and domain. | Legal exposure and user trust; shapes header, footer, About and all copy | Approve as written | 31 Dec (blocks design) |
| **D5** | Language and audio: English + Hindi (Devanagari, conversational Hindi with English form labels); Hindi narration in Hinglish; pre-rendered audio at build; no runtime AI speech; no third language; no Latin-script Hinglish in V1. Approve the TTS/voice licence rule and the fallback if no licensed voice is found by 5 Jan. | Affects layout, size budgets, cost and the central accessibility promise | Approve as written. No licensed voice by 5 Jan → hide Listen, ship text | 31 Dec (blocks design) |
| **D6** | Tester profile, recruitment and consent: 10 testers matching §11.2, recruited by the owner by 6 Jan; consent script; anonymised notes; no real documents; recordings deleted. | The launch gate depends on real target users, not the team's friends | Approve profile; owner recruits through college/WhatsApp networks | 3 Jan |
| **D7** | Post-launch owner and stale-content degradation: same content owner; 12 Feb re-verification, then monthly for fees/links; 48-hour response to reports; accept the client-side stale banner and fee masking rule in §6.5. | Without this, content goes stale and trust dies; the app must fail safe | Approve as written | 3 Jan |
| **D8** | Accept the launch gates and the principle: delay or cut scope rather than launch with unverified content, unreviewed Hindi, or untested offline; short sessions and low installs are not failures. | Prevents shipping a broken promise under date pressure | Accept | 3 Jan |

**Open question for the owner (not blocking):** would you personally run 3 short WhatsApp calls with target users between 1 and 3 Jan to pressure-test the four workflow choices and the "wasted visit" assumption? It is the cheapest evidence we can get before the build. Log answers in `docs/TASKS.md` without names or numbers.

---

Approved by: Dhairya Pratap Solanki  Date: 29 Dec 2026
This spec is frozen. New ideas go to Later via `docs/TASKS.md`.

