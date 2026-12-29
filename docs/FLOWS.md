# Samjho — V1 User Flows, Layouts & Accessibility Spec

Status: **APPROVED at Gate 2 by the owner · 29 Dec 2026** (Stage 2b · UI/UX) — frozen; changes need an approved revision or a planned task.
Aligned to: `docs/SPEC.md` **v3 (approved & frozen 29 Dec 2026) + §0.5 post-approval owner amendment** (authoritative) · `docs/DESIGN.md` (approved **Direction B · Margin**) · `docs/design-tokens/tokens.json` + `tokens.css`.
Scope: the five V1 routes only — `/` (Home), `/checklist`, `/cheque`, `/schemes`, `/about`; unknown paths fall back to Home. Everything else is Later (§7).

How to read this file:

- **Must** = an acceptance criterion for build and test.
- `{appName}` is `brand.name` interpolated from the **single brand config** (never a literal in UI code).
- Where this file says "8 fields", "5 schemes", "6–8 steps", "16 clips" it is describing **data and caps for builders** — these numbers must never appear as counts in UI copy.
- **Draft** = copy not yet signed off (English drafts by UI/UX need content-owner confirmation; all Hindi is a draft until the fluent Hindi reviewer signs off, G3).
- Flows decisions that touched SPEC/DESIGN ambiguities are recorded in **§8 Open items and Gate 2 decisions** — O-1, O-2, O-3, O-7 and O-8 are resolved by the owner's Gate 2 approval (29 Dec 2026); O-4, O-5, O-6, O-9 and O-10 remain follow-ups. Nothing here overrides SPEC.

---

## 0. V1 surface at a glance

| Route | Screen | Type | Audio | User inputs | Local state | Runtime-hide floor (SPEC §6.4) |
|---|---|---|---|---|---|---|
| `/` | Home | Support page | None | None (links only) | None | A feature card exists only when that feature is available |
| `/checklist` | First Bank Account — Visit-Ready Guided Checklist | Feature a | None | Native checkboxes (ticks) + Reset button | `samjho:checklist-ticks` | Steps <6, bag items <8, fee rows <2, red flags <3, or complaint route missing → route hidden |
| `/cheque` | Interactive Cheque Walkthrough | Feature b | EN + Hinglish clips (current language), never autoplay | Buttons only | None (open tip + playback state in memory) | Fewer than 6 verified fields → route hidden |
| `/schemes` | Lean Scheme Decoder | Feature c | None | Native radios, stepper buttons, Reset, disclosures | None (answers, groups, expanded cards in memory only) | Fewer than 3 verified cards → route hidden |
| `/about` | About | Support page | None | None (links only; `mailto:` link) | None | Not hideable |
| any other path | Home content (404 fallback) | — | None | None | None | Unknown routes never expose content |

Global: **404 → Home**; a direct URL to a hidden feature renders the **neutral re-check notice** + Home link (never stale facts, never a count, never the word "UNVERIFIED").

---

## 1. Principles and global shell

### 1.1 Non-negotiables for every screen

1. **Zero-login first value.** No account, no sign-up wall, no onboarding carousel, no consent interstitial, no cookie banner, no install prompt. Home is the landing surface; every available feature is **≤1 tap** from Home.
2. **First value within 10 seconds.** Text paints first from static HTML/CSS; system fonts render immediately and display fonts swap in without blocking; at most one preload (Newsreader Latin). No modal or overlay delays the first screen. Lab target: LCP ≤2.5 s on mid-range Android, throttled 4G; CLS ≤0.1. The 10-second window is the user-facing outer budget (test S-01).
3. **Phone first.** Baseline 360×640 CSS px; must reflow at 320 px with no horizontal scroll; tablet 768 px; desktop ≥1024 px. Touch targets ≥44 px (48 px for primary actions, Listen, steppers, filter chips; checkbox rows ≥56 px; ≥8 px gaps).
4. **No dead ends.** Every screen carries header nav (Home, About) and footer; notices carry a Home link; unknown routes render Home; offline outbound links explain what happened and show the URL.
5. **Hidden means absent.** Unverified or expired content is never rendered (no badge, grey row, placeholder, "coming soon"). Unavailable features lose their Home card and route; direct URL → re-check notice. UI copy never states field, step, source or scheme counts.
6. **No inputs.** Only links, buttons, native checkboxes, native radios and `<details>/<summary>`. No text/search/ID inputs, no uploads, no share, no image export.
7. **Audio only on `/cheque`.** Checklist and scheme cards are text-only. No Listen control, audio icon or audio state exists anywhere else.
8. **Light only.** `color-scheme: light`; no theme toggle; dark tokens reserved and unwired.
9. **Trust line exact, on Home and in the global footer:** **"Independent guide. Not a government website."** No emblems, bank/scheme logos, "official" claims about Samjho. "Official portal/source" only names a linked government page.
10. **Provisional brand.** All name/tagline/PWA-name/page-title/About strings come from the single brand config. Working name / tagline are never shown with a user-facing "provisional" badge on Home or About (DESIGN §3.1; O-3 approved at Gate 2 — provisional status lives in docs and release notes only).

### 1.2 Shell regions, landmarks and order

DOM order (every route):

| # | Region | Element / landmark | Content | Notes |
|---|---|---|---|---|
| 1 | Skip link | `<a href="#main">` | "Skip to content" (EN draft) | First focusable; visually hidden until focused; `z` 60; ≥44 px |
| 2 | Header | `<header>` + `<nav aria-label="Primary">` | Brand link (Cleared Tick mark + wordmark from config), Home, About, language toggle | In normal flow (not sticky) in V1 — guarantees nothing covers content at 320×568. No tagline, no search, no account, no share, no install, no hamburger |
| 3 | Banner region | in-flow `<div>` directly under header | Offline banner (above), update banner (below) | Non-blocking, one of each at most; never three stacked |
| 4 | Main | `<main id="main" tabindex="-1">` | Route content (one `<h1>` per route) | Receives skip-link focus |
| 5 | Feature sources footer | `<section aria-labelledby>` inside main | "Checked [date] from N official sources" + source list + per-item checked dates | Feature routes only (`/checklist`, `/cheque`); N and dates come from verified data |
| 6 | Global footer | `<footer>` | Trust line (exact), About link, Report a correction link → `/about#corrections` | Corrections email and reviewer credits live on About only (O-2 approved at Gate 2) |

- **Safe areas (standalone PWA):** header/main/footer horizontal padding adds `env(safe-area-inset-left/right)`; header adds `env(safe-area-inset-top)`; footer bottom padding adds `env(safe-area-inset-bottom)`. No fixed/sticky element sits over content (skip link excepted).
- **Overlay policy:** V1 uses no dialogs, sheets, drawers or toasts for core flows. Tip panel is in-flow. Transient confirmations are inline polite text.

### 1.3 Header

| Part | Spec |
|---|---|
| Brand link | Mark (Cleared Tick, 28–32 px in header) + 8 px gap + wordmark, real text. English UI: "Samjho" (Newsreader 600); Hindi UI: "समझो" (Noto Serif Devanagari 600, `lang="hi"`). Link to `/`. Accessible name = app name + Home: EN "{appName} — Home"; HI draft "समझो — होम" (pending reviewer). Min sizes: mark 20 px UI / 28 px header; Latin wordmark ≥88 px wide; Devanagari ≥112 px; never scale below. |
| Primary nav | Links "Home" and "About" (Hindi drafts pending reviewer). Current route gets `aria-current="page"`. Targets ≥44 px, ≥8 px apart. |
| Language toggle | Two-option segmented control: `<div role="group" aria-label="Language">` with two `<button aria-pressed>` — "English" (label `lang="en"`) and "हिंदी" (label `lang="hi"`). Active option `aria-pressed="true"` and marked by weight + fill/underline (never colour alone). Each target ≥44 px. Detailed behaviour in §1.6. |
| 320–359 px | Header wraps to two rows: row 1 brand lockup; row 2 Home/About + language toggle. Never scales the wordmark below minimum, never scrolls horizontally. |
| 360 px+ | Single row when it fits inside the gutters; if not, wrap to two rows (never shrink targets). No tagline in the header bar at any width. |
| Absent | Search, account/login, share, export, install button, hamburger menu, theme toggle, "Aadhaar" or emblems, extra nav links, social links. |

### 1.4 Footer and banner region

| Element | Content / behaviour |
|---|---|
| Global footer | Line 1: trust line exact. Line 2: About link; "Report a correction" link to `/about#corrections` (O-2 approved at Gate 2). No email address in the footer. Wraps at 320 px. |
| Feature sources footer | Inside `/checklist` and `/cheque` before the global footer: "Checked [date] from N official sources" (N = count of distinct verified sources in the registry for this feature; date = build's verification date, shown with `<time datetime>`), then a list (or labelled disclosure) of sources: title, publisher, domain shown, checked date, external-link marker. Rendered only from verified records. |
| Offline banner | Trigger: `navigator.onLine === false` / `offline` event. Style: `--fp-warning-bg` / `--fp-on-warning-bg`, cloud-off icon (`aria-hidden`), exact copy **"Offline — showing your saved copy."** Stays below the header in flow; non-modal, no dismiss button, content remains fully usable. Hides on `online`. Announced once via global status region (`role="status"`), not re-announced on every route. |
| Update banner | Trigger: a new service worker is installed and waiting. Style: `--fp-info-soft` / `--fp-on-info-soft`, refresh icon, exact copy **"A new version is available — Refresh"** with a real primary **Refresh** button (≥44 px). Press → activate waiting worker, clear old caches, reload once. Never auto-reloads, never interrupts a task, no auto-dismiss timer. Sits under the offline banner if both are visible. |
| Outbound-link offline notice | Per-link inline, inserted directly after the tapped link: **"You're offline — this link needs internet"** + the URL as selectable mono text (`overflow-wrap: anywhere`, 14 px+). `role="status"`. The link does not navigate while offline. See §1.8. |

### 1.5 Skip link, landmarks, titles

- Skip link is the first focusable element on every route; on focus it becomes visible at top-left (not covered by header), z 60, ≥44 px, focus ring visible; Enter moves focus to `<main id="main" tabindex="-1">`.
- Landmarks per route: one `<header>`, one `<nav aria-label="Primary">`, one `<main>`, one `<footer>`; no nested `<main>`; sections inside main are `<section aria-labelledby>` with real headings.
- One `<h1>` per route; heading levels never skip. Heading levels are semantic; visual size comes from tokens, not from the tag.
- `<title>` pattern: "{Screen} — {appName}" EN, interpolated from brand config. Proposed: Home "Home — {appName}"; Checklist "First bank account checklist — {appName}"; Cheque "Cheque walkthrough — {appName}"; Schemes "Scheme decoder — {appName}"; About "About — {appName}"; hidden-route notice "Being re-checked — {appName}". Hindi titles are drafts pending reviewer.
- No per-scheme title or route exists: `/schemes` is the only schemes URL.

### 1.6 Language toggle behaviour (English ⇄ हिंदी)

| Aspect | Rule |
|---|---|
| Default | English (`en-IN`) when `samjho:lang` is absent or invalid. |
| Values | `samjho:lang` = `"en-IN"` or `"hi-IN"` only. |
| Switch mechanics | Client-side re-render of all strings on the current page — **no navigation, no reload**, so scroll position, open cheque tip, scheme answers/expanded cards and tick state survive. Text is swapped from the verified language bundle; no partial mix of languages. |
| `<html lang>` | `en` or `hi`. Mixed English form terms inside Hindi text get `lang="en"` spans where markup allows (e.g., "KYC", "IFSC", "SMS"). |
| Wordmark | Latin "Samjho" in English UI ⇄ "समझो" in Hindi UI (real text). Manifest name stays Latin `Samjho` in both. |
| Tagline slot | English UI: "Samjho. Check. Then go." where a tagline is shown (Home, About). Hindi UI: slot is **empty** (`taglineHindi: null`) until the reviewer signs a Hindi tagline. Never show the English tagline inside Hindi sentences; never invent one. |
| Focus | Focus stays on the toggle button that was pressed. |
| Scroll/position | No scroll jump on toggle; content swaps in place. No smooth scroll. |
| Announcement | One polite status message: "Language: English" / Hindi draft ("भाषा: हिंदी", pending reviewer). Page content is not wrapped in a live region. |
| `/checklist` | All section text, labels, fee rows, red flags, sources swap. Ticks unchanged. |
| `/cheque` | Stops any playing clip; swaps tip text, field names, disclaimer, SAMPLE label, and the audio language for the open field (English clip ⇄ Hinglish clip); open field stays open; Listen resets to idle. |
| `/schemes` | Swaps labels, groups, disclaimer, cards. Filter answers and expanded state (memory) unchanged; live region language updates on next change only. |
| `/about` | Swaps all copy; language toggle stays. The Devanagari companion "समझो" beside the Latin name on About stays visible in both languages (`lang="hi"`). |
| Hindi completeness | The toggle is rendered only when **all** Hindi strings on all five routes are reviewer-signed. A partial Hindi bundle must fail the build (G3) — never fall back to English inside Hindi UI. |
| Offline | Works from cache; only `samjho:lang` is written. |

### 1.7 "No dead ends" rules

| Situation | What the user gets |
|---|---|
| Unknown path / 404 | Home content (trust line, cards for available features, About link). No per-scheme or extra routes exist. |
| Feature hidden (unverified / stale below floor) | Home card and all links absent. Direct URL → neutral notice: **"Some details are being re-checked, so they are hidden until verified. Check the official source or come back later."** + a Home link. Nothing else, no counts. |
| Feature becomes hidden while the user is on it (date rolls past `recheckBy`, SW update) | On next navigation/refresh the route renders the same notice. No mid-reading interruption. |
| Tapped outbound link while offline | Inline notice + selectable URL; page state unchanged. |
| Audio unavailable | Tip text always visible; inline message explains what to do (§2.3). |
| Empty filter result (all remaining cards contradicted) | Visible empty-result line + "Show all schemes" access + Home nav/footer (§2.4). |
| Script/init failure | Static page content still readable; the affected interactive region renders nothing rather than a placeholder; Home still offers nav/footer. |

### 1.8 Outbound links (shared by checklist, cheque sources, schemes, About)

- Only verified official URLs from the source registry. `https`, official allowlist, no shorteners/redirects/tracking parameters.
- `<a href target="_blank" rel="noopener noreferrer">` with an external-link icon (`aria-hidden`) and **visible destination domain or official destination name** in the link text.
- Visible surrounding text: external-link note **"opens the official portal in a new tab"**; where space allows (scheme card expanded body, complaint block, sources footer heading) the leaving notice **"You are leaving {appName} — an official portal opens in a new tab."** is shown before/with the first link. `{appName}` interpolates `brand.name`.
- Accessible name starts with the destination, not "click here"; the note is included (e.g., "cybercrime.gov.in — opens the official portal in a new tab").
- **Offline tap:** click is intercepted (offline = `navigator.onLine === false` or `data-online="false"` on `<html>`). No navigation; an inline `role="status"` notice appears directly after the link: **"You're offline — this link needs internet"** + the URL as selectable text (mono, `overflow-wrap: anywhere`). Tapping again offline does not duplicate the notice. When the link is inside a collapsed card, the card is opened first by the user as usual; the notice lives in the expanded body.
- No outbound link is ever cached or prefetched.

### 1.9 Direction B · Margin styling hooks (build reference)

Use tokens only (no raw hex). This is a mapping guide, not new design.

| Pattern | Hook |
|---|---|
| Page background / cards | `--fp-bg` page; `--fp-surface` cards, flat, 1 px `--fp-border`, radius `--fp-radius-card` (16 px), `--fp-e0`; sunken blocks `--fp-surface-sunken` |
| Text | `--fp-text` for all content; `--fp-text-muted` only for non-critical metadata (never fees, tips, catches, disclaimers, dates, warnings) |
| Headings | `--fp-font-display` at ≥22 px only (Newsreader 600 / Noto Serif Devanagari 600), fallback per DESIGN §2.3 if the 90 KB cap or LCP is at risk; body/UI/actionable text always `--fp-font-sans` |
| Highlighter | `--fp-highlight` / `--fp-on-highlight` as a **background band only**, functional: key sentence per step, selected cheque field label, selected list row, active filter chip, "Common mistake" line, tick fill. Never a text colour, never a status colour on its own, never >~20% of a screen |
| Selected/active state | Highlighter + ink outline/underline + a text marker ("Selected") or bolder label + filled native control |
| Controls | Radius `--fp-radius-control` (12 px); outline buttons `--fp-border-strong`; primary buttons `--fp-primary` / `--fp-on-primary` / hover `--fp-primary-hover` |
| Focus | 3 px ring in `--fp-focus`, 2 px offset; two-tone on filled buttons; never removed |
| Motion | 240 ms highlighter swipe (`scaleX` from left), 160 ms underline/chevron, 120 ms tick, 80 ms press, 240 ms panel rise (6 px + opacity). No bounce/loop/auto-advance. Reduced motion: all become instant swaps (opacity ≤100 ms allowed, no transforms) |
| Tags (Bag Check type, etc.) | Radius `--fp-radius-tag` (8 px), soft tint, icon + word, never colour alone |
| Red flags | Plain text list, ink-first, 3 px `--fp-danger` left rule, semibold lead-in "If anyone asks you to…"; no icons, no red cards |
| Catch strip | Labelled "The catch" strip on `--fp-warning-bg` / `--fp-on-warning-bg`, always visible |
| Disclaimers / re-check notice / offline link notice | `--fp-info-soft` / `--fp-on-info-soft` (or `--fp-surface-sunken` + `--fp-text`) with a 3–4 px `--fp-primary` or `--fp-border-strong` left bar; calm, not alarm-red; body size |
| Destructive-looking controls | "Reset ticks" is a neutral outline/text button, never red |
| Listen pill | `--fp-radius-listen` (999 px), ≥48 px tall; `--fp-primary` fill or outline with strong border; icon + visible label + duration |
| Margin numerals | Tabular numerals (`font-variant-numeric: tabular-nums`), system sans 600 |
| Borders | `--fp-border` decorative only; any boundary that carries meaning (control, checkbox, selected marker, disclosure, stepper, selected field) uses `--fp-border-strong` or stronger |

### 1.10 Responsive baseline

| Width | Gutter | Layout |
|---|---|---|
| 320–359 | 16 px | Min supported. Header 2 rows. Single column. Tables and radio chips stack. Nothing overflows; test at 320 px. |
| 360–479 | 20 px | **Phone baseline (360×640).** Single column. Home max 760 px, other content max 640 px. Fee table stacks into labelled rows (<480). |
| 480–767 | 20 px | Single column; fee table may render as a 4-column table once columns fit; status/gender chips sit inline and wrap. |
| 768–1023 | 24 px | Single column, content max 640 px (Home 760). Serif h1/h2 step up. |
| ≥1024 | 32 px | Home 760 px; `/checklist`, `/schemes`, `/about` keep reading column 640 px; `/cheque` widens to **1040 px** for a two-column layout (§2.3). |

- Reading measure ≤36 em for prose. No justified text. Long URLs break anywhere.
- At 200% and 400% zoom the page reflows to the 320 px rules with no 2-D scrolling (WCAG 1.4.10).
- All targets: min 44 px, primary/Listen/steppers/filter chips 48 px, checkbox rows ≥56 px, gap ≥8 px, `touch-action: manipulation`.

---

## 2. Screen-by-screen layouts and states

### 2.1 Home (`/`)

**Purpose:** answer "what is this and where do I start" in one screen, then hand off to a feature in one tap.

**Layout (top → bottom, inside `<main>`):**

1. **Intro block** (`.home-intro`)
   - Brand lockup with optional tagline line **"Samjho. Check. Then go."** (English UI only; system sans 600, 15–17 px; absent in Hindi UI, where the slot stays empty). The lockup and tagline read from the brand config.
   - `<h1>`: one-line what-this-is (EN draft: "Plain-language help for your first bank account, a cheque, and the schemes you keep hearing about." — no counts; HI pending reviewer).
   - Trust line directly under the intro: **"Independent guide. Not a government website."**
2. **Feature entries** (`<ol>` of available features, fixed order: checklist → cheque → schemes)
   - Each entry is **one link** (whole entry is the hit area; no nested link or "Open" button inside) to its route.
   - Margin numeral (01, 02, 03…) assigned **sequentially across available entries only** (no gaps → hidden features are not implied). Numeral is decorative (`aria-hidden`); the accessible name comes from the link text.
   - Pictogram (sprite icon, `aria-hidden`), feature name as `<h2>`, a one-line description (DESIGN §2.7) and a one-line "what you get" (DESIGN §4.10).
   - Flat `--fp-surface`, 16 px radius, 1 px border, hairline rule between entries, no shadow. Highlighter only as a small accent on the numeral, never a full-card colour block.
   - Minimum target: the whole entry, ≥96 px tall, ≥44 px.
3. **How we check this** block (`/about#verification` pointer)
   - 2–3 lines in plain language (EN draft: "Every fact here has a source link and the date it was last checked. If we can't check something — or a check is overdue — we hide it." — never the word UNVERIFIED).
   - Link: "How we check what's here" → `/about#verification`.
4. **No other blocks.** No search, no stats, no install prompt, no "coming soon", no share, no testimonial, no newsletter.

**Feature entry content (fixed EN one-liners from DESIGN §2.7; "what you get" from DESIGN §4.10):**

| Order | Entry | `<h2>` (EN) | One-liner (EN, from DESIGN §2.7) | "What you get" (EN, from DESIGN §4.10) | Route |
|---|---|---|---|---|---|
| 1 | Checklist | "First bank account checklist" | "Here's what to carry. Tick it off as you pack." | "What to carry, what it costs, what to watch for" | `/checklist` |
| 2 | Cheque walkthrough | "Cheque walkthrough" | "Tap a field on the cheque. The tip opens below, with audio." | "Tap any field to see what goes there; listen in English or Hinglish" | `/cheque` |
| 3 | Scheme decoder | "Scheme decoder" | "Every scheme has a catch. It stays on the card — not hidden in the fine print." | "Verified schemes, with the catch on every card" | `/schemes` |

- Hindi one-liners exist as drafts in DESIGN §2.7 (pending reviewer). The three "what you get" lines are EN drafts; HI pending reviewer.
- **D5 note:** the cheque one-liner and "what you get" mention audio. They are correct while audio is shipped (the Q2 default). If the owner ever signs the D5 text-only fallback in writing, those two strings must switch to an approved no-audio variant (O-6).

**States:**

| State | Trigger | What renders | Must not |
|---|---|---|---|
| Loading | First visit | Static intro, trust line and entries paint with system fonts; display fonts swap in; no skeleton, no spinner, no fade-in on load | No blocking font, no content hidden until JS, no splash |
| Normal (3 available) | Launch | Intro + 3 entries (01–03) + "How we check this" + footer | — |
| Partial (1–2 available) | A feature is below floor / unverified | Only available entries, renumbered 01… with no gap; "How we check this" stays | No disabled card, no empty slot, no count such as "3 of 3" |
| Empty (0 available) | No feature available (not expected at launch) | Intro + trust line + the fixed re-check notice + "How we check this" + footer; no entries list | No blank page, no "coming soon" |
| Error | Verified content module fails to initialise | Same as Empty (no cards; notice); header, nav, footer intact | No stack trace, no error code, no unverified fallback |
| Offline | Offline banner visible | Identical to Normal from cache; cards navigate offline | No dependence on network |
| Update waiting | New SW waiting | Update banner below header | No auto-reload |

**Interactions:** tap/Enter on an entry → route opens at top (new page). Header About / "How we check" → About. Language toggle swaps all Home text in place (§1.6); tagline slot empties in Hindi.

**Journey fit:** first value = reading the intro and seeing the checklist entry (target well under 10 s on a mid-range phone). One tap from here reaches any feature.

---

### 2.2 Checklist (`/checklist`) — First Bank Account, Visit-Ready Guided Checklist

Text only. No audio, no Listen, no share, no export, no inputs, no progress meter, no glossary, no form help. One route, one workflow. Section order is fixed.

**Page head**

- `<h1>`: "First bank account checklist" (EN draft; HI pending reviewer).
- One-line lead: what this page is (EN draft: "For your first bank account in your own name — what to carry, what happens at the bank, and what it should cost."). No counts.
- No hero image, no audio control, no language toggle in the body (header only).

**Section 1 — Reality check** (`#reality`)

| Element | Rule |
|---|---|
| Heading | `<h2>` "Before you start" (EN draft) |
| Body | `body-lg`; who this is for (18–21 first account, student or first job, tier-2/3 town; short); that a first account is usually **one branch visit** — explicitly labelled an **estimate**. Verified where factual. Draft: "This is for you if you're opening your first bank account in your own name. Most people finish in one branch visit — that's an estimate, not a promise; some banks ask you to come back with one more document." |
| Length | 2–4 short sentences. Not a marketing hero. |

**Section 2 — Steps** (`#steps`)

- `<h2>` "Steps" (EN draft).
- Three phase groups in fixed order: **Before you go** → **At the bank** → **After you leave** (EN fixed labels; HI drafts pending). Each phase is a `<section>` with an `<h3>` phase heading (or group label) and an ordered list of steps; step title is an `<h4>` styled at the h3 scale (18 px, system sans or display per DESIGN — actionable text stays sans).
- Each step is a notebook entry: margin numeral (tabular, aria-hidden), short title, body ≤60 words, hairline separator, no nested cards.
- 6–8 steps total in V1 (fewer under P2 floor: 6). Nothing per-step is interactive. No "done" toggle on steps (ticks exist only in Bag Check).
- One key sentence per step may carry the highlighter band (functional, ≤1 per step).

**Section 3 — Bag Check (KYC)** (`#bag-check`)

| Element | Rule |
|---|---|
| Heading | `<h2>` "Bag Check (KYC)" (EN draft) + a one-line intro (EN draft: "What to put in your bag before you leave. Tick items as you pack.") |
| Groups | Three `<fieldset>` with `<legend>`: **"Must carry"**, **"Carry if you have it"**, **"Photos"** (fixed). Group order fixed. |
| Row anatomy | One `<label>` per item, full-width, min-height 56 px, containing: native `<input type="checkbox">` (24 px visual box, whole label is the hit area) → item text (document type name only, e.g., "Aadhaar card (original + self-attested copy)" — document **types**, never numbers) → type tag pill (icon + word, 8 px radius, soft tint): Original / Self-attested / Photocopy / Photo / Optional (exact tag set from `docTag`). "Must carry" rows get a 2 px ink border and heavier label weight. Optional rows stay ≥14 px full contrast. |
| Item count | 8–12 items (floor 8 under P2). Never stated in copy. |
| Tick states | Unticked: box outline in `--fp-border-strong`. Ticked: native `checked` state + highlighter fill inside the box + tick glyph + optional subtle row tint; **no strikethrough** of the document name; no row removal. |
| Persistence | On `change`, write the array of checked bag-item ids to `localStorage["samjho:checklist-ticks"]` (JSON array, item order, unique). On load, read, keep only ids that exist in the verified item list, ignore unknown ids, apply before first paint where possible with **no animation** on restore. If `localStorage` is unavailable (throws), ticks still work in memory for this page view; no error message. |
| Local-only note | Beside the Reset control: fixed EN **"Ticks stay on this device. Reset them before handing the phone to someone else."** (HI draft in DESIGN §2.7). |
| Reset ticks | Neutral outline/text button, ≥44 px, label **"Reset ticks"** (HI draft "टिक रीसेट करें"). Enabled when ≥1 tick; when none are ticked it stays focusable with `aria-disabled="true"` and does nothing. Press → remove `samjho:checklist-ticks`, uncheck all, keep focus on the button, announce **"Ticks cleared"** (HI draft "टिक हट गए") in a polite status region. No confirmation dialog, no undo toast. |
| Not present | Per-item notes, upload, quantity, "packed %", confetti, share, audio. |

**Section 4 — Official fees** (`#fees`)

- `<h2>` "Official fees" + one-line intro (EN draft: "What the bank should charge, from official sources. Anything not listed here is not an official fee.").
- 2–4 rows. A real `<table>` with `<caption>` (visually hidden or visible) and column headers **Fee | What to know | Source | Checked**.
  - **Fee:** amount or rule in `--fp-fs-number` tabular, with a kind marker as text: "Free", "Official fee", "Official amount varies", "Not an official fee".
  - **What to know:** one short sentence, plain text.
  - **Source:** linked official source (external-link icon + destination domain, new-tab note; §1.8).
  - **Checked:** verified date (`<time>`), e.g., "3 Jan 2027".
- <480 px: each row stacks into a labelled definition block (label + value pairs) with the same DOM reading order (Fee → What to know → Source → Checked). Hairline rules only.
- The short "not an official fee" note (e.g., photocopy/shop charges) sits under the table as body text when verified.
- No unverified row; no placeholder row; if the rows ever fall below 2, the whole route hides (states table below; §1.7).

**Section 5 — Scam and OTP red flags** (`#red-flags`)

- `<h2>` "Scam and OTP red flags" (EN draft).
- 3–5 items as a **plain list** (`<ul>`), no icons, no tiles, no red cards. Each item: 3 px `--fp-danger` left rule on the list, semibold lead-in **"If anyone asks you to…"** then the behaviour, then what to do (e.g., "…share an OTP, PIN or CVV — never share it, not even with someone who says they are from the bank."). Items follow the verified content.
- **"If it goes wrong"** block directly after the list: short heading (`<h3>`), 1–2 verified complaint routes as real outbound links per §1.8 — the bank-grievance route and cyber-fraud **1930 / cybercrime.gov.in** (as verified at content freeze). Each link: destination name/domain in text, external-link icon, "opens the official portal in a new tab". One leaving notice for the block.
- Offline: tapping a complaint link shows the offline notice + selectable URL.

**Section 6 — Sources footer** (§1.4)

- "Checked [date] from N official sources" + a list or labelled disclosure (`<details>`/`<summary>` "View sources" placed **after** the "Checked…" line; open state in memory only) listing each source: title, publisher, destination domain, checked date; external links per §1.8.
- Never counts in feature copy; N is the live data count.

**States:**

| State | Trigger | What renders | Must not |
|---|---|---|---|
| Loading | First visit / reload | Full static content on first paint; saved ticks applied without animation; no skeleton | No spinner, no "loading ticks", no blank section |
| Empty (no ticks yet) | Storage empty, or right after Reset | All sections; all checkboxes unchecked; Reset `aria-disabled` | — |
| Normal, saved ticks | Reload with `samjho:checklist-ticks` | Matching boxes checked; unknown ids ignored | No error for unknown ids |
| Reset | Reset pressed | Key removed; all unchecked; focus stays on Reset; status "Ticks cleared" | No dialog, no toast-only signal |
| Storage blocked | `localStorage` throws | Ticks work in memory for this view; Reset clears memory | No crash, no error banner |
| Runtime stale items | Device date passes an item's `recheckBy` | Expired step/bag item/fee row/red flag/complaint link/source removed. If floors still met: sections render with what remains (rows renumber, counts in sources footer recompute). If any floor fails (steps <6, bag <8, fee rows <2, red flags <3, complaint route missing) → route hidden (§1.7 notice) | No "expired" marker, no greyed row, no stale fact with warning |
| Hidden / unverified fixture | Feature below floor at build, or render guard given unverified records | No route generated; Home card absent. Direct URL (if served) → re-check notice + Home link. Components render nothing for unverified records | No partial section, no placeholder row, no count |
| Offline | Banner visible | All sections, ticks, Reset work from cache; source/complaint links show offline notice + URL text | No network dependency |
| Error (content init fails) | Script error before hydration | Static content remains; ticks simply don't persist; sections never disappear because hydration failed | No stack trace, no blank page |

**Layout summary:** single column ≤640 px, 16/20/24/32 px gutters; sections spaced 32–40 px; bag rows full-width; fee table as table ≥480 px; sources as list ≥768 px / disclosure on phone.

### 2.3 Cheque (`/cheque`) — Interactive Cheque Walkthrough

The only feature with audio, the only page with an illustration, and the only page with a selected/open state. Text always carries the full meaning.

**Page head**

- `<h1>` "Cheque walkthrough" (EN draft; HI pending reviewer), one-line lead (EN draft: "A blank sample cheque you can tap. Each field explains what goes there and what to check before you sign.").

**Drawing block** (first in DOM)

| Element | Rule |
|---|---|
| SAMPLE label (real text) | **"Sample — not a real cheque"** as DOM text in a labelled highlighter chip/strip attached to the drawing (top-left edge or directly above it). Always visible, never covered by the tip panel, bold enough to read at 320 px. This is in addition to the SAMPLE mark inside the SVG. |
| Cheque SVG | Inline or same-origin `<svg role="img" aria-labelledby="cheque-title cheque-desc">`. Accessible name: "Blank sample cheque diagram — not a real cheque" (EN draft). Short description: schematic layout of a typical Indian cheque with the fields labelled, drawn blank with fictional numbers, no real bank details (EN draft). Ink line-work only. **Marked SAMPLE across the drawing** (SVG text, `aria-hidden="true"` — the real-text label above carries the meaning to assistive tech). Drawn **blank**: no filled payee, amount or signature; signature line empty. Pre-printed cheque number and MICR band are obviously fictional (e.g., repeating/sequential placeholder-looking digits that do not form a real cheque number or MICR code). **No real bank name, branch, logo, account details, customer name, stamp, signature or security-feature mimicry**; nothing in the drawing is a link. Scales to container width via `viewBox`; no fixed min-width; never overflows. |
| Hotspots | One pointer/touch overlay per verified field, positioned over the field's drawn area. `aria-hidden="true"`, **not focusable, not in the tab order, not `<button>` elements in the accessibility tree**; no accessible name needed. Minimum hit area **44×44 px** even where the drawn field is thin; adjacent hit areas must not overlap ambiguously (amount-figures and amount-words are separated; MICR band sits at the bottom edge). Idle affordance only on pointer devices: `@media (hover:hover) and (pointer:fine)` may show a faint dashed outline on hover; touch has no idle decoration (the drawing must still read as a blank cheque). Tapping a hotspot opens/switch the tip (same result as its list button), stops any playing clip, and never moves focus. |
| Disclaimer | Fixed copy directly under the drawing: **"This is a drawing to learn from. It is not a real cheque or a bank's form. Layout varies by bank."** (HI draft in DESIGN §4.9). |

**Field list** (`<h2>` "Fields on a cheque" — EN draft; the list holds only verified fields, 6–8 per the approved field set; P1 removes the last two without any copy change)

- Placed after the drawing block; in the DOM it always comes before the tip panel.
- One real `<button type="button">` per verified field, in fixed reading order: `date` → `payee` → `amount-figures` → `amount-words` → `crossing` → `signature` → `cheque-number` → `micr-band`.
- Each button: margin numeral (01, 02… positional, `aria-hidden`), field name (EN drafts: Date; Payee (the "Pay" line); Amount in figures; Amount in words; Crossing (A/c Payee); Signature; Cheque number; MICR band), chevron/plus state icon (`aria-hidden`). Full-width, ≥48 px tall, ≥8 px gap, hairline rule between rows, radius 12 px when hovered/focused.
- Attributes: `aria-expanded="false|true"`, `aria-controls="tip-panel"`, `id="field-btn-{id}"`.
- Selected state: highlighter underline/fill on the row **plus** a visible text marker **"Selected"** (HI draft "चुना गया") plus the chevron rotated; never colour or outline alone.
- Hint line under the list heading when no tip is open (EN draft: "Tap a field on the cheque or choose one from the list."). Hidden while a tip is open? It may stay; it is not a placeholder for content.
- Fields that are unverified, missing audio/QA, or expired are **absent** from the list and from the hotspots (no disabled rows, no numbering gaps — numerals re-pack).

**Tip panel** (`<section id="tip-panel" aria-labelledby="tip-heading">`, `hidden` when nothing is open)

| Part | Rule |
|---|---|
| Position | In DOM immediately after the field list. Always in flow: never a modal, sheet, overlay or scrim; no focus trap. Mobile: below the list. Desktop ≥1024 px: right column directly below the list (§ layout below). |
| Heading | `<h2 id="tip-heading">` = field name (same string as the list button). Panel is one instance re-populated per opening; only one tip open at a time. |
| Body | Eyebrow "Tip"; full tip text in the current language — the visible transcript of the audio (what the field is, what to check before signing or handing over) — followed by a labelled **"Common mistake"** line (HI draft "आम ग़लती") set on a highlighter band. The tip body is verified content; never summarised, truncated or hidden behind a toggle. |
| Action row | ① **Listen** pill (only when audio is active for the build — see Audio below), ② **Next field** text button (linear path; O-1 approved at Gate 2), ③ **Close** outline button (fixed label "Close", HI draft "बंद करें"). All ≥48 px tall (Close ≥44 px), ≥8 px apart, wrapping to two rows at 320 px. |
| Open behaviour | Opening from a field button: the button stays focused (`aria-expanded="true"` on it, `false` on all others), the panel is unhidden with a 6 px rise + opacity 240 ms (instant under reduced motion), and a polite live region announces **only** "Tip opened: {field name}". Opening from a hotspot: same panel, no focus change, same announcement. |
| Reveal rule | If, after opening, **no part** of the tip panel is inside the viewport (common on phones when tapping field 1 at the top), reveal it with one **instant** scroll (no smooth scroll) so the panel heading and top of the tip are visible. If any part of the panel is already visible, do not scroll at all. Never move focus as part of the reveal (O-7 approved at Gate 2: single instant scroll only when the panel is fully off-screen). |
| Close | Close button or **Escape** (when focus is anywhere inside the walkthrough region: drawing, list or panel). Closes the panel, sets `aria-expanded="false"` on its button, removes "Selected", stops and resets any audio. Focus: if focus was inside the panel it returns to that field's list button; if focus was already on the field button it stays there. Never scrolls. Announcement: none needed (focus/expanded state carries it); the "Tip opened" live region is cleared. |
| Switching fields | Opening another field while one is open replaces the panel content, moves "Selected"/`aria-expanded`, stops and resets the previous clip, announces the new "Tip opened: {field name}". |
| Next field | Present only when a later verified field exists in the list. Visible label "Next field" + chevron (`aria-hidden`); accessible name "Next field: {next field name}". Press → current tip closes, next field's tip opens, "Selected"/`aria-expanded` move, any audio stops and resets to idle, and the same Next button persists with its label updated to the following field. The live region announces "Tip opened: {next field name}". On the **last** field there is no Next button; when Next on the second-to-last field opens the last field, the Next button is removed and focus moves to that panel's **Close** button. Next never auto-plays audio. |

**Audio — Listen control and states** (SPEC §4.4, DESIGN §4.10)

- One Listen pill per open tip. Appears **only** when the build's audio mode is active (audio manifest present with the required QA-signed clips). Under the Q2 default V1 launches with audio. If the owner signs the D5 text-only fallback in writing, every Listen control and all audio states are removed entirely (no disabled pill, no placeholder) and nothing else on the page changes.
- Language follows the UI toggle: English UI → English clip; Hindi UI → Hinglish clip. Accessible name: **"Listen to tip — English"** or **"Listen to tip — Hinglish"**; in Hindi UI the draft is "टिप सुनें — Hinglish" / "टिप सुनें — English" (pending reviewer). Duration text comes from the manifest (`m:ss`, tabular).
- Never autoplay. One clip at a time. Hidden native `<audio>` element (no `controls`, no autoplay, `preload="none"` until pressed); the visible pill is the only control. **No separate Stop button** (O-8 approved at Gate 2): the single Listen/Pause pill covers idle → playing → paused → finished, and playback stops and resets when the tip is closed, another field opens, Next is used, the language changes, or the page is left. No seek bar; the 2 px progress bar is a non-focusable visual with text `elapsed / total` exposed to assistive tech as part of the status flow, not a slider.

| State | Trigger | Pill shows | Polite audio status (`#audio-status`) | Tip text |
|---|---|---|---|---|
| Idle | Tip just opened | "Listen · 0:38" | (only "Tip opened: …") | Visible |
| Loading | Listen pressed, playback not started within 300 ms | Static "Loading audio…" (`aria-busy="true"`; no spinner animation) | "Loading audio" | Visible |
| Playing | Clip playing | "Pause · 0:12" (elapsed) + 2 px progress bar + "0:12 / 0:38" | "Playing tip — English" / "Playing tip — Hinglish" | Visible |
| Paused | Pause pressed | "Resume · 0:12" (progress kept) | "Paused" | Visible |
| Finished | Clip ends | "Listen again" | "Finished" | Visible |
| Not saved offline | Offline and this clip is not in the cache (checked on press) | Pill returns to "Listen"; inline notice under it: **"Audio isn't saved offline — reconnect and open this page"** | Same message | Visible |
| Failed | `play()` rejects / decode error | Pill returns to "Listen"; plain inline line: "Audio didn't play. Try again." (EN draft) | "Audio didn't play" | Visible |
| Unsupported | Browser reports no audio playback support | No Listen pill; plain static line: "Audio can't play on this browser. The tip is written above." (EN draft) — never a dead button | — | Visible |

- **Offline saved audio:** clips are precached in the background only after `/cheque` is opened online (Home never downloads audio). Text renders first; audio caching starts after. A clip that has not finished caching when the user goes offline shows the "Not saved offline" state; once cached it plays offline in both languages. If the browser evicts audio, the same state returns until the page is opened online again.
- No page-level "audio saved" chyron; no waveform animation; no audio progress transition.

**Layout**

| Width | Layout |
|---|---|
| 320–1023 px | Single column, max 640 px: head → SAMPLE label → drawing → disclaimer → field list → tip panel → sources footer. |
| ≥1024 px | Page container widens to **1040 px** (layout value defined here, not a palette token). Two columns: left (`minmax(0, 1.35fr)`) = SAMPLE label + drawing + disclaimer; right (`minmax(320px, 1fr)`, 360–400 px) = field list heading, hint, list, and the tip panel directly beneath the list. The tip panel scrolls with the page (not sticky in V1) and never covers the SAMPLE label. DOM order stays drawing → list → panel. |
| All widths | The SVG scales with its container; field-label text inside the SVG stays legible at 320 px (the list and tip carry the facts regardless). Field buttons stay full-width in the right column and on mobile. |

**States**

| State | Trigger | What shows | Must not |
|---|---|---|---|
| Loading | Page opened | Drawing, SAMPLE label, disclaimer and list are static HTML — visible immediately. No audio request until Listen is pressed / background precache after paint. Panel hidden. | No skeleton, no spinner, no layout shift as fonts swap |
| Empty (no tip open) | Initial | Drawing + list + hint (if audio active, no Listen control exists until a tip is open). | No empty panel box, no placeholder tip |
| Empty (no verified fields) | Can only happen below floor | Route is not generated; direct URL → re-check notice. Component-level: renders no list, no hotspots | No placeholder field |
| Error — audio failed | Playback rejects | Failed state; tip text remains | No dead pill, no silent failure |
| Error — content init fails | Script error | Static drawing, SAMPLE label, disclaimer, sources remain readable; list/panel absent rather than broken | No stack trace |
| Offline — audio cached | After one online `/cheque` visit + cache complete | Drawing, tips, Listen in both languages work | — |
| Offline — audio not cached | Offline before caching completes / cache evicted | Tips readable; Listen shows Not saved offline state per clip | No broken network request, no removed Listen for other cached clips? (state is per clip) |
| Runtime stale fields | Device date passes a field's `recheckBy` | Field removed from hotspots and list (numerals re-pack); if the open tip is that field, panel closes. If fields remaining <6 → route hidden → direct URL notice | No "expired" marker, no stale tip |
| Hidden feature | Fewer than 6 verified fields at build, or unverified-only fixture | No route, no Home card; direct URL → re-check notice; render guard draws nothing for unverified records | No count, no partial drawing with missing-field holes |
| Update waiting | New SW waiting | Update banner; open tip and playback continue until the user presses Refresh | Never auto-reload mid-listen |
| P1 invoked (6 fields) | `cheque-number` and `micr-band` moved to Later | Hotspots, list, Next chain and audio manifest simply contain the remaining fields. No copy, layout or SAMPLE-label change | No "6 fields", no gap where removed fields were, no empty rows |
| D5 text-only fallback | Written owner sign-off only | Listen pill and all audio states absent; Next + Close remain | No disabled Listen, no placeholder |

**Interaction summary (three ways to open a field):** tap hotspot (pointer/touch, no focus change) · tap/Enter the list button (focus stays) · press Next while reading tips (linear). All three produce the same selected state, panel and announcement.

---

### 2.4 Schemes (`/schemes`) — Lean Scheme Decoder

Static verified cards; on-device filter (age, gender, status only); answers, groups and open cards live in memory only; no audio; no per-scheme route.

**Page structure (top → bottom)**

1. **Head:** `<h1>` "Scheme decoder" (EN draft; HI pending reviewer) + one-line lead (EN draft: "What each scheme offers, who it helps, and the catch — with the official source."). No counts.
2. **Filter card:** `<h2>` "Filter" (EN draft: "Narrow by age, gender and status"). Fixed note, visible: **"All questions are optional."** Then three `<fieldset>` groups, then Reset:

| Group | Control | Details |
|---|---|---|
| **Age** (legend "Age") | Optional −/+ stepper: [−] readout [+] with a "Clear age" text button | Buttons 48×48 px, accessible names "Decrease age" / "Increase age" (EN drafts). Readout: "Any age" when unset, otherwise the number (tabular). Bounds **13–35**: at a bound, the button gets `aria-disabled="true"` (stays focusable, no-op) so focus is never dropped. From unset, the first press of **either** button sets **18** (then ±1; O-4). "Clear age" (≥44 px) appears only when an age is set and returns the readout to "Any age"; the Clear control then disappears, so focus moves to the Age `+` button. |
| **Gender** (legend "Gender") | Native radios styled as chips: **Female · Male · Other · Skip** | Single choice, none checked initially. Chips ≥44 px tall (48 px preferred), ≥8 px apart, wrapping; stacked below 480 px where they don't fit. Selected chip = filled radio + bolder label + highlighter fill or strong outline. Skip = the user chooses not to answer. |
| **Status** (legend "Status") | Native radios styled as chips: **Student · Looking for an internship or first job · Working (gig, daily wage, unorganised or self-employed) · Skip** | Same mechanics; long labels wrap inside the chip, never truncate. |
| Reset | **"Reset answers"** button (EN draft; neutral outline, ≥44 px) | Clears age, gender and status to unset, returns to the single ungrouped list, clears groups and the "Show all" state. `aria-disabled="true"` when nothing is set (stays focusable). Focus stays on the button. Polite status: "Answers cleared. Showing all schemes." (EN draft). |

- Changing any control re-computes groups **immediately** — there is no "Show results" button. Focus never leaves the control used.
- No typing anywhere; no slider; no income/category/course/state/date filter.
- Filter controls are never hidden, even when a second filter answer makes results empty.

3. **Fixed disclaimer** — always visible, directly **before** the results region, body size, non-dismissible, calm `--fp-info-soft` note with a `--fp-primary` 4 px left bar, never truncated, no "i" toggle:
   **"This only checks age, gender and status. It does not check income, category, course, institution, state or dates. It is not an eligibility decision — open the official link."** (HI draft in DESIGN §4.9).
4. **Results** (`<h2>` "Schemes" EN draft; `#results-status` polite live region; group headings `<h3>` with count):
   - **No answers:** one ungrouped list of all verified cards; no group headings; no "Show all schemes".
   - **Any answer given** (age set, or a gender/status radio chosen including Skip): three groups in fixed order, **only non-empty groups rendered**:
     1. **"May fit your answers"** — not contradicted, no verified condition outside the filter, no uncertain dimension.
     2. **"Check the rules"** — not contradicted, but the scheme has a verified condition outside age/gender/status (income, category, course, institution, bank account, window) or a dimension is uncertain (scheme rule `unspecified`, answer Skip, or Other where the rule doesn't address it). Styled as normal — this is the expected home for most cards.
     3. **"Doesn't look like it fits"** — a verified age, gender or status rule is contradicted. Heading shows the count; cards stay in the DOM but are `hidden` behind a real **"Show all schemes"** button (`aria-expanded`, `aria-controls`) placed in this group's header. Pressing toggles reveal; the label stays "Show all schemes" and the chevron rotates. The button is never removed or made unreachable while this group has cards.
   - **Empty-result state:** if "May fit your answers" and "Check the rules" are both empty (all remaining cards are contradicted), show a calm inline block where those groups would be: "None of the schemes here match the answers you gave. You can still see every scheme." (EN draft) with the **"Show all schemes"** button; the "Doesn't look like it fits (N)" heading sits above it as usual. Disclaimer stays in place.
   - **Live region text** (polite, on every change; counts dynamic from data, never hard-coded): e.g., "Results updated. May fit your answers: 1. Check the rules: 2. Doesn't look like it fits: 2." The three group names are used verbatim (EN or the signed Hindi labels); hidden groups are omitted from the sentence or noted as hidden; never reads card text; not repeated on initial load.
5. **No sources footer** on `/schemes` — each card carries its own official link and checked date.

**Grouping logic (single source of truth for the pure function and unit tests)**

State: `age: null | 13..35`, `gender: null | female | male | other | skip`, `status: null | student | job-seeking | working | skip`. "Answered" = at least one of the three is non-null (Skip counts as answered and starts grouping). For each verified card, evaluate each dimension against the card's verified `fit` rule:

| Dimension state | Card rule | Outcome |
|---|---|---|
| Unanswered (`null`) | any rule | No constraint |
| Answered, explicit (age number; gender female/male; status student/job-seeking/working) | Explicit rule that does not include the answer | **Contradicted** |
| Answered, explicit | Rule `any`, or explicit rule that includes the answer | Compatible |
| Answered, explicit | Rule `unspecified` / `null` (not stated in the official source) | **Uncertain** |
| Answered **Skip** | Any rule | **Uncertain** (user declined; never contradicted, never promised) |
| Answered **Other** (gender) | `female` or `male` | **Contradicted** |
| Answered **Other** (gender) | `other` or `any` | Compatible |
| Answered **Other** (gender) | `unspecified` | **Uncertain** |

Result: any Contradicted → **Doesn't look like it fits**. Else any Uncertain, or the card has a verified condition outside the filter → **Check the rules**. Else → **May fit your answers**. The "condition outside the filter" is derived from the card's verified content (its catch/extra conditions); if the content model needs an explicit verified flag to make this deterministic, the backend task adds it. Conservative reading of SPEC §4.3 is used (O-4).

**Scheme card (disclosure)** — native `<details>` (preferred) or button + region, flat `--fp-surface`, 16 px radius, 1 px border, hairline rules, no shadow, no logo:

| Summary — always visible | Expanded — revealed on open |
|---|---|
| Verified scheme name (full official name, wraps, no acronym logo; styled at the h3 scale as a **non-heading** `<span>` inside `<summary>` so heading order never skips between grouped and ungrouped modes); "Who it helps" + text; **"The catch"** label + catch text on a labelled `--fp-warning-bg` strip (verbatim label "The catch"; never hidden, in every group including revealed "Doesn't look like it fits" cards); chevron (`aria-hidden`, rotates 160 ms) | "Actual benefit" block; official source link (external-link icon + destination domain in the link text + "opens the official portal in a new tab" + leaving notice "You are leaving {appName} — an official portal opens in a new tab."); **"Checked [date]"** with calendar-check icon and `<time>`; link opens in a new tab with `rel="noopener noreferrer"` |

- `<summary>` target ≥56 px, full width; expanded content indented by a hairline rule; underline draw 160 ms (instant under reduced motion).
- Native details open/close is keyboard-operable (Enter/Space on summary). Expanded state is memory-only: reset on reload/leave.
- Offline link tap → §1.8 inline notice + selectable URL inside the expanded body, `role="status"`.
- Cards are never links themselves; no per-scheme URL, no per-scheme `<title>`, no share, no save, no alert.

**Card visibility rules**

| Situation | Behaviour |
|---|---|
| Card unverified at build | Stripped from the bundle and DOM; no badge, no greyed card, no "coming soon". |
| Card expires at runtime (device date > `recheckBy`) | Card disappears from whichever group it would be in; counts and live summary recompute. |
| Fewer than 3 verified cards remain (runtime) or below floor at build | `/schemes` and its Home card disappear; direct URL (already-loaded page refresh) → re-check notice + Home link. |
| 3–4 cards remain | Remaining verified cards render normally; copy never states a card count. |
| All cards contradicted | Empty-result state + "Show all schemes" (§ above). |

**States**

| State | Trigger | What shows | Must not |
|---|---|---|---|
| Loading | First visit | Head, filter, disclaimer and cards are static HTML and paint immediately; no skeleton, no disabled filter while "loading" | No spinner, no "calculating" |
| Empty — no answers | Initial / after Reset | Single ungrouped list of all verified cards; no group headings | No empty groups |
| Empty — result | All cards contradicted | Empty-result block + "Show all schemes"; disclaimer visible; filter still usable | No dead end, no removal of collapsed cards from DOM |
| Normal grouped | Any answer | Non-empty groups in fixed order. Every time an answer changes, "Doesn't look like it fits" starts collapsed again ("Show all schemes" at `aria-expanded="false"`); expanding is a per-grouping view state only | Cards are never deleted from the DOM by the disclosure toggle |
| Error — link offline | Tap official link offline | Inline notice + URL text | No navigation to a dead page |
| Error — content init fails | Script error | Static HTML cards remain readable; filter inert; no placeholder groups | No blank page |
| Offline | Banner visible | Filter, groups, cards, disclosure, language switch all work from cache | No network call from filter |
| Hidden feature | <3 verified cards | Route absent; direct URL → re-check notice | No count in notice |
| Update waiting | New SW waiting | Update banner; filter answers survive until refresh (then cleared, by design) | No auto-reload while the user is reading |

**Layout**

| Width | Layout |
|---|---|
| 320–479 px | Single column. Filter card full width; radio chips stack vertically (full-width rows, ≥48 px tall) when they don't fit side by side. Cards full width with 16 px padding; catch strip wraps beneath "Who it helps". |
| 480–767 px | Single column; chips sit inline and wrap; cards unchanged. |
| 768–1023 px | Single column, max 640 px; chips inline/wrapping. |
| ≥1024 px | Same 640 px reading column centred (no grid of cards): filter card on top, disclaimer, then the editorial card list; 32 px gutters. Desktop does not add filters, sidebars or a second column. |

---

### 2.5 About (`/about`)

A plain document page — no cards for their own sake, no forms, no inputs, no audio, no share.

**Layout (640 px column):**

1. **Brand block:** Cleared Tick mark + "Samjho" (Latin, Newsreader 600) + "समझो" (`lang="hi"`, Noto Serif Devanagari 600) + working tagline **"Samjho. Check. Then go."** — tagline line only in English UI (empty slot in Hindi UI; never translated here until the reviewer signs a Hindi tagline). All from the single brand config.
2. `<h1>` "About {appName}" (EN; Hindi draft pending reviewer).
3. Sections in this order (each `<section aria-labelledby>` with `<h2>` and a stable id for Home/footer anchors):

| id | Section | Content (EN drafts unless fixed) | Rules |
|---|---|---|---|
| `#what` | **What {appName} is — and what it isn't** | Is: an independent guide that explains a first bank account visit, a blank cheque and a few schemes in plain language, with the official source and the date checked. Is not: a government website; not affiliated with any government body, bank, scheme or portal; not legal, financial or tax advice; no accounts, no payments, no ads, no sponsors. Trust line exact as the closing sentence: **"Independent guide. Not a government website."** | No emblems, no "official" claims, no "best bank/scheme" |
| `#who` | **Who runs it** | Content owner and source verifier: **Dhairya Pratap Solanki**. Hindi reviewer: the named reviewer from verified content records (`hiReviewedBy`) with credit for Hindi text review and Hinglish audio QA. | Reviewer name comes from build config/data, never a literal; placeholder handling O-5 |
| `#verification` | **How we check what's here** | Plain language: every fact lists its official source and the date it was last checked; we check fees, links and scheme rules regularly; **if we can't check something — or a check is overdue — we hide it instead of showing it**; when a feature has too much being re-checked, the feature disappears until it passes again and a direct link shows a short "being re-checked" note; we never show a fact we could not verify. | Must never contain the word "UNVERIFIED", "TODO", "placeholder", "coming soon". No badge imagery |
| `#corrections` | **Report a correction** | One sentence inviting corrections, the monitored email as a `mailto:` link (mono, mail icon, link text = the email address), a caution: "Please don't send ID numbers, OTPs, PINs, passwords or account details." (EN draft), and "This inbox is monitored." (EN draft, only if true at launch). | Email comes from build config; `[your-real-email]` must be replaced before launch (validator fails otherwise). No form. In-page anchor target of the footer "Report a correction" link |
| `#licences` | **Licences and credits** | Display fonts Newsreader 600 and Noto Serif Devanagari 600 (SIL OFL 1.1, self-hosted subsets; credited with licence name). Icons, Cleared Tick mark and the original blank-cheque drawing: made for this project, project-owned/CC0, no tracing of a real cheque or ID. Audio: model/voice and licence as recorded in the audio manifest (e.g., Kokoro-82M, Apache-2.0, or self-recorded), Hinglish QA by the named reviewer, English QA by the owner. No third-party logos or emblems are used anywhere. | Values read from manifest/build metadata, not typed by hand; if D5 fallback removes audio, the audio credit line is omitted |
| `#privacy` | **Privacy, in plain words** | No account and no sign-up. {appName} never asks for your name, phone number, email, Aadhaar, PAN, account or cheque numbers. Two things are saved **on your device only**: your language (`samjho:lang`) and your checklist ticks (`samjho:checklist-ticks`, resettable with "Reset ticks"); scheme filter answers stay in the page's memory and vanish on reload. No app cookies. Cookieless aggregate page views only (Cloudflare Web Analytics) — no custom events, no tracking of ticks, filter answers, audio plays or link clicks; no ads, no third-party trackers. | Fixed `samjho:` key names may be shown; no legal boilerplate that contradicts SPEC §7 |
| `#under-18` | **Under 18?** | Verbatim SPEC §7.3: **"Under 18? A parent or guardian is usually needed for a bank account — ask the bank. Some schemes have different age rules."** | Verifier-checked before launch; do not reword |

4. **Closing line:** trust line is already in the global footer directly below.

- **Provisional-name note:** DESIGN §3.1 says the `provisional` brand flag surfaces in design docs and release notes, **never as a user-facing badge**. **O-3 approved at Gate 2:** About (and Home) show no user-facing "provisional/working name" chip, badge or sentence; this note stays as documentation only, the `#what` and `#verification` sections already state the independent-guide status, and name and tagline come from the one config so a rename is a one-line change. No About copy may use the word "UNVERIFIED" or imply the content is unverified.
- **No inputs:** the only interactive elements are links (header, `mailto:`, any verified official reference, footer). No form, no `<input>`, no `<textarea>`, no `<select>`.
- **Link handling:** `mailto:` opens the user's mail app (works offline to compose; sending needs network). Official reference links follow §1.8 (new tab; offline notice + URL).

**States**

| State | Trigger | What shows | Must not |
|---|---|---|---|
| Loading | First visit | Static text paints immediately; no skeleton | No collapsed sections waiting on JS |
| Empty | — | Not applicable: every section is required at launch | No section left blank |
| Error | Any script failure | All text still readable (static) | — |
| Offline | Banner visible | Full page from cache; `mailto:` works; official links → offline notice + URL | — |
| Token still present | `[Real Name]` or `[your-real-email]` not replaced | **Build fails** (validator + release gate G12); nothing ships | Never render the bracketed tokens to users |
| Hindi | Language toggle → हिंदी | All About copy swaps to reviewer-signed Hindi; brand name companion stays; tagline slot stays empty unless a Hindi tagline was signed | No unreviewed Hindi |

## 3. Key journeys (happy paths and failure paths)

Journeys are written for the 10-tester tasks (G11) and for Playwright/userbot scenarios (§9). "First value" = the user has understood what this is and can see their entry point; "core action" = the first useful thing done inside a feature.

### J1 — First visit → first value in ≤10 s → core action in ≤5 min

| Step | User | Samjho | Guardrail |
|---|---|---|---|
| 1 | Opens `/` on phone (mid-range Android, prepaid 4G, cold cache) | Static HTML/CSS paints with system fonts; Newsreader swaps in without blocking; no modal, no consent, no install prompt, no spinner | First contentful paint is text; LCP ≤2.5 s lab target; zero blocking fonts/scripts |
| 2 | Reads one-line what-this-is, tagline (EN UI only), trust line, and three notebook entries | Entries show name, one-line description and "what you get"; whole entry is one link | **First value ≤10 s** (S-01) |
| 3a | Taps **First bank account checklist** | `/checklist` opens at top; reality check (short) → sections | 1 tap from Home (S-02) |
| 4a | Scrolls to Bag Check, ticks first item | Tick saves to `samjho:checklist-ticks`, highlighter fill, no toast | Core action ≤5 min; no signup at any point (S-03) |
| 3b | Taps **Cheque walkthrough** | `/cheque` opens; SAMPLE label + drawing + list visible before audio loads | Audio never blocks text |
| 4b | Taps a hotspot or a list button (e.g., Crossing) | Tip panel opens with transcript + Common mistake + Listen + Close | Core action = first tip opened (S-04) |
| 3c | Taps **Scheme decoder** | `/schemes` opens; filter card, fixed disclaimer, cards | Disclaimer visible before results |
| 4c | Sets age/gender/status (or not) and expands a card | Groups appear; expanded card shows benefit, official link, checked date | Core action = first card expanded (S-05) |
| Failure | Feature hidden | Its entry is simply absent; no count or placeholder hints at it | J7 |

No step asks for a name, phone, email, ID, OTP or permission.

### J2 — Checklist at home (packing) and at the counter (offline)

| Step | Context | Expected |
|---|---|---|
| 1 | Home, online | Open `/checklist`, read reality check and the three phases in order (Before you go → At the bank → After you leave). |
| 2 | Bag Check | Tick 3 items (e.g., original ID, self-attested copy, photos); each row shows tick + highlighter; Reset ticks enabled. |
| 3 | Reload / close and reopen (online or offline) | Same items still ticked; nothing else stored; unknown ids in storage ignored. |
| 4 | At the bank counter, phone offline (page cached from visit 1) | Offline banner visible; steps, fee table, red flags and complaint block readable from cache; ticks still toggle offline. |
| 5 | Staff quotes a different fee | Fee table shows the official amount/rule with kind marker ("Official fee", "Free", "Not an official fee"), source domain and checked date; the note reminds that shop/photocopy charges are not official fees. |
| 6 | Taps a fee source or the cyber-fraud complaint link offline | No navigation; inline notice **"You're offline — this link needs internet"** + URL as selectable text. |
| 7 | Hands phone to someone else | Tap **Reset ticks** → all unchecked, key removed, polite "Ticks cleared", focus stays on Reset. |
| Failure A | Item past `recheckBy` on device date | Item hidden; if floors still met page renders without it; else page shows the re-check notice (J8). |
| Failure B | `localStorage` blocked | Ticks still toggle for this view only; Reset clears them; no error UI. |

### J3 — Cheque walkthrough: touch, keyboard, screen reader, audio

| Path | Steps | Expected |
|---|---|---|
| Touch | Home → Cheque → tap `crossing` on the drawing | Highlighter band on the field + 2 px outline, list row underlined + "Selected", panel opens below the list (instantly scrolled into view only if it was fully off-screen), polite "Tip opened: Crossing". SAMPLE label never covered. |
| Audio | In the open tip press **Listen** | Playing state: "Pause · 0:12" + progress; press Pause → "Resume · 0:12"; play to end → "Listen again". Never starts by itself. |
| Linear | Press **Next field** | Crossing closes, Signature opens, Selected moves, audio stops, Next label updates to the next field; on the last field Next is gone and focus is on Close. |
| Keyboard | Tab through header → skip link → … → field list → Enter on "Crossing" → focus stays on the button, panel opens → Tab reaches Listen → Next → Close → **Escape** | Focus always visible; Escape closes from anywhere inside the walkthrough region and returns focus to "Crossing"; no focus trap; collapsed panel controls are not in the tab order. |
| Screen reader | Swipe through the drawing as one image (name + description, no hotspot stops) → swipe to list buttons ("Date, button, collapsed" … "Crossing, button, expanded") → activate → live "Tip opened: Crossing" → swipe to heading "Crossing", tip text, "Common mistake", "Listen to tip — English, button", "Next field: Signature, button", "Close, button" | No hotspot in the accessibility tree; transcript readable without playing audio. |
| Language | Switch to हिंदी with a tip open and audio playing | Playback stops; tip, labels, disclaimer and SAMPLE label swap to Hindi (reviewer-signed); Listen now plays the Hinglish clip when pressed; field stays open; focus on the toggle. |
| Failure A | Offline, clip not cached | Press Listen → inline **"Audio isn't saved offline — reconnect and open this page"**; tip text stays. |
| Failure B | Playback fails | Inline "Audio didn't play. Try again." + pill back to Listen. |
| Failure C | Audio unsupported | No Listen pill; static line says audio can't play on this browser; text stays. |
| Failure D | D5 text-only fallback (written sign-off only) | No Listen pill and no audio states anywhere; Next and Close remain. |

### J4 — Scheme filter → open the official source

| Step | Expected |
|---|---|
| 1. Home → Scheme decoder | Disclaimer visible before results; all verified cards in one list, none expanded. |
| 2. Press Age `+` (from "Any age") | Age becomes 18; readout announces; results regroup immediately and `#results-status` announces counts by group name; focus stays on `+`. Press `+` again → 19. |
| 3. Choose Gender "Female", Status "Student" | Each press updates groups + live summary; focus stays on the chosen radio. |
| 4. Read groups | "May fit your answers", "Check the rules" and "Doesn't look like it fits (collapsed)" in that order; catch strip visible on every card in every group. |
| 5. Expand a card | `<details>` opens: Actual benefit, official source link with destination domain + "opens the official portal in a new tab", leaving notice, "Checked [date]". |
| 6. Press **Show all schemes** | Contradicted cards revealed (they were always in the DOM, `hidden`); `aria-expanded="true"`; catches still visible. |
| 7. Tap the official link (online) | Opens the official government page in a new tab (`rel="noopener noreferrer"`); Samjho stays open in the original tab. |
| 8. Reset answers | All three back to unset; single ungrouped list; live "Answers cleared. Showing all schemes."; focus stays on Reset. |
| Failure A | Link tapped offline → inline "You're offline — this link needs internet" + selectable URL inside the expanded card. |
| Failure B | Every remaining card contradicted → empty-result block + "Show all schemes"; disclaimer still above; filter still usable. |
| Failure C — reload / leave and return | Answers, groups, expanded and "Show all" state are gone (memory only) — the page is back to step 1. Nothing was written to URL, storage or network. |
| Guardrail — comprehension | No heading, badge or line says "you are eligible / qualify / guaranteed"; the disclaimer stays the last word before results. |

### J5 — Language switch EN ⇄ हिंदी mid-task

| Route | Trigger | Expected |
|---|---|---|
| Any | Tap हिंदी in the header | All strings swap in place (no reload); `<html lang="hi">`; wordmark becomes समझो (`lang="hi"`); focus stays on the toggle; status announces the language; `samjho:lang="hi-IN"`. |
| Home | — | Tagline line disappears (slot empty until a Hindi tagline is signed); cards keep numbering and routes. |
| `/checklist` | With 2 ticks set | Ticks unchanged; labels, steps, fees, red flags, sources in Hindi; data ids untouched. |
| `/cheque` | With Crossing open and audio playing | Audio stops; tip, field names, SAMPLE label ("नमूना — असली चेक नहीं"), disclaimer in Hindi; Listen now targets the Hinglish clip; field stays open. |
| `/schemes` | With answers set and a card expanded | Answers, groups and open state kept (memory); all text swaps; disclaimer in Hindi. |
| `/about` | — | All copy swaps; tagline line empty; "समझो" companion stays. |
| Back to English | Tap English | Same in reverse; `samjho:lang="en-IN"`. |
| Offline | Any of the above | Works from cache (both language bundles are precached). |
| Failure | Hindi bundle incomplete at build | Toggle is not shipped and the build fails (G3); never a half-Hindi page. |

### J6 — Offline: first open vs a saved copy

| Case | Precondition | Expected |
|---|---|---|
| First open ever, offline | No service worker installed yet | The browser shows its own offline page. Samjho cannot and does not promise anything here; no partial shell, no queued request, no analytics. |
| Saved copy, first online visit done | Page loaded once online | All five route shells, CSS/JS/icons, verified content and the cheque SVG are precached. Every route opens offline from cache; Home and About read; language switch works; checklist ticks/reset work; scheme filter works; cheque tips read. Audio plays only if `/cheque` was opened online and the clips finished caching. |
| Outbound links offline | Any | Inline notice + URL as selectable text; no navigation, no cached external pages. |
| Analytics offline | Any | Beacon skipped; nothing queued or sent later. |
| Cache evicted | Browser evicts content cache | App needs one online open to re-cache; audio needs one online `/cheque` open; a missing clip shows the not-saved-offline state. |
| Update while offline | — | No update can download; no banner is fabricated; the saved copy keeps working. |

### J7 — Unverified or hidden content (user-facing)

| Situation | What the user sees |
|---|---|
| A feature is below its floor at build (unverified/missing items) | No Home card, no link to it anywhere. No "coming soon". If all three are missing, Home shows the re-check notice instead of entries. |
| Direct URL to a hidden feature (always-reserved reserved path; app renders notice only) | Neutral block: **"Some details are being re-checked, so they are hidden until verified. Check the official source or come back later."** + Home link. No facts, no count, no badge. |
| Any other unknown path | Home (404 fallback). Unknown routes never expose content. |
| Unverified item inside an otherwise live feature (build) | Item stripped; the feature still renders only if its floors are met. Never a greyed row or placeholder. |
| Unverified fixture passed to a component (test only) | Component renders nothing (empty DOM). |

### J8 — Stale content at runtime (per SPEC §6.4)

| Route | On load / re-render Samjho compares device date with each item's `recheckBy` | Below floor |
|---|---|---|
| Checklist | Expired steps, bag items (ticks for them ignored), fee rows, red flags, complaint links and sources drop out; sections render with what remains | Steps <6 or bag <8 or fee rows <2 or red flags <3 or no complaint route → notice |
| Cheque | Expired fields removed from hotspots and list; if the open field expires the panel closes | Fields <6 → notice |
| Schemes | Expired card disappears from the bundle-backed list; groups/counts recompute | Cards <3 → notice |
| Home | Each entry exists only if its feature is available | — |

A wrong (too-early) device date can only show content that is still within its window; a too-late date hides more, never shows stale content. No "expired" warning is ever shown — staleness means hidden.

### J9 — Audio unavailable, errors and the D5 default

- **Q2 default is a content/launch gate, not a UI state:** if audio isn't ready, the walkthrough is held; the app never ships a "coming soon" audio placeholder and never presents a dead Listen control.
- Within a shipped build with audio active, only these audio states can occur: loading (>300 ms), playing, paused, finished, not-saved-offline, failed, unsupported (§2.3). Every one keeps the tip text on screen.
- If the owner explicitly signs the D5 text-only fallback: Listen pill, audio states and audio credits are removed everywhere; Home's cheque copy uses the approved no-audio variant (O-6); nothing else changes.
- `preload="none"` and no autoplay mean Home never fetches audio; a Playwright test can assert no audio request on any route except `/cheque` (and no audio request at all on `/cheque` until Listen is pressed, apart from the background precache started after paint).

### J10 — Update prompt, error states, 404

| Case | Expected |
|---|---|
| New version while user is mid-task | Update banner appears below the header (below offline banner if both). Nothing reloads, no focus moves, audio keeps playing, filter answers stay. Pressing **Refresh** activates the new worker, clears old caches and reloads once (filter answers are cleared because they were memory-only — expected). Ignoring the banner is fine. |
| Unknown route `/schemes/pm-internship` or `/anything` | Home content. |
| Source link offline | Inline notice + URL. |
| Audio failed / unsupported | §2.3 states. |
| Content init fails | Static content still readable; interactive region that needs JS renders nothing rather than broken; header/footer/Home link remain. |

---

## 4. Accessibility specification (WCAG 2.2 AA, mobile first)

Target: **WCAG 2.2 AA** on all five routes in English and Hindi. Gate G8 applies: axe-core zero critical/serious on 5 routes × 2 languages × 320 px + desktop; manual keyboard pass; TalkBack + VoiceOver smoke; 200% zoom, 320 px reflow, contrast, reduced motion. Any blocker stops launch.

### 4.1 Semantics, landmarks, heading outline

| Route | `<h1>` | Heading outline below h1 | Landmarks / notes |
|---|---|---|---|
| `/` | One-line what-this-is | `h2` per feature entry (name); `h2` "How we check what's here" | Entries are an `<ol>`; each entry is one link; numerals/pictograms `aria-hidden` |
| `/checklist` | "First bank account checklist" | `h2` Before you start → `h2` Steps → `h3` Before you go / At the bank / After you leave → `h4` per step → `h2` Bag Check (KYC) → `h2` Official fees → `h2` Scam and OTP red flags → `h3` If it goes wrong → `h2` Sources | Bag Check groups are `<fieldset><legend>` (not headings); fee table has `<caption>` + `<th scope="col">`; red flags are `<ul>`/`<ol>`; complaint block links |
| `/cheque` | "Cheque walkthrough" | `h2` Fields on a cheque → (`h2` field name inside the open tip panel) → `h2` Sources | Drawing is `<figure>`/`<svg role="img">` with name + description; SAMPLE label is a real paragraph/strong text; hotspots are not in the a11y tree; tip panel is a `<section aria-labelledby="tip-heading">` |
| `/schemes` | "Scheme decoder" | `h2` Filter → `h2` Schemes (results) → `h3` group names (grouped mode only) | Group fieldsets have `<legend>`; scheme names in `<summary>` are styled non-heading spans (so heading order never skips between grouped and ungrouped modes); card body labels ("Actual benefit", "Checked") are not headings; each card is a `<details>` |
| `/about` | "About {appName}" | `h2` per section (What, Who, How we check, Report a correction, Licences and credits, Privacy, Under 18) | `<section aria-labelledby>` per `h2` with stable ids (§2.5) |
| Hidden notice | Notice heading (not h1-dependent) | none | `<main>` contains the notice + Home link; page title "Being re-checked — {appName}" |

- Landmarks on every route: `header`, `nav[aria-label="Primary"]`, `main#main`, `footer`; no duplicate landmarks without labels; no heading level skipped; one `h1`.
- `<html lang="en">` or `lang="hi"`; English form terms inside Hindi copy wrapped in `lang="en"`.
- Page `<title>` unique per route (§1.5).

### 4.2 Focus order, visibility and management

- **DOM order = visual order = focus order** on every route at every breakpoint (no CSS `order` that reorders focusable items; the cheque tip panel always follows the field list in the DOM).
- Skip link is focusable first; on focus it appears, un-covered, ≥44 px, z 60.
- Focus ring: 3 px `--fp-focus` with 2 px offset; two-tone on filled buttons; never `outline: none` without a replacement; visible on light surfaces and inside highlighter fills.
- Focus is never moved without a user action, except: after Next on the second-to-last field (→ Close, §2.3); when a focused control disappears (e.g., "Clear age" removed → focus to Age `+`); when "Show all schemes" reveals nothing focusable (stays on the button).
- Mobile reveal scroll (§2.3) never moves focus; `prefers-reduced-motion` and even default both use instant scroll for the reveal.
- No keyboard traps; no focusable content inside the collapsed "Doesn't look like it fits" region (it is `hidden`); no focusable hotspots.

| Where | Action | Focus result |
|---|---|---|
| Header | Switch language | Stays on the pressed toggle button |
| `/checklist` | Toggle a checkbox | Stays on the checkbox |
| `/checklist` | Press Reset ticks | Stays on Reset (now `aria-disabled="true"`) |
| `/cheque` | Open a field from its list button | Stays on the field button; panel announced via live region |
| `/cheque` | Next field | Stays on Next (label updates); on moving to the last field → Close |
| `/cheque` | Close or Escape | Field button that owns the tip |
| `/schemes` | Age ±, radio select, Reset answers | Stays on the control used |
| `/schemes` | Show all schemes / expand a card | Stays on the button/summary |
| Offline link tap | Any | Focus stays on the link; notice announced via `role="status"` |

### 4.3 Keyboard map

| Context | Keys | Result |
|---|---|---|
| Global | `Tab` / `Shift+Tab` | Move through skip link → header (brand, Home, About, language toggle) → main controls → footer |
| Skip link | `Enter` | Focus to `<main id="main">` |
| Links / buttons / summary | `Enter` (and `Space` on buttons/summary) | Activate |
| Language toggle | `Tab`, `Enter` / `Space` | Switch language; focus stays |
| Checklist checkbox | `Space` | Toggle tick immediately saved |
| Checklist Reset ticks | `Enter` / `Space` | Clear ticks; no-op with `aria-disabled` when none |
| Cheque field button | `Enter` / `Space` | Open that tip (focus stays). Activating the already-open field again keeps it open — only Close or Escape closes a tip |
| Cheque walkthrough region (drawing, list or panel has focus) | `Escape` | Close the open tip; focus → owning field button |
| Cheque panel | `Tab` | Listen → Next field → Close (order in §2.3) |
| Cheque Listen | `Enter` / `Space` | Play → Pause → Resume → Listen again |
| Schemes age | `Enter` / `Space` on `−` / `+` | Change age by 1; no-op at bound (`aria-disabled`); first press from unset sets 18 |
| Schemes gender/status | `Tab` into group (lands on checked radio, or first radio if none), `←/→/↑/↓` | Move and select (native radio behaviour); `Space` selects the focused radio |
| Schemes card | `Enter` / `Space` on `<summary>` | Expand / collapse |
| Schemes official link | `Enter` | Open in new tab (online) / offline notice (offline) |
| Schemes Show all | `Enter` / `Space` | Expand / collapse the contradicted group |

No functionality requires hover, drag, pinch, multi-touch, timing or a specific pointer.

### 4.4 ARIA roles, states, live regions

| Widget | Markup contract | Live region / announcement |
|---|---|---|
| Skip link | `<a href="#main">` | — |
| Header brand link | Accessible name = app name + "Home" (EN draft "{appName} — Home"; HI draft "समझो — होम") | — |
| Primary nav | `<nav aria-label="Primary">`, `aria-current="page"` on active link | — |
| Language toggle | `<div role="group" aria-label="Language">` + two `<button aria-pressed>`; labels `lang="en"` / `lang="hi"` | Global polite status: "Language: English" / Hindi draft (pending reviewer) |
| Offline banner | In-flow container; cloud-off icon `aria-hidden`; text node | `role="status"` on the text container — announced once when status changes to offline |
| Update banner | Text + real `<button>` Refresh | `role="status"` on the text span only (button stays reachable); not a toast |
| Offline link notice | Inline element inserted after the link | `role="status"`; exact copy + URL text; one per link tap |
| Checklist ticks | Native `<input type="checkbox">` inside a full-row `<label>`; `.checked` exposed natively; no ARIA checkbox | — |
| Reset ticks | `<button>` with `aria-disabled="true"` when no ticks | `role="status"` region: "Ticks cleared" (HI draft) |
| Fee table | `<table>` + `<caption>` + `<th scope="col">` (stacks into labelled rows <480 px with the same reading order) | — |
| Cheque drawing | `<svg role="img" aria-labelledby="…">`; hotspots `aria-hidden="true"` and not focusable | — |
| Cheque field buttons | `<button type="button" aria-expanded aria-controls="tip-panel" id="field-btn-{id}">`; selected marker text "Selected" is inside the button | `#tip-status` polite: only "Tip opened: {field name}" |
| Tip panel | `<section id="tip-panel" aria-labelledby="tip-heading" hidden>`; heading `<h2 id="tip-heading">` | Panel content is not a live region; opening is announced once by `#tip-status` |
| Listen | `<button>` toggle with accessible name including action + language ("Listen to tip — English/Hinglish"; current state in label: Pause / Resume / Listen again) | `#audio-status` polite: Loading / Playing tip — English or Hinglish / Paused / Finished / not-saved-offline message / Audio didn't play; progress bar not a live region; never the same message in two regions |
| Next field | `<button aria-label="Next field: {name}">` | Opening announced via `#tip-status` |
| Scheme filter groups | `<fieldset><legend>`; native radios; no ARIA radio roles | — |
| Age stepper | `−`/`+` `<button>` with `aria-label` "Decrease age" / "Increase age" and `aria-disabled` at bounds; readout text "Any age" or number | Readout is a polite `role="status"` so the new value is announced; buttons keep focus |
| Reset answers | `<button aria-disabled>` when nothing set | `#results-status`: "Answers cleared. Showing all schemes." |
| Results | `h2` + `#results-status` (`role="status"`, polite, `aria-atomic="true"`) | One sentence with dynamic counts and verbatim group names; never card text; not fired on initial load |
| Scheme card | `<details><summary>` (native disclosure). Scheme name styled non-heading; catch always in the summary | No extra announcement: native expanded/collapsed state is read |
| Show all schemes | `<button aria-expanded aria-controls="…">`; controlled list uses `hidden` | Group heading (with count) stays visible and is not re-announced |
| Official links | `<a target="_blank" rel="noopener noreferrer">` with destination in name + new-tab note | Offline check adds the status notice |
| Audio progress bar | Decorative 2 px bar is `aria-hidden="true"`; the textual "0:12 / 0:38" beside it is readable but not a live region; no slider/progressbar role; state changes are announced only in `#audio-status` | — |

- Never put `aria-live` on whole sections, cards or the page body.
- No `aria-label` that overrides meaningful visible text on buttons except to prepend context (Next field, Listen language); visible label text is contained in the accessible name (WCAG 2.5.3).
- Decorative icons (chevrons, pictograms, tick glyphs, external-link, calendar-check when followed by date text, cloud-off when followed by banner text) are `aria-hidden="true"`; meaningful icons never carry meaning alone.

### 4.5 Screen-reader flows (TalkBack Android Chrome, VoiceOver iOS Safari)

| Flow | Expected sequence (each step is an acceptance point) |
|---|---|
| **Home → checklist tick** | Rotor/landmarks: "Header", brand link "{appName} — Home", "Home, link, current page", "About, link", language buttons → "Main" → h1 → feature list → "First bank account checklist, link" + description (one-liner + what you get) → activate → new page title → h1 → swipe by heading (Before you start, Steps, Bag Check (KYC), …) → in Bag Check: legend "Must carry", checkbox "Aadhaar card (original + self-attested copy), Original, checkbox, not checked" → double-tap → "checked" → one swipe shows the same row still present (no strikethrough removal) → Reset ticks "button" → double-tap → live "Ticks cleared" and "not checked" on re-read |
| **Home → cheque → Listen** | h1 → figure "Blank sample cheque diagram — not a real cheque" + description (single image stop, no hotspots) → "Sample — not a real cheque" text → disclaimer → list button "Crossing (A/c Payee), button, collapsed" → double-tap → "expanded" + polite "Tip opened: Crossing" → swipe → heading "Crossing" → tip text → "Common mistake" + text → "Listen to tip — English, button" → double-tap → "Loading audio" → "Playing tip — English, button, Pause" → state label as it changes → after end "Listen again, button" |
| **Cheque language change** | With tip open, navigate to header, toggle हिंदी → focus stays on toggle, status "भाषा: हिंदी" (draft) → back in main: heading/field name in Hindi, Listen now "टिप सुनें — Hinglish" (draft) |
| **Schemes filter** | h2 "Filter" → note "All questions are optional." → group "Age": "Decrease age, button, dimmed", "Any age", "Increase age, button" → double-tap `+` → readout "18" → group "Gender": "Female, radio button, not checked" … arrow to select → group "Status" → results status: "Results updated. …" → heading "Schemes" → group headings with counts → "Show all schemes, button, collapsed" → scheme summary reads name, who it helps, "The catch" text, "collapsed" → activate → "expanded", benefit, official link with destination and new-tab note, "Checked 3 January 2027" |
| **Reset ticks on shared phone** | Covered in the first flow; after reset, leave the page and return: checkboxes remain unchecked. |
| **About** | h1 → h2 sections in order; email link announced with the address as its name. |

Pass condition: every listed element is reachable by swipe and by heading/control navigation; no unlabelled button; no announcement of hidden/unverified content; no live region repeats a message that focus already conveys.

### 4.6 Reduced motion

- `prefers-reduced-motion: reduce`: all transitions/animations collapse to 0.01 ms / one iteration; no transform motion (highlighter swipes, underline draws, chevron rotation, panel rise, tick fill, press translate all become instant); an opacity swap ≤100 ms is allowed; audio progress has no transition.
- Content is never dependent on motion: selected/expanded/ticked states are readable at rest.
- The mobile panel reveal scroll is instant for everyone (no smooth scrolling).
- No autoplaying, looping, pulsing or bouncing element exists in V1.

### 4.7 Colour and contrast

Use tokens only (no raw hex). Measured pairs from DESIGN §2.2 (light, V1):

| Pair | Ratio | Verdict |
|---|---|---|
| text on bg / text on surface | 14.40 / — | AA/AAA |
| text-muted on bg / on surface | 6.40 / 6.98 | AA for metadata only |
| on-primary on primary / primary on bg | 8.30 / 7.61 | AA |
| on-accent on accent / on-highlight on highlight | 6.41 / 12.04 | AA |
| danger on bg / on-danger-soft on danger-soft | 6.03 / 6.65 | AA |
| success on bg / on-success-soft on success-soft | 5.88 / 6.90 | AA |
| on-warning-bg on warning-bg | 6.63 | AA (catch strip, offline banner) |
| border-strong on bg / on surface | 3.66 / 3.99 | ≥3:1 for control boundaries, checkbox outlines, steppers, chips, field buttons |
| focus on bg | 5.22 | ≥3:1 |
| border (subtle) | 1.31 | Decorative dividers only — never a control boundary |

- `text-muted` never carries fees, field tips, scheme catches, disclaimers, dates or warnings.
- Highlighter is a background, never a text colour; highlighter and outlines always pair with a text marker ("Selected") or a native control state.
- Red flags are ink-first text with a danger left rule; no red panels, no icon tiles.
- Status is never colour-only: ticks = native checked + fill; selected field = outline + highlighter + "Selected"; groups = headings + counts; catches = "The catch" label; offline/update = icon + text; errors = text.
- Verify all foreground/background combinations actually used (including hover, `:focus-visible`, visited links, inline code/URL text, `aria-disabled` controls ≥3:1 or clearly disabled styling with text label).

### 4.8 Text scaling, zoom, reflow

- Base text 17 px Latin / 18 px Devanagari; absolute minimum 14 px for chips/metadata only; nothing below 14 px; body text never in `text-muted` for critical content.
- 200% text-only zoom (browser font scaling) and 200%/400% page zoom: no clipped text, no overlapping controls, no horizontal scroll at 320 px; controls grow with text (min-height not fixed height); chips wrap long labels (status labels wrap inside the chip).
- WCAG 1.4.12 text spacing overrides (line-height 1.5×, paragraph spacing 2×, letter-spacing 0.12em, word-spacing 0.16em) must not clip anything. Devanagari is never letter-spaced by the app; `letter-spacing: 0`; never italic; test matras/conjuncts at 200%.
- The cheque SVG scales to container width; its internal labels may get small at 320 px — the field list and tip text carry all facts, and the SVG has a text alternative.
- Tables: fee table stacks below 480 px; no horizontal scrolling table at 320 px.
- All layouts single-column below 1024 px; `/cheque` two-column only ≥1024 px.
- Safe areas respected in standalone mode; nothing hidden behind notches or home indicators.

### 4.9 Touch targets, audio accessibility, no time limits

- Minimum 44×44 px everywhere; 48 px for primary buttons, Listen, steppers, filter chips, field buttons (≥48 px tall); checkbox rows ≥56 px; hotspot hit areas ≥44×44 px; ≥8 px gaps; `touch-action: manipulation`.
- Audio: never autoplay; visible transcript is the tip text (always on screen); the pill shows action + language in its accessible name; visible Pause/Resume and progress text; works with screen readers; no audio-only information anywhere; audio is not required for any task (tester tasks can use text).
- No time limits, no auto-advance, no session timeout, no countdown; the only timers are the 300 ms loading threshold and transient status text, neither of which gates a task.

### 4.10 Per-screen checkable acceptance list

**Global shell (applies to all 5 routes + notice)**
- [ ] Skip link is first focusable, visible on focus, moves focus to `<main>`.
- [ ] Exactly one `header`, `nav[aria-label="Primary"]`, `main`, `footer`; one `h1`; no skipped heading level.
- [ ] Header: brand link accessible name = app name + Home; Home/About with `aria-current`; language toggle group with `aria-pressed`; no search/account/share/install/menu.
- [ ] Touch targets ≥44 px (48 px primary/Listen/steppers/chips); ≥8 px gaps; verified at 320, 360, 768, 1024+.
- [ ] 320 px reflow: no horizontal scroll on any route in EN or HI; header wraps to two rows without shrinking the wordmark below minimum.
- [ ] Focus ring visible on every focusable element, on all surfaces (incl. highlighter fills and primary fills).
- [ ] `prefers-reduced-motion` removes all transform motion; states still readable.
- [ ] Light only; `color-scheme: light`; no theme toggle.
- [ ] Trust line exact in footer; no emblems/logos/"official Samjho".
- [ ] Footer: trust line + About link + "Report a correction" link to `/about#corrections` (no email address in the footer).
- [ ] No text/ID/search inputs on any route (`input` elements exist only as checkbox/radio).

**Home**
- [ ] Available features only; numerals 01… sequential with no gaps; whole entry is one link; no nested interactive elements.
- [ ] Tagline line present in EN UI and absent in HI UI.
- [ ] Trust line visible; "How we check what's here" links to `/about#verification`.
- [ ] Zero features → re-check notice, no entries; 1–2 features → partial list, no placeholder.
- [ ] Keyboard: entries reachable in order; Enter opens route.

**`/checklist`**
- [ ] Section order fixed: Reality check → Steps (three phases) → Bag Check → Official fees → Scam/OTP red flags + If it goes wrong → Sources.
- [ ] Each phase is a labelled group; each step title is a heading at the next level; step body ≤60 words (content gate).
- [ ] Bag Check: three fieldsets with legends; each row is a full-label hit area ≥56 px; native checkbox; type tag has icon + word; checked state exposes `checked`.
- [ ] Tick persists reload via `samjho:checklist-ticks`; unknown ids ignored; storage failure degrades to in-memory without error UI.
- [ ] Reset ticks: neutral style, focusable, `aria-disabled` when none, clears key, keeps focus, live "Ticks cleared".
- [ ] Fee table: `<caption>`, header cells, kind marker as text, source link with domain + new-tab note, checked date per row; stacks <480 px without losing reading order.
- [ ] Red flags: plain list, no icons/red cards, "If anyone asks you to…" lead-in; complaint block links have domain + new-tab note + leaving notice.
- [ ] Sources footer renders from data; count/date dynamic; never "8 items"/"6 steps" in copy.
- [ ] No Listen/audio control anywhere; no share.
- [ ] 320 px + 200% zoom: no clipping; long document names wrap.

**`/cheque`**
- [ ] Real-text label "Sample — not a real cheque" visible at all widths, never covered by the tip panel; drawing shows SAMPLE mark.
- [ ] Drawing is one image with name + description; hotspots `aria-hidden`, not focusable, not in tab order, ≥44×44 px, no ambiguous overlap.
- [ ] Field buttons: real buttons, reading order, ≥48 px tall, `aria-expanded`, `aria-controls="tip-panel"`, visible "Selected" text on the open field.
- [ ] Tip panel follows the list in DOM; `hidden` when closed; heading = field name; transcript always visible; "Common mistake" labelled and highlighted.
- [ ] Open from list → focus stays, polite "Tip opened: {field}" only; open from hotspot → same panel, no focus move.
- [ ] Close and Escape return focus to the owning field button; no focus trap; collapsed panel controls not tabbable.
- [ ] Next field works, updates label, stops audio, and on the last field removes itself with focus on Close.
- [ ] Listen exists only when audio is active; accessible name includes action + language; never autoplays; one clip at a time; playback stops on close/switch/language change.
- [ ] Single Listen/Pause pill only — no separate Stop button; closing the tip, switching field or switching language stops and resets playback.
- [ ] All audio states implemented: loading (>300 ms), playing (Pause + progress elapsed/total), paused (Resume), finished (Listen again), not-saved-offline (exact copy), failed (retry line), unsupported (static line, no button).
- [ ] Expanding/collapsing with P1 (6 fields): no copy change, no gap, no count.
- [ ] D5 build: zero Listen controls, zero audio icons, zero placeholders.
- [ ] 320 px: SVG scales, list full-width, action row wraps; ≥1024 px: two columns, DOM unchanged.

**`/schemes`**
- [ ] Fixed disclaimer exact, body size, always visible, before results, not dismissible, not shortened.
- [ ] Filter: three fieldsets with legends; note "All questions are optional."; age stepper 48 px buttons, `aria-disabled` at 13/35, unset reads "Any age", Clear age; gender/status native radios as chips, none checked initially, each has Skip; Reset answers.
- [ ] First press of age from unset sets 18 and announces; readout changes announced; focus never moves on change.
- [ ] No answers → one ungrouped list, no group headings, no Show all.
- [ ] Any answer → non-empty groups only, fixed order; "Check the rules" styled normal; verbs of headings fixed.
- [ ] "Doesn't look like it fits" collapsed via "Show all schemes" (`aria-expanded`, `aria-controls`), cards remain in DOM (`hidden`), toggle never removed; group recollapses on answer change.
- [ ] Empty visible result → empty-result block + Show all; no dead end.
- [ ] Live region announces counts + group names only; not fired on load; no double announcement.
- [ ] Cards: `<details>/<summary>`; name, Who it helps and "The catch" always visible in every group; expanded shows Actual benefit, official link (domain + new-tab note + leaving notice, `target="_blank" rel="noopener noreferrer"`), Checked date; ≥56 px summary.
- [ ] Offline link tap → inline notice + URL text inside the expanded card, `role="status"`.
- [ ] No "eligible / ineligible / qualifies / guaranteed" verdict wording in filter UI or headings (EN and HI).
- [ ] Filter writes nothing: URL, storage, cookies, network all unchanged; expanded/"Show all" state also memory-only.
- [ ] Reload clears answers, groups, expanded state.

**`/about`**
- [ ] Order and ids: `#what`, `#who`, `#verification`, `#corrections`, `#licences`, `#privacy`, `#under-18`.
- [ ] Trust line present; "not a government website / not affiliated" wording; no "official" claim about Samjho.
- [ ] Verification rule explained in plain language; the word "UNVERIFIED" does not appear anywhere.
- [ ] Corrections email is a `mailto:` link showing the real address; caution against sending IDs/OTPs; token `[your-real-email]` fails the build.
- [ ] Reviewer credited from real data; token `[Real Name]` fails the build.
- [ ] Under-18 line verbatim.
- [ ] Licences/credits present (fonts OFL, original SVG/icons, audio model/voice/licence from manifest).
- [ ] Privacy summary matches §5.1 exactly (two local keys, memory-only filter, cookieless page views, no accounts).
- [ ] No forms or inputs; only links.
- [ ] Tagline line in EN only; Hindi slot empty.

## 5. Local state and offline

### 5.1 The only two stored keys

| Key | Values | Written when | Read / validated | Cleared |
|---|---|---|---|---|
| `samjho:lang` | `"en-IN"` (default when absent or invalid) or `"hi-IN"` | Only on a language-toggle press | On every route boot, **before first paint**, so the page renders in the stored language without a flash of the other language | Never auto-cleared; Reset ticks does not touch it |
| `samjho:checklist-ticks` | JSON array of verified Bag Check item ids (strings, unique, item order) | On every checkbox change in Bag Check; if the array becomes empty the key is **removed** | On `/checklist` boot: parse; invalid JSON / non-array → ignore and remove; filter to ids present in the verified bag list; unknown or expired ids are dropped (ignored); apply without animation | "Reset ticks" button; malformed value on read |

- Every storage access is wrapped; if `localStorage` throws (private mode, blocked storage, quota) the app keeps working: ticks live in memory for the page view, language switching still re-renders and updates `<html lang>`. No error banner is shown.
- The stored array is bounded by the bag-item count (≤12 short ids). No timestamps, no counts, no derived flags.
- **Never written anywhere:** scheme filter answers, groups, "Show all" state, expanded cards, open cheque field, audio state/progress, last route, visit count, install state, any identifier, any document number, any free text.
- **Never used:** `sessionStorage`, `IndexedDB`, cookies (the app sets none), `window.name`, URL query or hash for state. The only URL fragments in the app are static About anchors (`#verification`, `#corrections`, …).
- **Audit expectation:** after exercising every control on every route, `localStorage` contains nothing beyond `samjho:lang` and `samjho:checklist-ticks`; `sessionStorage` is empty; no app cookie exists; Cache Storage holds only static assets, the content bundle and audio clips.

### 5.2 Network call allowlist (the only requests the app may make)

| Request | When | Notes |
|---|---|---|
| Static assets: HTML shells, CSS, JS, fonts, icons, cheque SVG, verified content bundle | First online load; service-worker update | Same-origin only; no third-party fonts/scripts/embeds |
| Cheque audio clips (≤3 MB total) | Background after `/cheque` has painted online; or when Listen is pressed for an uncached clip while online | Never on Home, About, `/checklist`, `/schemes` |
| Cloudflare Web Analytics beacon | Page load while online | Cookieless, aggregate page view only; skipped offline, nothing queued; no custom events |
| User-initiated outbound link | The user activates a verified official link | New tab; never prefetched or cached |
| Service-worker update check | Browser-initiated on navigation / registration | Same-origin |

**Zero network on:** scheme filter changes, Reset answers, Show all, expanding/collapsing a card, ticking/unticking, Reset ticks, switching language (both language bundles are precached), opening/closing a cheque tip without pressing Listen. Tests assert this directly (S-23, S-10).

### 5.3 Service worker, caches and updates

| Phase | Rule |
|---|---|
| Install (first online load) | Precache the app shell for all five routes (so offline navigation to any route works), CSS/JS/icons, self-hosted fonts, the verified content bundle and the cheque SVG. **No audio.** Versioned cache names per build; initial cache ≤4 MB; first-load payload ≤500 KB gz (excluding audio). |
| Activate | Delete caches from older versions; take control; a navigation for an unknown path falls back to the `/` shell (Home). |
| Fetch strategies | Cache-first for versioned/static assets and precached audio; navigation requests answered from cached route shells, fallback `/`; HTML and the content bundle are versioned **atomically** so old HTML is never paired with new JSON. Outbound official links are never cached or intercepted except for the offline-tap notice (§1.8). |
| Audio precache | Starts only when `/cheque` is opened online, **after** text paints and the main-thread work is done; limited concurrency; never blocks tips or interaction; clips become playable offline as they land. Home never starts it. |
| Update | A new worker installs and **waits** while a page is open. The page shows the update banner ("A new version is available — Refresh"). Pressing Refresh tells the waiting worker to activate, old caches are cleared, and the page reloads **once**. If the banner is ignored, the current version keeps working; the new one takes over on a later visit. Never auto-reload; never reload mid-task; no `skipWaiting` on install. |
| No service worker (unsupported browser / blocked) | The app works online; ticks and language still save locally; offline is simply not promised — no error UI. |
| Eviction | If the content cache is evicted, the app needs one online open. If audio is evicted, only the affected clips show the "not saved offline" state until `/cheque` is opened online again. |
| Forbidden | Background sync, periodic sync, push notifications, offline analytics queue, runtime caching of third-party resources, caching outbound links, any cache containing unverified content. |

### 5.4 Offline behaviour by route

| Route | Offline (saved copy present) | Offline (never loaded online / no SW) |
|---|---|---|
| `/` Home | Loads from cache; entries navigate offline; banner visible | Browser's own offline page (first ever visit) |
| `/checklist` | All sections, ticks (read/write), Reset, language switch; outbound source/complaint links → inline notice + URL | Browser offline page |
| `/cheque` | Drawing, SAMPLE label, disclaimer, tips, list, Next/Close, language switch; Listen plays if the clip is cached, otherwise "Audio isn't saved offline — reconnect and open this page" | Browser offline page |
| `/schemes` | Cards, filter, groups, disclosures, language switch; official links → inline notice + URL inside the expanded card | Browser offline page |
| `/about` | Full page; `mailto:` opens the mail app to compose; official links → inline notice + URL | Browser offline page |
| Hidden notice / unknown path | Notice/Home available from cache | Browser offline page |
| Analytics | Beacon skipped, nothing queued | — |

- **Offline detection:** the banner and link interception use `navigator.onLine` plus `online`/`offline` events and a `data-online` attribute on `<html>` for styling/tests. If the browser wrongly reports online on a captive portal, a tapped link simply fails to load in a new tab — the Samjho page stays intact and the link remains available; no extra UI is invented for this case.
- **Saved vs unsaved states:** all text content is saved on the first online visit; audio is saved per clip only after an online `/cheque` visit; the only "unsaved" message in the app is the fixed cheque audio line.

### 5.5 Device date and staleness offline

- On boot and on each route render the app compares the device date with every loaded item's `recheckBy` and drops expired items before rendering (§3 J8). This needs no network and works offline.
- A wrong device date can only **hide more** (never reveal stale or unverified content). Cached bundles contain only verified, in-date-at-build items; runtime hiding is applied on top.
- Hidden items/features leave no placeholder. The re-check notice is the only user-facing trace.

---

## 6. Copy and localization notes

### 6.1 Rules

1. **English is the default UI language; Hindi is Devanagari.** UI copy is short, plain, spoken; English form terms (KYC, IFSC, OTP, UPI, "A/c Payee") stay in English inside Hindi and are wrapped in `lang="en"` in markup.
2. **Fixed strings are not reworded.** The table in §6.2 is verbatim from SPEC v3 / DESIGN §4.9 and must appear exactly (with `{appName}`, dates, counts, durations interpolated).
3. **No Hindi ships unreviewed.** Every Hindi string — fixed drafts, UI microcopy, content, and the Hinglish audio scripts — needs the named fluent reviewer's sign-off (`hiReviewedBy`). The reviewer placeholder `[Real Name]` must be replaced with the real name before review starts. No invented Hindi tagline. Until then the Hindi toggle is not rendered.
4. **Single brand config.** `{appName}`, the Devanagari name, tagline, PWA `name`/`short_name`, page titles, About name and the leaving-notice interpolation all read the one config. No component, CSS, manifest or content file contains a literal "Samjho" or the tagline. A copy template never hard-codes the name.
5. **No hard-coded counts.** Never "8 fields", "5 schemes", "6 steps", "8 items", "2 fee rows", "3 red flags", "16 clips". Describe the feature instead ("Tap a field…", "Every scheme has a catch…"). Dynamic counts are fine when computed from verified data: sources footer N, result/group counts, durations, dates.
6. **Banned strings/claims:** `UNVERIFIED`, `TODO`, `TBD`, `lorem`, `placeholder`, "coming soon"; "eligible / ineligible / qualifies / qualified / guaranteed" as a verdict or heading in the decoder; "official Samjho", "government app", "सरकारी" as a brand claim; "best bank/scheme"; urgency, streaks, fear-mongering; "simply/just" lecturing. Refer to linked government pages only as "official source/portal".
7. **Tone:** the older sibling who read the rules — calm, clear, short sentences; estimates labelled as estimates; advice phrased as "ask the bank" where it varies.
8. **Dates and numbers:** dates via `<time datetime="YYYY-MM-DD">` rendered in the UI language; amounts, counts, durations and dates in tabular numerals (`--fp-fs-number` for fees/durations); audio durations `m:ss`. Numbers and durations always come from data.
9. **Empty/error copy** is the fixed notice or the listed drafts — never lorem, never "Error 500", never a count of hidden things.

### 6.2 Fixed strings (exact) and their Hindi drafts

English column is verbatim from SPEC v3 / DESIGN §4.9. **Every Hindi cell is a draft pending the fluent reviewer's sign-off (G3).**

| String | English (exact) | हिंदी (draft — not shippable until signed off) | Where |
|---|---|---|---|
| Trust line | Independent guide. Not a government website. | स्वतंत्र गाइड। यह सरकारी वेबसाइट नहीं है। | Home, footer, About |
| Leaving notice (template) | You are leaving {appName} — an official portal opens in a new tab. | आप {appName} से बाहर जा रहे हैं — आधिकारिक पोर्टल नए टैब में खुलेगा। | Scheme card, complaint block, sources footers, About references |
| External-link note | opens the official portal in a new tab | आधिकारिक पोर्टल नए टैब में खुलता है | Every outbound link |
| Offline banner | Offline — showing your saved copy. | ऑफ़लाइन — आपकी सेव कॉपी दिख रही है। | Banner |
| Update banner | A new version is available — Refresh | नया वर्ज़न तैयार है — रिफ़्रेश करें | Banner (button label "Refresh" — HI draft needed) |
| Outbound link, offline | You're offline — this link needs internet | आप ऑफ़लाइन हैं — यह लिंक इंटरनेट माँगता है | Inline after a tapped link |
| Cheque audio offline | Audio isn't saved offline — reconnect and open this page | ऑडियो ऑफ़लाइन सेव नहीं है — इंटरनेट चालू करके यह पेज दोबारा खोलें | Tip panel |
| Re-checked / hidden notice | Some details are being re-checked, so they are hidden until verified. Check the official source or come back later. | कुछ जानकारी दोबारा जाँची जा रही है, इसलिए वह तब तक छिपी है जब तक जाँच न हो जाए। आधिकारिक स्रोत देखें या बाद में दोबारा आएँ। | Direct URL to hidden feature; Home with zero features |
| Cheque sample label | Sample — not a real cheque | नमूना — असली चेक नहीं | Real text label on `/cheque` |
| Cheque disclaimer | This is a drawing to learn from. It is not a real cheque or a bank's form. Layout varies by bank. | यह सीखने के लिए बनाया गया चित्र है। यह असली चेक या बैंक का फ़ॉर्म नहीं है। हर बैंक का लेआउट अलग होता है। | Under the drawing |
| Scheme disclaimer | This only checks age, gender and status. It does not check income, category, course, institution, state or dates. It is not an eligibility decision — open the official link. | यह सिर्फ़ उम्र, लिंग और स्टेटस जाँचता है। यह आय, कैटेगरी, कोर्स, संस्थान, राज्य या तारीख़ें नहीं जाँचता। यह एलिजिबिलिटी का फ़ैसला नहीं है — आधिकारिक लिंक खोलें। | Always visible before results |
| Scheme groups | May fit your answers · Check the rules · Doesn't look like it fits | आपके जवाबों से मेल खा सकता है · नियम जाँचें · शायद मेल नहीं खाता | Group headings, live summary |
| Show all schemes | Show all schemes | सभी योजनाएँ दिखाएँ | Contradicted group toggle |
| Filter optional note | All questions are optional. | सभी सवाल ऐच्छिक हैं। | Filter card |
| Sources footer (template) | Checked [date] from N official sources | [तारीख़] को N आधिकारिक स्रोतों से जाँचा गया | `/checklist`, `/cheque` |
| Selected / Close / Reset ticks / Ticks cleared | Selected / Close / Reset ticks / Ticks cleared | चुना गया / बंद करें / टिक रीसेट करें / टिक हट गए | Cheque list; tip panel; Bag Check |
| Listen / Pause / Stop | Listen / Pause / Stop | सुनें / रोकें / बंद करें | Listen pill — single Listen/Pause pill; "Stop" is not a separate control (O-8 approved at Gate 2) |
| Common mistake / Check the rules | Common mistake / Check the rules | आम ग़लती / नियम जाँचें | Tip panel; scheme group |
| Home — checklist card one-liner | Here's what to carry. Tick it off as you pack. | जो सामान साथ ले जाना है, पैक करते-करते टिक करते जाइए। | Home |
| Home — cheque card one-liner | Tap a field on the cheque. The tip opens below, with audio. | चेक पर किसी फ़ील्ड पर टैप करें। टिप नीचे खुलती है, ऑडियो के साथ। | Home (D5 note O-6) |
| Home — schemes card one-liner | Every scheme has a catch. It stays on the card — not hidden in the fine print. | हर योजना की एक शर्त होती है। वह कार्ड पर ही लिखी है, छिपी नहीं। | Home |
| Bag Check tick note | Ticks stay on this device. Reset them before handing the phone to someone else. | टिक इसी डिवाइस पर रहते हैं। फ़ोन किसी और को देने से पहले रीसेट कर दें। | Bag Check beside Reset |
| Under-18 note | Under 18? A parent or guardian is usually needed for a bank account — ask the bank. Some schemes have different age rules. | (no draft — must be translated and reviewer-signed with the rest of About) | About `#under-18` |
| Tagline (working, provisional) | Samjho. Check. Then go. | (slot intentionally empty — no Hindi tagline invented) | Home, About (English UI only) |

### 6.3 UI microcopy introduced or confirmed by this file (EN drafts; all need HI drafts and reviewer sign-off)

These strings are not fixed by SPEC/DESIGN text; they are UI/UX EN drafts for the content owner to confirm. None ships in Hindi until translated and signed off. No string contains a feature count.

| Area | EN draft strings |
|---|---|
| Global | "Skip to content" · "Home" · "About" · group label "Language" · "Report a correction" · "Language: English" (status) · "Refresh" (update button) · page titles and `h1`s per §1.5/§2 |
| Home | `h1` "Plain-language help for your first bank account, a cheque, and the schemes you keep hearing about." · entry names "First bank account checklist", "Cheque walkthrough", "Scheme decoder" · what-you-get lines: "What to carry, what it costs, what to watch for" · "Tap any field to see what goes there; listen in English or Hinglish" · "Verified schemes, with the catch on every card" · "How we check what's here" (+ 2-line teaser) |
| Checklist | lead line · "Before you start" · reality-check paragraph marking one visit as an estimate · "Steps" · phase names "Before you go", "At the bank", "After you leave" (SPEC-fixed) · "Bag Check (KYC)" + intro · "Official fees" + intro · kind markers "Free", "Official fee", "Official amount varies", "Not an official fee" · "Scam and OTP red flags" · "If it goes wrong" (SPEC-fixed) · "View sources" (disclosure summary) |
| Cheque | lead line · "Fields on a cheque" · hint "Tap a field on the cheque or choose one from the list." · field names: "Date", "Payee (the \"Pay\" line)", "Amount in figures", "Amount in words", "Crossing (A/c Payee)", "Signature", "Cheque number", "MICR band" · "Tip" · "Next field" / accessible "Next field: {name}" · audio: "Loading audio…", "Loading audio", "Playing tip — English", "Playing tip — Hinglish", "Paused", "Finished", "Resume", "Listen again", "Audio didn't play. Try again.", "Audio didn't play", "Audio can't play on this browser. The tip is written above." · "Tip opened: {name}" · SVG name/description (§2.3) · accessible names "Listen to tip — English" / "Listen to tip — Hinglish" |
| Schemes | lead line · "Filter" · legends "Age", "Gender", "Status" · "Any age" · accessible "Decrease age" / "Increase age" · "Clear age" · "Female", "Male", "Other", "Skip" · "Student", "Looking for an internship or first job", "Working (gig, daily wage, unorganised or self-employed)" · "Reset answers" · "Answers cleared. Showing all schemes." · "Results updated." · "None of the schemes here match the answers you gave. You can still see every scheme." · "Who it helps" · "The catch" · "Actual benefit" · "Checked [date]" · "Schemes" (results heading) |
| About | `h1` "About {appName}" · section headings "What {appName} is — and what it isn't", "Who runs it", "How we check what's here", "Report a correction", "Licences and credits", "Privacy, in plain words", "Under 18?" · corrections body + caution "Please don't send ID numbers, OTPs, PINs, passwords or account details." · "This inbox is monitored." (only if true at launch) · privacy body (§2.5) · licence lines |

### 6.4 Hindi review gate (restated because it blocks launch)

- Reviewer: fluent Hindi reviewer named in D1 (currently `[Real Name]`). Without a real named reviewer and recorded `hiReviewedBy`, **no Hindi text and no Hinglish audio ship**; the product cannot launch (G3).
- Scope of sign-off: every shipped Devanagari string (UI chrome, all five routes, notices, banners, microcopy, content), plus the Hinglish audio scripts and clips.
- Devanagari typography: body 18 px, no italics, no letter-spacing, weights 400–700; English terms wrapped in `lang="en"`; test conjuncts/matras at 200% zoom.
- The label/wordmark "समझो" in the header is covered by the same reviewer sign-off (it is part of the brand pair per §0.5).

### 6.5 Brand config and provisional status

- Values (from `tokens.json → brand`): `name` "Samjho", `nameDevanagari` "समझो", `shortName` "Samjho", `manifestName` "Samjho", `tagline` "Samjho. Check. Then go.", `taglineHindi` null, `provisional` true.
- Consumers that must resolve from the one config: header wordmark, `<title>`/metadata, PWA manifest `name`/`short_name`, About name/tagline, leaving-notice `{appName}`, any copy template naming the app. Test S-06 enforces it.
- Provisional means: working values pending the owner's name-availability and trademark check; recorded in docs and release notes only. It is **not** shown as a badge, chip or disclaimer on any screen (O-3 approved at Gate 2 — no provisional-name badge on Home or About; the §2.5 note stays documentation only).
- Rename path: edit the config → wordmark re-renders in the same fonts; icons (mark-only, name-free) stay; no component redesign.

---

## 7. What is not in V1 (build must not drift)

Everything below is Later (SPEC §3.2) or Never (SPEC §3.3) and must not appear in routes, navigation, copy, data or tests as "partial" work:

- **Routes/pages:** no `/terms`, `/privacy` page (privacy is a section of About), `/form-help`, `/g/*`, `/steps`, `/bag`, `/fees`, `/schemes/{id}`, `/search`, `/login`, `/account`, preview routes, or any route beyond the five + fallback.
- **Workflows:** no Aadhaar Update, PAN, Passport, second checklist, standalone Fee & Scam Guard, extended fee tables, scam-pattern library, per-task complaint guides, field glossary, term chips, form help, form walkthroughs, form-filling practice.
- **Cheque extras:** no extra fields (`or-bearer`, `crossing-types`, `date-rules`, `cts-strip`), no depositing/clearing/bounce advice, no cheque-book request, no "fill a practice cheque" exercise, no real scans or security mimicry.
- **Schemes extras:** no more than the approved 5, no PM Vidyalaxmi, no saved schemes, no deadline tracking, no state/category/course/income filters, no per-scheme routes/titles, no scheme audio, no application help, no eligibility verdicts, no personalised recommendations.
- **Audio beyond `/cheque`:** no checklist/bag/fee/scheme audio; no audio in other languages; no browser speech synthesis; no autoplay; no waveform.
- **Share/growth:** no share button, no image export, no referral, no install prompt/card, no onboarding tour, no "invite a friend".
- **General:** no search, no dark mode/theme toggle/`prefers-color-scheme` wiring, no extra languages, no print/PDF export, no in-app feedback form (email only), no custom analytics events, no offline sync queue, no push/reminders, no streaks/daily tips.
- **Inputs/data:** no text/ID/search inputs, no uploads, no camera/mic/location/contacts, no accounts, no backend/functions/database/APIs, no cookies, no `sessionStorage`/`IndexedDB`, no keys beyond `samjho:lang` and `samjho:checklist-ticks`, no stored filter answers.
- **Trust violations:** no government emblem, flag, chakra, shield, seal, tricolour, bank/scheme logos, "official Samjho" claims, "Aadhaar" in brand/logo/domain, payments, ads, sponsors, affiliate links, AI chat/TTS, real form scans.
- **Copy:** no hard-coded field/scheme/step counts; no "coming soon"/placeholder; no Hindi tagline.

## 8. Open items and Gate 2 decisions

### 8.1 Resolved by the owner at Gate 2 (29 Dec 2026)

The owner approved `docs/FLOWS.md` at Gate 2 on 29 Dec 2026 and approved the default for each decision below. These are frozen with the rest of this document and are already reflected in the body sections listed.

| ID | Item | Gate 2 decision (approved default) | Reflected in |
|---|---|---|---|
| **O-1** | "Next field" control in the tip panel | Quiet **"Next field"** text button between Listen and Close; absent on the last field (when Next opens the last field the button is removed and focus moves to Close); Next never auto-plays audio. | §2.3, §4.2, §4.3, §4.4, §9.1, S-15 |
| **O-2** | Footer "Report a correction" link | Footer = trust line + About link + **"Report a correction" → `/about#corrections`**; the corrections email appears only on About (`#corrections`). | §1.2, §1.4, §2.5 |
| **O-3** | "Provisional" branding on Home/About | **No** provisional-name badge, chip or sentence on Home or About; provisional status is recorded in docs and release notes only; the About note in §2.5 is kept as documentation (the `#what` and `#verification` sections state the independent-guide status). | §1.1, §2.5, §6.5 |
| **O-7** | Mobile tip-panel reveal scroll | One **instant** scroll (never smooth) only when **no part** of the tip panel is visible after opening; no scroll if any part is visible; never moves focus. | §2.3, §4.2, §4.6, J3 |
| **O-8** | "Stop" label unused by the Listen pill | Single **Listen/Pause** pill (idle → loading → playing → paused → finished); **no separate Stop button**; closing the tip, switching field or switching language stops and resets playback; the "Stop" string is not used in the UI. | §2.3, §6.2 |

### 8.2 Open follow-ups for build (not Gate 2 approval items)

| ID | Item | Tension / source | Default in this doc | Owner / status |
|---|---|---|---|---|
| **O-4** | **Scheme filter semantics left to implementation** | SPEC §4.3 fixes the dimensions, groups and wording but not: the starting age when stepping from unset, how to clear an age, how Skip/Other interact with rules, whether a "May fit your answers" card can exist, and whether zero-card groups render. | (a) first press of − or + from "Any age" sets **18**, then ±1; (b) a **"Clear age"** control appears once an age is set; (c) conservative reading: **Skip always → "Check the rules"**, "Other" is contradicted by female/male-only rules and otherwise compatible/unresolved per the §2.4 table, rule `unspecified` → unresolved; (d) "May fit your answers" only for cards with no verified outside condition — it may legitimately be empty, and "Check the rules" is the normal home; (e) groups with zero cards are omitted and the empty-result block + "Show all schemes" covers the all-contradicted case. | Spec owner / content lead before filter unit tests are frozen (backend/frontend task breakdown) — open follow-up |
| **O-5** | **About credits — placeholders still pending** | SPEC says About names who runs it (Dhairya Pratap Solanki, with the Hindi reviewer once filled); it does not prescribe wording. **The Hindi reviewer `[Real Name]` and the report email `[your-real-email]` remain placeholders** — the owner did not supply real values at Gate 2. | Owner credit: "Content owner and source verifier: Dhairya Pratap Solanki". Reviewer credit read from verified data: "{reviewer name} — Hindi reviewer" (credit for Hindi text review and Hinglish audio QA). Keep the placeholders as placeholders — do not invent values. Both tokens cause a **build failure** while still present (G3 / G12) and must be replaced before build/launch; no bracketed token ever reaches users. | Content owner before build/launch (G12) — **still pending** |
| **O-6** | **D5 text-only fallback copy on Home** | DESIGN §2.7/§4.10 Home copy for the cheque card says "…with audio" and "listen in English or Hinglish". That is correct while audio ships (Q2 default). If the owner ever signs the D5 fallback in writing, those two strings would be false. | While audio ships: fixed strings unchanged. If D5 is invoked: switch those two Home strings to an approved no-audio variant (content owner writes; Hindi reviewer signs) in the same change that removes Listen. No other copy depends on audio. | Only if D5 is invoked — open follow-up |
| **O-9** | **How a hidden feature's direct URL shows the notice** | SPEC §6.3: no feature route is generated while a feature is below its floor; SPEC §5/§6.4: a direct URL shows the neutral re-check notice; 404 falls back to `/`. If the route is simply absent, the URL hits the 404 → Home and never shows the notice. | The five paths are always reserved by the host/app shell: when a feature is unavailable, its path serves **only** the notice shell (no feature content or content bundle for it is shipped); any other path serves Home. The Home card is still absent. | Backend/frontend task breakdown (host rewrite vs `404.html`), consistent with SPEC intent — open follow-up |
| **O-10** | **`docs/ORCHESTRATION.md` is out of date relative to SPEC v3** | ORCHESTRATION still says "Proposed launch is 12 January 2027", gives Backend "Data, login, APIs / Server code, database rules", and its definition of done lists database RLS and a privacy policy with delete/report options for user content — contradicting SPEC v3 (17 Jan target as a quality-gated target; no backend, no login, no database, no user content, no accounts). FLOWS did not edit it. | Follow SPEC and this file; orchestrator reconciles ORCHESTRATION before the task breakdown (Backend's real job is the content pipeline/validator/build per SPEC §6, §11.2). The orchestrator is handling that document separately; nothing in FLOWS depends on it. | Orchestrator (separate document, before Stage 3) — open follow-up |

Also noted, not open: `tokens.json` / DESIGN contain the brand as provisional — already handled by §6.5. The local-state key prefix for this app is `samjho:` (`samjho:lang`, `samjho:checklist-ticks`) throughout this document. The 29 Dec "First value within 10 seconds" phrasing is met by §1.1 and S-01 without changing the SPEC LCP target.

---

## 9. Test hooks and acceptance scenarios

All later Playwright/userbot work uses **synthetic data only** (fixtures, no real emails sent, no real people, test pins against fixtures/built site). Tests should prefer role + accessible name queries; the hooks below are optional, non-user-visible stabilisers for the frontend task.

### 9.1 Suggested hooks

| Scope | Hook | Notes |
|---|---|---|
| `<html>` | `data-online="true\|false"`, `data-audio="active\|text-only"`, `lang`, `data-route="home\|checklist\|cheque\|schemes\|about\|notice"` | No user data; `data-audio` mirrors the build's audio mode |
| Shell | `skip-link`, `brand-link`, `nav-primary`, `lang-en`, `lang-hi`, `lang-status`, `banner-offline`, `banner-update`, `banner-refresh`, `trust-line`, `global-footer`, `recheck-notice` | `trust-line` text must equal the exact string |
| Home | `home-tagline`, `home-h1`, `feature-list`, `feature-card-{checklist\|cheque\|schemes}`, `feature-numeral`, `how-we-check` | Card is a single `<a>` |
| Checklist | `reality-check`, `steps-section`, `phase-{before\|at\|after}`, `step-item`, `bag-section`, `bag-group-{must\|ifhave\|photos}`, `tick-row-{itemId}`, `tick-{itemId}`, `ticks-note`, `reset-ticks`, `ticks-status`, `fees-table`, `fee-row`, `redflags-list`, `complaint-block`, `complaint-link`, `sources-footer` | IDs from content data |
| Cheque | `sample-label`, `cheque-figure`, `cheque-svg`, `cheque-disclaimer`, `hotspot-{fieldId}`, `field-list`, `field-btn-{fieldId}`, `selected-marker`, `tip-panel`, `tip-heading`, `tip-body`, `tip-mistake`, `listen-btn`, `listen-state`, `next-field`, `close-tip`, `audio-progress`, `audio-status`, `tip-status`, `sources-footer` | `listen-btn` / `next-field` absent when not applicable |
| Schemes | `filter-card`, `age-group`, `age-dec`, `age-readout`, `age-inc`, `age-clear`, `gender-{female\|male\|other\|skip}`, `status-{student\|job-seeking\|working\|skip}`, `reset-answers`, `scheme-disclaimer`, `results-heading`, `results-status`, `group-{may-fit\|check-rules\|not-fit}`, `group-count`, `show-all`, `empty-results`, `scheme-card-{id}`, `scheme-summary-{id}`, `scheme-catch-{id}`, `scheme-benefit-{id}`, `scheme-link-{id}`, `scheme-checked-{id}`, `link-offline-notice` | Scheme ids: `pm-usp-csss`, `aicte-pragati`, `eshram`, `pm-internship`, `pmsby` |
| About | `about-h1`, `about-what`, `about-who`, `about-verification`, `about-corrections`, `corrections-email`, `about-licences`, `about-privacy`, `about-under18`, `about-reviewer` | — |

`data-testid` is not a substitute for semantics: every hooked element must already have the role/name/state required by §4.

### 9.2 Acceptance scenarios (Playwright / userbot)

| ID | Scenario | Expected |
|---|---|---|
| **S-01** | Cold-load `/` at 360×640 on the throttled mid-range profile; no SW, no cache | Text paints with system fonts (no blocking font/script); no modal, consent, cookie banner, install prompt or spinner; three entries visible; lab LCP ≤2.5 s, CLS ≤0.1; first-value read-through ≤10 s |
| **S-02** | From Home, activate each available feature entry | One activation reaches `/checklist`, `/cheque`, `/schemes`; each entry is exactly one link with no nested interactive element; numerals 01… sequential |
| **S-03** | Audit every route for gates | No sign-up/login/account, no permission prompt, no email capture; only `input[type=checkbox]` and `input[type=radio]` exist (S-33) |
| **S-04** | Direct-load and refresh `/`, `/checklist`, `/cheque`, `/schemes`, `/about`; load `/random-path` and `/schemes/pm-internship` | Five routes return with title, one `h1`, header/nav/main/footer; every other path renders Home content and exposes no scheme/section content |
| **S-05** | Check trust line on Home and footer of all routes and the hidden notice | Exact string "Independent guide. Not a government website."; no emblem/bank/scheme logo in DOM/SVG; no "official Samjho" wording |
| **S-06** | Brand-config test: change `brand.name`/`tagline` in the one config and rebuild | Header wordmark, titles, manifest `name`/`short_name`, About name, leaving-notice interpolation and Home tagline all change together; grep of built UI outside the config/content shows no literal old name or tagline |
| **S-07** | Scan built EN + HI UI copy for hard-coded counts | No "8 fields", "6 fields", "5 schemes", "8 steps", "6 steps", "8 items", "12 items", "16 clips" etc. in copy; dynamic sources-footer N, group counts, dates, durations allowed |
| **S-08** | Scan built HTML/JS/JSON; open About | No `"status":"unverified"`, no `UNVERIFIED`, `TODO`, `TBD`, `lorem`, `placeholder`, "coming soon"; no "eligible/ineligible/qualifies/guaranteed" verdict strings in filter UI/headings; About has no "UNVERIFIED" |
| **S-09** | `/checklist`: tick 3 items; reload; inject unknown ids + malformed JSON; Reset ticks | Ticks survive reload via `samjho:checklist-ticks` only; unknown ids ignored; malformed value ignored without error; Reset removes key, unchecks all, keeps focus on Reset, announces "Ticks cleared" |
| **S-10** | One online visit, then airplane mode: open `/checklist`, tick, Reset, switch language, tap a source link | Everything works from cache; zero network requests; link tap does not navigate and shows "You're offline — this link needs internet" + selectable URL as a `role="status"` |
| **S-11** | Checklist fixtures: one unverified bag item; below-floor feature (e.g., 7 bag items) at build; runtime-expired bag item; below-floor runtime expiry | Unverified item absent from DOM; below-floor build has no route and no Home card, direct `/checklist` shows the re-check notice + Home link; runtime-expired item hidden with sections intact; any floor breach → notice |
| **S-12** | Open `/checklist` and `/schemes`; inspect DOM and network | No Listen button, no audio element, no audio icon, zero media requests on either route |
| **S-13** | `/cheque` at 320, 360, 768, 1024 px; open every field | "Sample — not a real cheque" is visible DOM text with a non-zero, un-covered box (also while a tip is open and on the last field); drawing contains the SAMPLE mark; no real bank name/logo/account/customer/signature tokens in SVG or page |
| **S-14** | Inspect the drawing controls and the list | One list button + one hotspot per verified field; hotspots have `aria-hidden="true"`, are not focusable and not in tab order; each hotspot hit area ≥44×44 px and non-ambiguous; hotspot tap and button activation open the identical panel; only one panel open at a time |
| **S-15** | Keyboard-only `/cheque`: Tab to a field, Enter, Tab through panel, Escape, Shift+Tab, use Next to the last field | `aria-expanded`/`aria-controls` correct; focus stays on the field button on open; collapsed panel controls not tabbable; Escape closes and returns focus to the owning button; Next advances, stops audio and disappears on the last field with focus on Close; no focus trap |
| **S-16** | Screen-reader-facing assertions via ARIA snapshot | `#tip-status` says exactly "Tip opened: {field}" once per open; audio state messages appear once each in `#audio-status`; Listen accessible name contains action + language; drawing is one image with name + description; no hotspot in the accessibility tree |
| **S-17** | Audio controls: manifest absent vs present; open tip; change language mid-play; open another field mid-play | Manifest absent → zero Listen controls/audio states (D5 fixture); present → no playback until Listen is activated; playing then switching language stops audio and re-targets Hinglish/English; opening another field stops audio; one clip at a time |
| **S-18** | Audio failures: offline + uncached clip; `play()` rejected; audio unsupported | Uncached offline → exact "Audio isn't saved offline — reconnect and open this page", tip text remains; rejected → "Audio didn't play. Try again." + pill back to Listen; unsupported → no pill + static line; tip text always remains |
| **S-19** | P1 fixture: build with 6 fields (no `cheque-number`, `micr-band`) | 6 hotspots and 6 buttons; 12 audio entries; Next chain ends at `signature`; diff of UI copy vs 8-field build shows no wording change; SAMPLE label unchanged |
| **S-20** | `/schemes` initial state | No radio checked; age readout "Any age"; all verified cards in one list; no group headings; no "Show all"; disclaimer exact and positioned before results; `#results-status` not announced on load |
| **S-21** | Filter mechanics: press `+` from unset, step to 13 and 35, Clear age, choose radios, change answer, Reset answers | First press → 18; bounds hold focus with `aria-disabled`; Clear returns to "Any age" and moves focus to Age `+`; only non-empty groups render in fixed order; "Doesn't look like it fits" recollapses on any answer change; Reset restores initial state, keeps focus, announces "Answers cleared. Showing all schemes." |
| **S-22** | Table-driven grouping test (unit + UI) | Contradicted → hidden group behind Show all (cards remain in DOM, catch visible when revealed); Skip → "Check the rules"; rule `unspecified` → "Check the rules"; Other vs female-only → "Doesn't look like it fits"; Other vs any → compatible; card with outside condition and no contradiction → "Check the rules"; Reset → ungrouped |
| **S-23** | Privacy of filter: snapshot localStorage/sessionStorage/cookies/URL, answer all filters, Show all, expand cards, reload | Storage diff is empty (only pre-existing `samjho:lang`/`samjho:checklist-ticks` if set), no new cookies, URL identical (no query/hash), zero network requests attributable to filter/disclosure; reload returns to initial ungrouped state |
| **S-24** | Official link (online and offline) | `target="_blank"`, `rel="noopener noreferrer"`; accessible name names destination + "opens the official portal in a new tab"; leaving notice visible in expanded body; offline tap → no navigation, inline notice + selectable URL, announced as status |
| **S-25** | Scheme fixtures: one unverified card; 2 verified cards (below floor); runtime-expired card; all-contradicted answers | Unverified card absent from DOM and bundle; 2 cards → no route/Home card + direct URL notice; expired card disappears and counts recompute; all-contradicted → empty-result block + "Show all schemes" works, disclaimer still before results |
| **S-26** | Home fixtures: 2 available features; 0 available | 2 entries numbered 01, 02 (no gap, hidden one absent); 0 → re-check notice, no entries; no "coming soon"/disabled cards anywhere |
| **S-27** | Language: toggle on each route (with a tick set, a tip open + playing, filter answers + open card), reload, go offline, toggle back | No reload; `html lang` flips; `samjho:lang` = `hi-IN`/`en-IN`; focus stays on toggle; scroll position kept; state (ticks, open field, filter answers, expanded card) survives the swap; audio stops; tagline line absent in Hindi on Home/About; reload starts in stored language; toggle works offline |
| **S-28** | Storage/network audit after exercising every control on every route | `localStorage` keys ⊆ {`samjho:lang`, `samjho:checklist-ticks`}; sessionStorage empty; no app cookies; no IndexedDB; no requests beyond the §5.2 allowlist (static, audio on `/cheque`, analytics beacon, user-initiated outbound, SW) |
| **S-29** | Offline/PWA: first open offline; then online visit → offline all routes; `/cheque` online visit → offline audio; uncached clip; update flow | First offline open → browser error page only; saved copy → all routes + banner; audio plays offline only for cached clips; uncached → message; update banner appears when a new SW waits, nothing reloads until Refresh, Refresh reloads once and clears old caches; budgets: first load ≤500 KB gz, audio ≤3 MB, fonts ≤90 KB, initial cache ≤4 MB |
| **S-30** | 404/route extras | `/nope`, `/terms`, `/form-help`, `/g/x`, `/steps`, `/bag`, `/fees`, `/schemes/eshram` all render Home content; no extra route exists in the build |
| **S-31** | Accessibility gate | axe-core: 0 critical/serious on 5 routes × EN/HI × 320 px/desktop; keyboard-only scripts per §4.3; reduced-motion run shows no transform motion; 200% text zoom + 200%/400% page zoom + 320 px reflow without clipping or horizontal scroll; text-spacing overrides pass; target audit ≥44 px (≥48 primary/Listen/steppers/chips, ≥56 checkbox rows); computed contrast passes §4.7 |
| **S-32** | About tokens: build with `[Real Name]` and `[your-real-email]` unreplaced, then with real values | Unreplaced build fails; replaced build renders a `mailto:` link with the real address, reviewer credit, verbatim under-18 line, privacy text matching §5.1, no forms |
| **S-33** | No-text-input audit on all routes and the notice | Every `input` is `checkbox` or `radio`; no `textarea`, `select`, `[contenteditable]`, `input[type=text/search/email/tel/number/password/file]` anywhere |
| **S-34** | Language bundle incomplete fixture (missing one HI string) | Build fails validation (G3); no build ships with the Hindi toggle enabled |

### 9.3 Traceability to launch gates (SPEC §11)

| Gate | Covered by |
|---|---|
| G2 (hidden = absent) | S-07, S-08, S-11, S-25, S-26, S-34 |
| G3 (Hindi reviewed) | S-27, S-32, S-34 + content pipeline |
| G4 (cheque + audio) | S-13 … S-19 |
| G5 (checklist) | S-09 … S-12, S-33 |
| G6 (decoder) | S-20 … S-25 |
| G7 (privacy/security) | S-03, S-23, S-28, S-33 |
| G8 (accessibility) | S-31 + §4.10 checklists |
| G9 (offline/PWA/perf) | S-01, S-10, S-29 |
| G10 (userbot) | S-01 … S-34 |

---

## Gate 2 approval record (owner · 29 Dec 2026)

Status: **APPROVED.** `docs/FLOWS.md` is the frozen V1 flows, layouts and accessibility baseline; changes need an approved revision or a planned task.

- [x] Approved `docs/FLOWS.md` as the V1 flows, layouts and accessibility baseline.
- [x] **O-1** "Next field" control — approved default: quiet "Next field" text button between Listen and Close.
- [x] **O-2** Footer "Report a correction" link — approved default: link to `/about#corrections`; email only on About.
- [x] **O-3** No provisional-name badge on Home/About — approved default: no user-facing badge; About note kept; provisional status in docs/release notes only.
- [x] **O-7** Mobile tip-panel reveal scroll — approved default: single instant scroll only if the tip panel is fully off-screen.
- [x] **O-8** No separate Stop control — approved default: single Listen/Pause pill; no Stop button.
- [x] **O-5** Placeholders noted: `[Real Name]` (Hindi reviewer) and `[your-real-email]` (report email) remain placeholders — the owner did not provide real values at Gate 2; they must be replaced before build/launch and are not to be invented.
- [x] **O-4, O-6, O-9, O-10** recorded as open follow-ups for spec/content/build/orchestrator (§8.2) — not Gate 2 blockers and not awaiting re-approval of this document.

