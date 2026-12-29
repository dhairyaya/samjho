# Samjho — V1 Design (Direction B · Margin — CHOSEN)

Status: **CHOSEN — Direction B · Margin.** Final design system and tokens for UI/UX to build from; no direction pick remains open.
Working name: **Samjho** (Devanagari: **समझो**) — **provisional** until the owner confirms name availability and trademark (SPEC v3 §0.5).
Working tagline: **Samjho. Check. Then go.** — **provisional**; no Hindi tagline translation is invented (any Hindi variant waits for the fluent Hindi reviewer).
Author: Design role · For: Dhairya Pratap Solanki · Date: 29 Dec 2026
Aligned to: `docs/SPEC.md` **v3 (approved & frozen 29 Dec 2026) + §0.5 post-approval owner amendment (29 Dec 2026)** — authoritative.
This file does **not** define screens or flows; UI/UX owns `docs/FLOWS.md` after this design.
Companion tokens (final for the chosen direction; brand lives in one config):
- `docs/design-tokens/tokens.json` — shared scales, performance/privacy budgets, **single brand config (`brand`)**, copy constants, active Margin palette (light; dark reserved/unwired) + archived alternatives (record only)
- `docs/design-tokens/tokens.css` — the same active tokens as CSS custom properties (`--fp-*`); Margin is the `:root` default; dark palette commented as reserved; archived directions are not emitted

**V1 scope this design covers (and nothing else):** five routes — `/` (Home), `/checklist` (First Bank Account visit-ready checklist), `/cheque` (interactive blank-cheque walkthrough with audio), `/schemes` (scheme decoder with on-device age/gender/status filter), `/about`. Audio exists only on `/cheque`. No share button, no image export, no search, no text inputs, no accounts, no install card. Everything else (Aadhaar/PAN/Passport workflows, standalone Fee & Scam Guard, glossary/form help, extra cheque fields, extra schemes, scheme/checklist audio, share/export, dark mode, extra languages, etc.) is **Later** and is deliberately absent from this design and the V1 information architecture.

---

## 0. Decision at a glance

| | **Direction B · Margin** — **CHOSEN** |
|---|---|
| Concept | The older sibling's notebook: calm editorial pages, margin numerals, highlighter on the part that matters |
| One-line feel | Calm, clear, a little bookish |
| Brand | **Samjho** (समझो) · working tagline **Samjho. Check. Then go.** — provisional; single brand config |
| Signature moment | **Annotated cheque** on `/cheque`: tap a field → highlighter band on the field + label, matching list row marked "Selected", margin-note tip card with the **Common mistake** highlighted and a pill **Listen** control — on-screen only (no share/export in V1) |
| Display type | Newsreader 600 (Latin) + Noto Serif Devanagari 600; system sans body; self-hosted total ~79 KB, **90 KB cap** |
| Shape | Controls 12 px, cards/panels 16 px, tags 8 px, Listen pill 999 px; hairline borders, flat (e0) |
| Motion | "swipe & underline" — highlighter swipe 240 ms, underline 160 ms, no bounce |
| Checklist / Cheque / Schemes fit | Notebook list with margin numerals; annotated diagram; editorial cards with the catch on a labelled strip |
| Main strength | Best match for the SPEC tone; strongest readability and Hindi parity; the annotated-cheque explainer is the natural hero |
| Main watch-out | ~79 KB of font (within the approved 90 KB cap) — serif at headings only; highlighter never a status colour on its own |

**Not selected:** A · Parchi and C · Waymark are **archived** in Appendix A (record only, not open options). Their palettes remain in `tokens.json → archivedDirections` and are not emitted in `tokens.css`.

---

## 1. What shapes every decision (SPEC v3 + §0.5 amendment)

- **User & moment:** 18–21 (up to 24 for schemes), tier-2/3 India, Android 3–4 GB RAM (often shared), prepaid 4G, English + Hindi (Devanagari). At home the night before, at the bank counter, at the photocopy shop, or checking a forwarded scheme list.
- **Working name and tagline (§0.5):** the product is **Samjho** (Devanagari **समझो**), tagline **Samjho. Check. Then go.** Both are **provisional** pending the owner's availability + trademark check. Both come from **one brand config** consumed by the header, PWA manifest, page metadata and About — no scattered app-name or tagline literals anywhere (§3.1).
- **Five routes only:** `/`, `/checklist`, `/cheque`, `/schemes`, `/about`; 404 falls back to `/`. No per-scheme routes, no other pages. **Later features never appear in V1 IA.**
- **Trust stance (D4, SPEC §7.6):** independent guide. Exact line on Home and footer: **"Independent guide. Not a government website."** No emblems, tricolour, chakra/wheel, flag, shield, seal, bank or scheme logos; no "official" claim about Samjho ("official source/portal" only names the linked government page); no "Aadhaar" in brand/logo/domain/icon; no payments, ads, sponsors or "best bank/scheme" picks. About names who runs it (Dhairya Pratap Solanki, with the Hindi reviewer `[Real Name]` once filled), explains verification in plain language and gives the monitored corrections email `[your-real-email]`.
- **Cheque illustration (§0.5, §4.2):** an original schematic **blank** cheque, **clearly marked SAMPLE** with the visible real-text label **"Sample — not a real cheque"** (plus a visible SAMPLE mark on the drawing). **No real bank name, logo, account details, customer name, signature or security-feature mimicry**; obviously fictional pre-printed numbers; no filled payee/amount.
- **No inputs anywhere:** native checkboxes (ticks), native radios (filter chips), buttons, details/summary. No search box, no text/ID inputs, no share button, **no image export**.
- **Hidden means absent (SPEC §6.3–6.4):** unverified or expired items never render — no "UNVERIFIED" label, no greyed rows, no placeholders, no "coming soon". **UI copy never hard-codes cheque-field or scheme counts** (no "8 fields" / "5 schemes"), so a P1 field trim or scheme-card change needs no copy edit. Features below floors disappear from Home with their route; a direct URL shows the neutral re-check notice.
- **Audio only on `/cheque` (SPEC §4.4):** 16 clips (8 fields × English + natural Hinglish), or 12 under an approved P1 (6 fields). Pre-rendered; never autoplay; one Listen control per open tip; visible tip text is the transcript; audio language follows UI language. If audio cache is missing: "Audio isn't saved offline — reconnect and open this page" (text stays). D5 text-only fallback (all Listen controls removed) only on explicit written owner sign-off.
- **Hindi drafts, never unreviewed shipping (§0.5, D1, G3):** Hindi drafts (including the draft strings in §4.9) may proceed, but **no Hindi text ships until the fluent Hindi reviewer signs off**. `[Real Name]` remains a placeholder until the actual reviewer is named. No Hindi tagline translation is invented.
- **Accessibility (SPEC §9, WCAG 2.2 AA):** base text ≥16 px (we use 17 px Latin / 18 px Devanagari), ≥4.5:1 text and ≥3:1 UI/icon contrast, targets ≥44 px, 320 px reflow, 200%/400% zoom, visible focus, no colour-only meaning, reduced motion respected, semantic landmarks, one `h1` per page, live regions for ticks reset / result count / opened tip / offline link notice. Red flags are a **plain list, not an icon set**. Cheque hotspots are pointer/touch only and `aria-hidden`; the field button list is the single keyboard/screen-reader route.
- **Budgets (SPEC §8, §0.5):** first-load HTML+CSS+JS+content+SVG+icons **≤500 KB gz** (excluding audio); audio **≤3 MB**; initial offline cache **≤4 MB**; **self-hosted fonts ≤90 KB total with system fallbacks**; no blocking web-font loads; lab mid-range Android on throttled 4G: **LCP ≤2.5 s, CLS ≤0.1**. Design self-imposes a fixed SVG asset budget (cheque SVG ≤30 KB gz + icon sprite ≤12 KB gz + mark/PWA icons ≤25 KB).
- **Light only in V1:** dark palettes are **reserved and not wired** (dark mode is Later, SPEC §0.5/§3.2). Declare `color-scheme: light`; do not add a theme toggle or wire `prefers-color-scheme`.

---

## 2. Chosen direction — B · Margin (the older sibling's notebook)

**Concept.** The older sibling who actually read the rules and left you clean notes: generous type, numbered margin marks, arrows only where they help, and a highlighter over the exact lines worth remembering. It feels like a good explainer — deliberately independent, never a portal, never an app card grid, never a government notice.

### 2.1 Visual language

- Cool paper (`#F7F5EF`), white cards (`#FFFFFF`), blue-black ink (`#16233B`), one fountain blue for actions (`#1A4B9C`), one teal for verified/positive (`#0F6B5B`), and the signature **highlighter yellow** (`#FFE066` behind ink at 12:1) for the one line that matters, the open cheque field, the active filter chip and the checklist's tick mark. Red flags stay ink-first with a 3 px danger left rule and a semibold "If anyone asks you to…" — no red panels, no icon set.
- Structure through typography, not boxes: headings in a serif display face (Newsreader 600 + Noto Serif Devanagari 600), body in system sans, step numbers and section labels on a margin rail at wider widths (inline chips on mobile). Cards have a 1 px border and 16 px radius, no shadow.
- Highlighter is functional, never decoration: the one key sentence per step, the selected cheque field + its list label, the active filter chip, and the "Common mistake" line in a tip panel. Never more than ~20% of a screen.
- **Home:** notebook entries with margin numerals 01 / 02 / 03, not three identical boxes.
- **Checklist:** steps as notebook entries with big margin numerals; Bag Check groups are fieldsets with a hairline rule and legend; native checkbox rows are full-width with the tick box getting a highlighter fill when checked; bag tags are soft-tinted pills (icon + word, 8 px radius) where "Must carry" adds a 2 px ink border and weight; fees use a clean table with hairline rules, tabular amounts and source links; red flags are ink-first with a 3 px danger rule; Reset is a text/outline button beside the shared-phone note.
- **Cheque:** the blank cheque is drawn as clean ink line-work, like a diagram pasted into notes, clearly marked **SAMPLE** with the real-text label "Sample — not a real cheque". A selected field gets a highlighter band under its label plus a 2 px outline; the matching list entry shows a highlighter underline and "Selected"; the tip panel is a note card with the "Common mistake" line highlighted and a pill Listen control.
- **Schemes:** the filter is a quiet question card (age stepper, radio chips); the fixed disclaimer is a highlighted note paragraph above results (full text always visible, not dependent on the highlight); cards are editorial entries — name, "Who it helps" and the catch visible, with the catch set as a labelled tinted strip; expanding reveals benefit, official link and checked date.

### 2.2 Palette (active light palette; dark reserved)

| Role | Light (V1, active) | Dark (RESERVED — not wired; Later) |
|---|---|---|
| bg / surface / surface-sunken | `#F7F5EF` / `#FFFFFF` / `#EFECE2` | `#0F1522` / `#172032` / `#0A0F19` |
| text / text-muted | `#16233B` / `#4B5A73` | `#EEF1F6` / `#A7B3C8` |
| border / border-strong | `#DDD8CB` / `#857F6F` | `#243149` / `#6E7F99` |
| primary / hover / on-primary | `#1A4B9C` / `#143A7A` / `#FFFFFF` | `#8FB4F5` / `#A9C6F8` / `#0A1428` |
| accent / on-accent (teal) | `#0F6B5B` / `#FFFFFF` | `#6FD3BC` / `#06231E` |
| highlight / on-highlight | `#FFE066` / `#16233B` | `#6E5D14` / `#EEF1F6` |
| danger / danger-soft / on-danger-soft | `#B42318` / `#FCE7E4` / `#9E1F15` | `#FF9B90` / `#3F1D1B` / `#FFB9B0` |
| success / soft / on-soft | `#0F6B5B` / `#DCEFEA` / `#0C594C` | `#6FD3BC` / `#103029` / `#8FE3D2` |
| info / info-soft / on-info-soft | `#1A4B9C` / `#E7EEF9` / `#173E82` | `#8FB4F5` / `#1A2A47` / `#B7CEF8` |
| warning-bg / on-warning-bg | `#FFF1C2` / `#7A4A00` | `#3A2F0B` / `#FFD27A` |
| focus / scrim | `#0B63CE` / `rgba(10,15,20,.55)` | `#9DC0FF` / `rgba(0,0,0,.65)` |

**Contrast checks (measured from tokens):**

| Pair | Light (V1) | Dark (reserved) |
|---|---|---|
| text on bg / text-muted on bg | 14.40 / 6.40 | 16.12 / 8.63 |
| on-primary on primary / primary on bg | 8.30 / 7.61 | 8.76 / 8.70 |
| on-accent on accent / on-highlight on highlight | 6.41 / 12.04 | 9.25 / 5.73 |
| danger on bg / on-danger-soft on danger-soft | 6.03 / 6.65 | 8.99 / 9.14 |
| success on bg / on-success-soft on success-soft | 5.88 / 6.90 | 10.19 / 9.54 |
| on-warning-bg on warning-bg | 6.63 | 9.27 |
| border-strong on bg / on surface | 3.66 / 3.99 | 4.48 / 4.00 |
| focus on bg | 5.22 | 9.92 |

All pass AA. `border` (subtle) is 1.31:1 — decorative dividers only; every control boundary, selected marker and checkbox outline uses `border-strong` or stronger. Highlighter is a background, never a text colour; teal `accent` on white is 6.41:1 and works for links/verified marks. Highlighter and outlines always pair with a text marker ("Selected") — never the only cue.

### 2.3 Typography

- **Display (approved plan, ~79 KB total, under the 90 KB cap):** **Newsreader 600** (OFL 1.1; Latin + digits + punctuation subset, ~24 KB woff2) + **Noto Serif Devanagari 600** (OFL 1.1; Devanagari subset, ~55 KB estimated). Both self-hosted, one weight each, `font-display: swap`, non-blocking, preload at most one file (the Latin subset). No remote fonts or CDNs.
- **Fallback guidance:** if build-time subsetting exceeds the 90 KB total cap or lab LCP approaches 2.5 s on the mid-range Android profile, **drop Noto Serif Devanagari first** (Hindi headings use the system Devanagari stack at 700), then **drop Newsreader** (headings use system sans 700). Margin stays recognisable via highlighter, borders, spacing and margin numerals; there is no redesign and no scope change. Never exceed the cap; never block on fonts.
- **Body/UI:** system sans (`--fp-font-sans`), 0 KB. Hindi body 18 px / 1.75. Serif only at headings ≥22 px (small serif on low-DPI Android smears). Numbers and metadata use system sans 600, tabular.
- **Wordmark & Devanagari display:** the Latin wordmark "Samjho" uses Newsreader 600; the Devanagari wordmark "समझो" uses Noto Serif Devanagari 600 (see §3).

### 2.4 Shape & surface

Control 12 px, card 16 px, panel 16 px, tag 8 px, sheet top 24 px, Listen pill (999 px). 1 px borders, flat content (`e0`), elevation only for the sticky header edge and sheets. Soft-tint callouts (info/verified) always carry a left rule or label. Focus ring 3 px, 2 px offset; two-tone on filled buttons.

### 2.5 Icons & illustrations

24 px grid, **2 px** stroke, round caps and joins, plain and friendly, original inline SVG sprite (`currentColor`, ≤12 KB gz). Icons only where they add real meaning (features, external link, Listen, chevron, reset, offline cloud, mail). The cheque SVG is ink line-work with numbered field markers and clearly marked **SAMPLE**; one or two short leader strokes in the tip panel — original only, blank, fictional numbers, no bank styling. No doodle clutter, no seals, no emblems.

### 2.6 Motion — "swipe & underline"

Page load static. Highlighter swipe: `transform: scaleX` from the left, 240 ms, on the selected cheque field's label band, the active filter chip and the selected list entry. Underline draw 160 ms on opening a scheme card. Tip panel: 6 px rise + opacity 240 ms. Chevron 160 ms. Press: 1 px down 80 ms. Tick: highlighter fill 120 ms. No bounce, nothing loops, nothing auto-advances. Reduced motion: highlight appears instantly; opacity ≤100 ms only; no transform motion.

### 2.7 Tone — calm, clear, a little bookish

The older sibling's neatly annotated notes: explains without condescending, flags the tricky wording, never dramatises. Complete but short sentences. Hindi uses common spoken words, English form terms kept in English (wrapped in `lang="en"` where markup allows). No slang that ages, no fear-mongering, no "guaranteed / approved / you qualify" verdicts, no "best bank/scheme", no "official Samjho".

| Context | English | हिंदी (draft for the fluent Hindi reviewer — not shipped until signed off) |
|---|---|---|
| Home — checklist card | "Here's what to carry. Tick it off as you pack." | "जो सामान साथ ले जाना है, पैक करते-करते टिक करते जाइए।" |
| Home — cheque card | "Tap a field on the cheque. The tip opens below, with audio." | "चेक पर किसी फ़ील्ड पर टैप करें। टिप नीचे खुलती है, ऑडियो के साथ।" |
| Home — schemes card | "Every scheme has a catch. It stays on the card — not hidden in the fine print." | "हर योजना की एक शर्त होती है। वह कार्ड पर ही लिखी है, छिपी नहीं।" |
| Bag Check tick note | "Ticks stay on this device. Reset them before handing the phone to someone else." | "टिक इसी डिवाइस पर रहते हैं। फ़ोन किसी और को देने से पहले रीसेट कर दें।" |
| Cheque Listen (visible) / Selected marker | "Listen · 0:42" / "Selected" | "सुनें · 0:42" / "चुना गया" |
| Tip panel label / Scheme group | "Common mistake" / "Check the rules" | "आम ग़लती" / "नियम जाँचें" |

(Fixed strings from SPEC v3 are listed in §4.9 and are not reworded per tone. Figures are illustrative; durations and counts come from verified data. No Hindi tagline is shown — the tagline appears only in its approved English working form.)

### 2.8 Signature moment — "Annotated cheque" (on-screen only)

On `/cheque`, tapping `crossing` (or any field) lays a highlighter band under the field's label plus a 2 px outline around the field on the drawing, marks the matching list entry with a highlighter underline + "Selected", and opens a margin-note tip card where **"Common mistake"** is highlighted, with the tip text (the transcript), a pill `Listen · 0:38` control and Close. It looks like the best page of a study notebook — the kind of screen someone photographs and sends to a friend. **There is no share button and no image export in V1**; the moment exists on screen only.

### 2.9 Fit, tradeoffs, weight

- *Fits:* directly encodes the SPEC tone; editorial treatment reads unmistakably as an independent guide — not a government portal, not a bank, not a scheme listicle; the annotated-cheque idea is the most natural expression of "a drawing to learn from"; strong hierarchy helps comprehension and long-read comfort on the checklist; Hindi serif headings give Hindi-first users equal typographic care; cards, filters and the checklist all belong to one notebook system.
- *Watch out for:* the heaviest font option (~79 KB) — approved under the 90 KB cap and the 500 KB first-load budget, with a documented fallback; serif only ≥22 px; can drift "pretty blog" if spacing gets too airy — steps must stay compact and scannable; highlighter is never a status colour on its own; the scheme card and tip panel must never look like certificates (no ornate borders, no seals, no "approved" marks); "Common mistake" highlighted plus tip text must read clearly at 200% zoom; the wordmark must stay real text and never be baked into images except the mark-only icons.
- *Low-end Android / at-the-counter / non-government:* no JS or rasters in the visual system; fonts non-blocking and cached after first load; flat surfaces and simple borders keep paint cost low; scanning is good if the selected-field outline and field numerals stay bold; non-government clarity is strong. At the counter, serif headings are decorative only — all actionable text (field names, fees, catches, Listen) stays system sans.
- **Weight:** display fonts ~79 KB woff2 (non-blocking; two files, one preloaded; fallback if needed); direction CSS ~2–3 KB; no rasters. Shared assets: cheque SVG ≤30 KB gz, icon sprite ≤12 KB gz, mark/favicon/PWA PNG icons ≤25 KB. **Direction-specific payload ≈ 80 KB + shared SVG ≈ 67 KB**, leaving ~350 KB of the 500 KB gz first-load budget for HTML/JS/content/CSS (audio excluded; ≤3 MB audio cached only when `/cheque` is opened).

---

## 3. Brand system — Samjho / समझो (working, provisional)

Brand mark, wordmark and tagline are **provisional** pending the owner's name availability and trademark check (SPEC §0.5). Everything below is ready to use now and easy to swap later because the name and tagline come from one config.

### 3.1 Single brand config (one source of truth)

The app name, Devanagari name, tagline, `shortName` and `manifestName` live in **one brand config** — design-side canonical values are in `tokens.json → brand`. The build consumes them into a single config module consumed by:

- the UI header wordmark (and optional Home/About tagline),
- PWA manifest `name` / `short_name` (+ `theme_color` / `background_color` from tokens),
- page metadata / `<title>` values,
- the About page name, credits and tagline line,
- copy templates that mention the app name (e.g. the outbound-link notice "You are leaving {appName} — an official portal opens in a new tab." interpolates `brand.name`).

**Rule:** renaming the app or changing the tagline must require editing only that one source. No app-name or tagline literal is scattered in components, manifest, metadata, CSS or content. A copy template never hard-codes "Samjho"; it interpolates the config. Design prescribes no framework or file path — the build chooses the module, but the values come from this single config.

| Field (tokens.json → `brand`) | Provisional value | Where it is consumed |
|---|---|---|
| `name` | `Samjho` | Header wordmark (English UI), page metadata, About, copy interpolation, PWA manifest `name` |
| `nameDevanagari` | `समझो` | Header wordmark (Hindi UI), About companion, Hindi page metadata |
| `shortName` | `Samjho` | PWA manifest `short_name` |
| `manifestName` | `Samjho` | PWA manifest `name` |
| `tagline` | `Samjho. Check. Then go.` | Home and About where shown (English UI) |
| `taglineHindi` | `null` | Reserved slot — stays empty until the fluent Hindi reviewer signs a Hindi tagline; no translation is invented |
| `provisional` | `true` | Surfaces the "working name" note in Design docs and release notes — never a user-facing badge |
| `wordmark` / `mark` / `icons` | see §3.3–§3.7 | Wordmark, Cleared Tick, favicon/PWA icon assets |

### 3.2 Name handling — Latin and Devanagari

- **Latin "Samjho"** is the primary wordmark, set in **Newsreader 600**. Used in the English-UI header, PWA manifest, page metadata, About primary name, and any reference outside Hindi script.
- **Devanagari "समझो"** is the companion wordmark, set in **Noto Serif Devanagari 600**. Used as the header wordmark in Hindi UI (`<html lang="hi">`) and beside the Latin name on About — rendered as `Samjho (समझो)` where the parenthetical carries `lang="hi"`.
- **Manifest** `name` / `short_name` stay Latin `Samjho` in both UI languages (single config; manifest `lang` reflects the app language).
- **Never** set "समझो" in the Latin serif or "Samjho" in the Devanagari serif; **never** machine-translate or transliterate beyond the approved pair Samjho / समझो.
- **Tagline:** only the approved English working tagline **Samjho. Check. Then go.** is shown, in English UI, where a tagline is used (Home, About). In Hindi UI the tagline slot stays **empty** until the fluent Hindi reviewer signs off a Hindi tagline — do not show an English tagline inside translated Hindi sentences and do not invent a translation.
- **Accessibility:** the wordmark is real text (not an image), so it zooms, reflows and is read correctly. The header brand link is announced with the app name + "Home" (draft Hindi: "समझो — होम", pending reviewer). `lang="hi"` on Devanagari wordmark spans.

### 3.3 Wordmark construction & lockup

- **Latin wordmark:** "Samjho" in Newsreader 600, brand case (capital S, lowercase rest), tracking 0, no italics, no underline, no outline. Colour `--fp-text` (`#16233B`) on `--fp-bg` / `--fp-surface`; `--fp-on-primary` (`#FFFFFF`) when on a primary fill (no primary banner in V1 chrome).
- **Devanagari wordmark:** "समझो" in Noto Serif Devanagari 600, tracking 0, line-height 1.4, never italicised, same colours.
- **Lockup (default):** Cleared Tick mark + 8 px gap (`--fp-space-3`) + wordmark, vertically centred. Mark height = wordmark cap height (min 28 px in the header; 24–28 px wordmark em box).
- **Tagline lockup (optional, Home/About only):** the lockup above with the tagline on the next line (12 px gap) in **system sans 600**, size `body`–`sm` (17–15 px), colour `--fp-text`, tracking 0, exact string **"Samjho. Check. Then go."** (with full stops as written). Never in the display serif, never italic, never all-caps, never in the header bar (it wraps or drops away first at 320 px), never in the manifest name, favicon or PWA icons.

### 3.4 The Cleared Tick mark

An original single-colour mark: a rounded-square checkbox outline whose tick carries on out to the right as a short heading stroke ("checked, then go"). Under Margin it is drawn with a **2 px stroke, rounded caps and joins** at 24 px grid. Single colour only: `--fp-text` on light surfaces; white `--fp-on-primary` only on a primary fill/maskable splash. It is not a seal, shield, wheel, flag, arrow-in-circle, paper plane, cheque, rosette, star or "approved" badge. It is legible at 16 px favicon and inside the 80% safe zone at 512 px maskable.

### 3.5 Clearspace and minimum sizes

- **Clearspace:** around the lockup, at least **0.5× mark height (minimum 8 px)** on all sides; around the mark alone, **25% of the mark's size**. No text, border, rule or icon enters clearspace.
- **Minimum sizes:** mark 16 px favicon; 20 px minimum in UI; 28–32 px in the header. Latin wordmark minimum width **88 px** (about 24 px type); Devanagari wordmark minimum width **112 px** (at least 28 px type, to keep matras and conjuncts legible); full lockup minimum width **140 px**. Below the Devanagari minimum, use the mark alone or the Latin wordmark.
- **Header on 320 px:** mark 28 px + wordmark at its minimum; the wordmark may shorten spacing, never scale below minimum. Header wraps to two rows (wordmark row; Home/About + language toggle row) without horizontal scroll.

### 3.6 App icon, favicon and PWA icon guidance

- **Favicon** (16 / 32 / 48 px): Cleared Tick mark only, `--fp-text` (#16233B) on `--fp-bg` (#F7F5EF) or transparent with `--fp-text`; no text.
- **PWA icons** (192 and 512 px PNG): mark centred at ~60% canvas width on `--fp-bg` `#F7F5EF`, ink `#16233B`; no text.
- **Maskable icon** (512 px PNG): same mark inside the central **80% safe zone** (mark ≤60% canvas width); background fills the whole canvas `#F7F5EF`.
- **Apple touch icon** (180 px PNG): same as the PWA icon.
- **Manifest colours:** `theme_color` and `background_color` = `#F7F5EF` (the chosen palette's `bg`). **No dark icon or dark theme_color in V1** — dark is reserved.
- **Budget & format:** PNG icons (mark/favicon/PWA) total ≤25 KB; source drawn as original SVG; no rounded corner or mask baked into the icon (let the platform mask); no text, wordmark, tagline, badge, gradient or multi-colour variant. No custom install prompt or splash screen art: browser/PWA default splash with `background_color`.

### 3.7 Brand don'ts

- No government emblems, seals, shields, rosettes, Ashoka Chakra/wheel, tricolour, flags, maps or "stamp of authority"; no fake `.gov.in` styling.
- No "official", "government", "govt", "sarkari" or "सरकारी" in the name, mark, tagline, manifest or metadata (the word "official source/portal" is used only for linked external government pages).
- No "Aadhaar" in name, logo, icon, manifest or domain.
- No bank/scheme logos; no cheque, currency, bank-building, seal or ID-card imagery in the mark/wordmark/icons.
- No gradients, outlines, drop shadows, bevels, stretching, skewing, rotation, italics or all-caps on the wordmark; no letter-spacing on Devanagari; no mixing Latin and Devanagari display faces.
- No invented Hindi tagline; no wordmark or tagline text inside favicon/PWA icons; no tagline in the manifest name; no alternate old working names anywhere in the product, code, manifest, metadata or docs.
- No recolouring outside the palette tokens; no placing the lockup over photography or illustrations (there are no photos in V1).

### 3.8 Provisional status and rename path

The name/tagline/Brand mark are provisional pending the owner's availability and trademark check. If the owner renames: edit `brand` in the single config (name, Devanagari name, tagline, shortName, manifestName), re-render the wordmark (same fonts/spec), regenerate mark-only icons if the mark changes, and update the domain. Because the wordmark is real text using the approved display fonts and all chrome reads the config, a rename needs no component redesign. The Cleared Tick mark is not name-specific and can stay.

---

## 4. Shared foundations (chosen Direction B · Margin)

Full values: `docs/design-tokens/tokens.json` + `tokens.css`. Summary below.

### 4.1 Colour roles & rules
- Semantic roles only: `bg`, `surface`, `surface-sunken`, `text`, `text-muted`, `border`, `border-strong`, `primary(+hover, on)`, `accent(+on)`, `highlight(+on)`, `danger(+soft, on-soft)`, `success(+soft, on-soft)`, `info(+soft, on-soft)`, `warning-bg(+on)`, `focus`, `scrim`.
- Body text uses `text`; `text-muted` only for non-critical metadata — never for fees, field tips, scheme catches, disclaimers, dates or warnings. `text-muted` measures 6.40:1 on bg (6.98:1 on surface).
- `border` is decorative (1.31:1); any boundary that tells you something is a control (checkbox, radio chip, stepper, field button, Listen, disclosures, selected cheque field) uses `border-strong` (3.66:1 on bg / 3.99:1 on surface) or an equally strong focus/selection outline.
- Colour is never the only carrier: ticks use native checkbox state + fill; selected cheque field uses outline **and** a visible "Selected" text marker; scheme groups have headings; catches have a text label; red flags are plain text with a label. Red flags are **not** icon tiles or red cards.
- Status usage in v3:
  - Checklist fee rows and sources: `surface` with hairline rules; amount in `text` + tabular numerals; source link in `primary`.
  - Scheme catch: `warning-bg`/`on-warning-bg` or `highlight`/`on-highlight` labelled strip "The catch"; never hidden, never colour-only.
  - Fixed disclaimer / re-check notice: `info-soft`/`on-info-soft` or `surface-sunken` + `text`, with a 3–4 px `primary` or `border-strong` bar — calm, not alarm-red.
  - Offline banner: `warning-bg`/`on-warning-bg` + cloud-off icon + exact copy. Update banner: `info-soft` + refresh icon + primary "Refresh" button.
  - Destructive-looking controls: "Reset ticks" is a neutral outline/text button (not red) — resetting ticks is safe and expected.
- **Light only in V1.** Dark palettes in tokens are **reserved and not wired** (dark mode is Later). Set `<meta name="color-scheme" content="light">` + CSS `color-scheme: light`. Do not wire `prefers-color-scheme` or a theme toggle.

### 4.2 Spacing & layout
- 4 px base: `0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64`. Cards 16–20 px internal padding; section spacing 32–40 px; chips 4×8 or 8×12 px.
- Gutters: 16 px (≤359), 20 px (360–767), 24 px (768–1023), 32 px (≥1024). Content column max 640 px (Home 760 px); reading measure ≤36 em; **320 px reflow with no horizontal scroll**; tables stack or become definition rows below ~480 px; cheque SVG scales to container width (`viewBox`, no fixed min-width) and never overflows; field list buttons remain full-width.
- Tap targets: ≥44 px everywhere; 48 px for primary actions, Listen, steppers and filter chips; checkbox rows full-width with ≥56 px height; cheque hotspots ≥44 px hit area even where the drawn line is thin; ≥8 px gaps.
- No sticky element covers content on 320×568; safe-area insets in standalone mode. Footer and header wrap cleanly at 320 px (wordmark + two links + language toggle).

### 4.3 Typography (Latin + Devanagari)
- **Body + all Hindi body text = system stack (0 KB):** `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", "Devanagari Sangam MN", Arial, sans-serif`. Android → Roboto + Noto Sans Devanagari; iOS → SF Pro + Kohinoor Devanagari; Windows → Segoe UI + Nirmala UI.
- **Display = self-hosted OFL subsets, ≤90 KB total (approved):** Newsreader 600 (~24 KB) + Noto Serif Devanagari 600 (~55 KB estimate), one weight each, `font-display: swap`, non-blocking, preload at most one file. Fallback order if cap/LCP at risk: drop Devanagari serif, then Latin serif (see §2.3). No remote fonts, no third-party font CDNs.
- **Scale (rem; 1 rem = 16 px):**

| Token | Mobile | ≥768 px | Leading Latin | Leading Devanagari | Use |
|---|---|---|---|---|---|
| display | 2 rem (32) | 2.75 rem (44) | 1.15 | 1.3 | Rare: re-check/empty notice, signature moment only |
| h1 | 1.75 rem (28) | 2.25 rem (36) | 1.2 | 1.4 | Page title (one per route) |
| h2 | 1.375 rem (22) | 1.625 rem (26) | 1.3 | 1.45 | Section heading |
| h3 | 1.125 rem (18) | 1.125 rem (18) | 1.35 | 1.5 | Step / field / scheme name |
| body-lg | 1.1875 rem (19) | 1.1875 rem (19) | 1.55 | 1.65 | Intro, reality check, fixed disclaimer |
| body | 1.0625 rem (17) | 1.0625 rem (17) | 1.55 | 1.75 | All prose, tips, catches |
| sm | 0.9375 rem (15) | 0.9375 rem (15) | 1.5 | 1.65 | Secondary labels, source date, tagline lockup |
| xs | 0.875 rem (14) | 0.875 rem (14) | 1.45 | 1.6 | Hard minimum: chips, metadata only — never body, fees, tips, catches or disclaimers |
| number | 1.5 rem (24) | 1.5 rem (24) | 1.2 | — | Fee amounts, cheque field numbers, dates (tabular) |

- Base text: **17 px Latin / 18 px Devanagari** (≥16 px per SPEC §9). **`:lang(hi)` overrides:** body 18 px, sm 16 px, xs 14 px; line-heights per table; `letter-spacing: 0`; weights 400–700 only; **never italicise Devanagari**; don't rely on uppercase for meaning; test conjuncts and matras at 200% zoom. `<html lang="en">` or `lang="hi"` per SPEC §9; wrap English form terms inside Hindi text with `lang="en"`.
- **Hindi drafts rule:** all Hindi strings in this file are **drafts**. No Hindi text ships until the fluent Hindi reviewer signs off (D1, G3); `[Real Name]` stays a placeholder until then.
- Long URLs (offline fallback): `overflow-wrap: anywhere` on the URL element only, in mono 14 px+; no justified text; avoid `ch`-only constraints for Hindi (use em/px measure).

### 4.4 Radius, elevation, touch
- Shared radius scale `0 / 2 / 4 / 8 / 12 / 16 / 999`; Margin maps it to `control` 12, `card` 16, `panel` 16, `tag` 8, `sheet-top` 24, `listen` 999 (see tokens).
- Elevation: `e0` border-only (default for every card, cheque, tip panel, scheme card), `e1` sticky header edge / open tip panel only, `e2` sheet only if a flow needs one. No backdrop-filter, no glass, no shadow on every card.
- Touch: **44 px minimum**, **48 px** for primary, Listen, steppers and filter chips, checkbox rows ≥56 px, hotspot hit area ≥44 px, gap ≥8 px, `touch-action: manipulation`, visible focus on every control (3 px ring, 2 px offset; two-tone on filled buttons).

### 4.5 Motion
- Durations 0 / 80 (press) / 120 (tick, snap) / 160 (state, chevron, underline) / 240 (highlighter, panel, banner) / 320 ms (sheet, max). Easing `cubic-bezier(0.2,0,0,1)` standard, `(0,0,0.2,1)` enter, `(0.4,0,1,1)` exit, linear only for audio progress.
- Content visible on first paint; **text renders before audio caching starts**. Animate transform/opacity only. No bounce, spring, parallax, carousel, auto-advance, autoplay, looping decoration or attention pulse. Selection, expansion and tick state are always readable without motion.
- `prefers-reduced-motion: reduce`: transitions/animations 0.01 ms, iteration 1, no transforms; opacity crossfade ≤100 ms allowed; audio progress updates without transition. Direction motifs become instant state swaps.

### 4.6 Z-index
`base 0 · sticky header 10 · sticky action bar 20 · banner 30 · scrim 35 · sheet 40 · toast 50 · skip link 60`. One banner at a time (update banner may sit under the offline banner; never stack three). Tip panels are in-flow, not overlays, so they never need a z-index.

### 4.7 Iconography rules
- Original inline SVG sprite, 24 px grid, **2 px** stroke round caps/joins, `currentColor`, sizes 16/20/24/32; sprite ≤12 KB gz. No icon fonts, no CDN, no emoji as UI icons.
- Base set (23): checklist, cheque, schemes, document, photocopy, photo, id-card (generic), rupee, calendar-check (checked date), clock, link, external-link, speaker (Listen), pause, stop, close, chevron-down, rotate-ccw (Reset ticks), info, cloud-off (offline), refresh (update), mail (corrections), check.
- **Not present in V1:** share, image export, download/save, install/add-to-home, search, account/user, menu, hand-stop red-flag tile. (No share, export, save or install features exist.)
- **Never draw:** government emblems, Ashoka Chakra or any spoked wheel, tricolour/flag, map outline, shield, seal, rosette, ribbon, "approved"/"verified" badge (verified state = calendar-check + date text), bank or scheme logos, Aadhaar logo/wordmark, real ID-card, real cheque or currency artwork. Each scheme is identified by its verified name in text only — no logos or stylised initials that could pass for an emblem.

### 4.8 Header, footer, language toggle, PWA manifest
- **Header (SPEC §5):** Samjho wordmark (Latin in English UI; समझो in Hindi UI) + Home / About links + language toggle **English / हिंदी**; working tagline **Samjho. Check. Then go.** where shown (Home/About; from the single brand config; provisional). No search, no account, no share, no install button, no hamburger menu, no extra nav. On 320 px the header wraps to two rows; language toggle is a labelled control (visible focus, 44 px target, keeps focus on toggle when used); changes `<html lang>`; persists only `samjho:lang`.
- **Footer:** "Independent guide. Not a government website." + About link. Corrections email and reviewer credits live on About only.
- **PWA (SPEC §8):** manifest `name` / `short_name` from the single brand config (`Samjho`), `display` "standalone", `start_url` "/", `lang`, icons 192/512 + maskable 512 (PNG from the SVG Cleared Tick mark; ≤25 KB total), `theme_color`/`background_color` = `#F7F5EF`. **No custom install prompt or card** — browser install UI only. 404 falls back to `/`.
- **Domain check:** owner-provided (D3); must not contain "aadhaar", "gov", "official" or "india-gov". Basic trademark/domain/name check before final assets.

### 4.9 Fixed V1 strings (SPEC v3 + §0.5) + draft Hindi for the reviewer

English strings below are the SPEC copy and must not be reworded. Where the app name appears in a template (`{appName}`), it is interpolated from the single brand config. Hindi is a **draft for the fluent Hindi reviewer (D1)** — **no Hindi ships until the reviewer signs off**. Placeholders `[Real Name]` / `[your-real-email]` are content, not design.

| String | English (SPEC v3) | हिंदी (draft — pending reviewer sign-off) |
|---|---|---|
| Trust line (Home + footer) | Independent guide. Not a government website. | स्वतंत्र गाइड। यह सरकारी वेबसाइट नहीं है। |
| Outbound link surrounding text | You are leaving {appName} — an official portal opens in a new tab. | आप {appName} से बाहर जा रहे हैं — आधिकारिक पोर्टल नए टैब में खुलेगा। |
| External link note | opens the official portal in a new tab | आधिकारिक पोर्टल नए टैब में खुलता है |
| Offline banner (small, non-blocking) | Offline — showing your saved copy. | ऑफ़लाइन — आपकी सेव कॉपी दिख रही है। |
| Update banner | A new version is available — Refresh | नया वर्ज़न तैयार है — रिफ़्रेश करें |
| Outbound link, offline | You're offline — this link needs internet | आप ऑफ़लाइन हैं — यह लिंक इंटरनेट माँगता है |
| Cheque audio offline | Audio isn't saved offline — reconnect and open this page | ऑडियो ऑफ़लाइन सेव नहीं है — इंटरनेट चालू करके यह पेज दोबारा खोलें |
| Re-checked / hidden notice | Some details are being re-checked, so they are hidden until verified. Check the official source or come back later. | कुछ जानकारी दोबारा जाँची जा रही है, इसलिए वह तब तक छिपी है जब तक जाँच न हो जाए। आधिकारिक स्रोत देखें या बाद में दोबारा आएँ। |
| Cheque sample label (real text) | Sample — not a real cheque | नमूना — असली चेक नहीं |
| Cheque disclaimer | This is a drawing to learn from. It is not a real cheque or a bank's form. Layout varies by bank. | यह सीखने के लिए बनाया गया चित्र है। यह असली चेक या बैंक का फ़ॉर्म नहीं है। हर बैंक का लेआउट अलग होता है। |
| Scheme disclaimer (always visible before results) | This only checks age, gender and status. It does not check income, category, course, institution, state or dates. It is not an eligibility decision — open the official link. | यह सिर्फ़ उम्र, लिंग और स्टेटस जाँचता है। यह आय, कैटेगरी, कोर्स, संस्थान, राज्य या तारीख़ें नहीं जाँचता। यह एलिजिबिलिटी का फ़ैसला नहीं है — आधिकारिक लिंक खोलें। |
| Scheme groups | May fit your answers · Check the rules · Doesn't look like it fits | आपके जवाबों से मेल खा सकता है · नियम जाँचें · शायद मेल नहीं खाता |
| Show all schemes | Show all schemes | सभी योजनाएँ दिखाएँ |
| Filter optional note | All questions are optional. | सभी सवाल ऐच्छिक हैं। |
| Sources footer | Checked [date] from N official sources | [तारीख़] को N आधिकारिक स्रोतों से जाँचा गया |
| Selected / Close / Reset ticks / Ticks cleared | Selected / Close / Reset ticks / Ticks cleared | चुना गया / बंद करें / टिक रीसेट करें / टिक हट गए |
| Listen (visible) / Pause / Stop | Listen / Pause / Stop | सुनें / रोकें / बंद करें |

Tone rules for V1 (SPEC §7.5 + §9): short sentences; spoken words; English official/form terms kept in English inside Hindi text (with `lang="en"`); no slang that ages; no fear-mongering; no "guaranteed / approved / you qualify / eligible" as a verdict in filter UI or headings; no "best bank/scheme"; no "official Samjho"; estimates labelled as estimates; counts come from verified data, never hard-coded in copy.

### 4.10 Component visual guidance for the five routes (Margin)

Component-level rules only — placement, order of screens and interaction flows belong to UI/UX (`docs/FLOWS.md`).

**Home (`/`)**
- One-line what-this-is, language toggle (header), the available feature cards (Checklist, Cheque walkthrough, Scheme Decoder) each with one-line description, About link and the trust line.
- The cards are **not three identical boxes**: Margin notebook entries with margin numerals **01 / 02 / 03**, each with its own feature pictogram and a one-line "what you get" (e.g., "What to carry, what it costs, what to watch for" · "Tap any field to see what goes there; listen in English or Hinglish" · "Verified schemes, with the catch on every card" — no hard-coded counts). Cards are flat white, 16 px radius, 1 px border, hairline rule between entries, no shadow; a small highlighter mark may accent the numeral, never a whole-card colour block.
- Working tagline **Samjho. Check. Then go.** may sit near the intro (English UI only); in Hindi UI the tagline slot is empty until the reviewer signs a Hindi tagline.
- A card renders only when its feature is complete/available at build or runtime (§6.4). At launch all three. **No "coming soon" card, no disabled card, no install prompt.**

**Checklist (`/checklist`) — text only, no audio, no share/export**
- **Reality check:** short intro block (who it is for; usually one visit — labelled estimate). Body-lg; not a marketing hero.
- **Steps:** six to eight numbered notebook entries in three visual phase groups — "Before you go", "At the bank", "After you leave". Each step: big margin numeral in tabular numerals + short title + body ≤60 words, hairline separators, no cards inside cards. No Listen control, no glossary chips, no form-field walkthrough.
- **Bag Check (KYC):** three groups ("Must carry", "Carry if you have it", "Photos") — each a real `<fieldset>`/`<legend>`. Rows are full-label hit areas (≥56 px) with a native 24 px checkbox (44 px target via label) + item label + a **type tag** pill (8 px radius): original / self-attested / photocopy / photo / optional. Tags use icon + word (never colour alone), soft-tint surface; "Must carry" rows get a 2 px ink border/weight; optional rows are lighter in weight but still ≥14 px text with full contrast. Ticked row: checkbox gets the highlighter fill + tick (`--fp-highlight` with `--fp-on-highlight`), optional subtle row tint; no strikethrough of document names.
- Local-only note next to the ticks/reset: ticks stay on this device; on a shared phone, reset when done. **Reset ticks** button (neutral text/outline, ≥44 px) clears them; polite live message "Ticks cleared". No save-to-account, no share, no "packed %" pressure or confetti.
- **Official fees (2–4 rows):** real `<table>` with caption and headers (Fee | What to know | Source | Checked) — on narrow screens rows stack into labelled definition rows; hairline rules only. Amount in `number` style, tabular; kind marker as text ("Free", "Official fee", "Official amount varies", "Not an official fee"); source link with external-link icon + destination domain in the text; checked date shown per row or in the column. No unverified row, no placeholder row.
- **Scam and OTP red flags (3–5):** a **plain text list** — no icons, no image tiles, no red cards (SPEC §9). Ink-first text; each item in the pattern "If anyone asks you to…" (semibold lead-in) followed by what to do; a 3 px danger left rule marks the list, never colour alone. **"If it goes wrong"** follows as a short block with the verified complaint links (bank grievance + cyber-fraud 1930 / cybercrime.gov.in as verified): real links, external-link marker, new-tab note with the leaving notice.
- **Sources footer:** "Checked [date] from N official sources" + list/disclosure of sources with per-item checked dates. External-link rules apply.

**Cheque (`/cheque`) — only feature with audio; no inputs**
- **Drawing:** original blank cheque SVG, inline or same-origin, schematic typical-Indian layout, in Margin ink line-work; **clearly marked SAMPLE** — the real-DOM text **"Sample — not a real cheque"** sits beside/over the drawing (a labelled highlighter chip/strip), plus a visible "SAMPLE" mark across the drawing (SVG text, `aria-hidden`). **No real bank name, logo, account details, customer name, signature or security-feature mimicry**; obviously fictional pre-printed numbers only; drawn blank (no filled payee/amount); signature line blank. One image with an accessible name and short description; hotspots are overlays (pointer/touch only, `aria-hidden`, not focusable, ≥44 px hit area). Page disclaimer (§4.9) sits next to the drawing. The drawing is line-work, not a scan or photo.
- **Field list:** below the drawing, in reading order, real `<button>`s (≥48 px, full-width notebook rows with margin numeral), one per verified field. Each shows field number + name + chevron/plus state; `aria-expanded` and `aria-controls` point at the tip panel. Selected button gets a highlighter underline/fill + **visible "Selected" text marker** (never colour/outline alone). Unverified/expired fields have no button and no hotspot (no placeholder).
- **Tip panel:** margin-note card in DOM order after the list, one at a time; heading = field name (`aria-labelledby`); body = full tip text (the transcript, always visible) + a **"Common mistake"** line (labelled, highlighter band) ; actions = **Listen** (current UI language, pill) and **Close** (Close or Escape returns focus to the same field button). No focus trap, no auto-scroll that loses reading position; opening announced politely ("Tip opened: [field name]"). On desktop the panel may sit in-flow beside the list if UI/UX chooses — in the DOM it still follows the list. Never covers the drawing's "Sample" label or the tip text.
- **Sources footer:** "Checked [date] from N official sources" with the source list and per-item checked dates, same rules as the checklist footer.
- **Hotspot/selection states:** idle (faint dashed field affordance that appears only on pointer devices; the drawing must still read as a blank cheque); hover/focus on the list button (outline); selected (highlighter band on the drawing's field label + 2 px outline + matching list row underline + "Selected"). Hit areas never overlap ambiguously; tapping another hotspot switches the open tip and stops any playing clip.

**Listen / audio states on `/cheque` (SPEC §4.4)**
- One Listen control per open tip; 48 px min height; pill (999 px); icon + visible label + duration (`Listen · 0:38`; `Pause · 0:12`; `Listen again`). Accessible name includes action and language: "Listen to tip — English" / "Listen to tip — Hinglish" (Hindi UI draft: "टिप सुनें — English/Hinglish", pending reviewer). Audio language follows the UI toggle; switching language updates tip text and audio language and stops playback.
- States: idle → loading (audio may still be caching after a `/cheque` visit; tip text readable; small static "Loading audio…" if it takes >300 ms) → playing (Pause + 2 px progress bar + elapsed/total; no waveform animation) → paused → finished ("Listen again") → **not saved offline** ("Audio isn't saved offline — reconnect and open this page", inline notice; text remains) → **failed** (plain retry line; text remains). Never autoplay; one clip at a time; playback stops when the tip closes, another field opens, or the language/locale changes.
- **D5 text-only fallback** (only on explicit written owner sign-off): all Listen controls and audio states are removed entirely — no disabled buttons, no placeholders, no "coming soon". No other route ever shows a Listen control.

**Scheme Decoder (`/schemes`) — memory-only, no audio, no per-scheme routes**
- **Filter block:** three optional questions in `<fieldset>`/`<legend>` groups; a visible "All questions are optional." note.
  - *Age:* optional minus/plus stepper (48 px buttons) around a tabular readout, bounds 13–35, disabled states at bounds; unset state reads clearly (e.g., "Any age") and can be cleared.
  - *Gender:* single-choice native radios styled as 44 px rounded chips (8–12 px radius, soft tint) — Female / Male / Other / Skip.
  - *Status:* single-choice radios as 44 px chips — Student / Looking for an internship or first job / Working (gig, daily wage, unorganised or self-employed) / Skip. Long labels wrap inside the chip; chips stack below 480 px.
  - Chip selected state = highlighter fill or outlined + filled radio + bolder label (never colour alone); focus ring visible on the native control; no typing anywhere; answers never touch URL/storage/network.
- **Fixed disclaimer:** the exact §4.9 wording, body size, always visible **before** results, non-dismissible, styled as a calm highlighted note paragraph (not a warning triangle or fine-print footnote). Never shortened, never hidden behind "i".
- **Result groups:** with no answers, one ungrouped list shows all verified cards. Once an answer is given, three headed groups: **"May fit your answers"** → **"Check the rules"** → **"Doesn't look like it fits"**. Only "Doesn't look like it fits" is collapsed by default, behind a real button **"Show all schemes"** (`aria-expanded`); cards are never removed from the DOM. Group headings show the count and stay visible; the live region announces the count and grouping (not the card text). "Check the rules" is the expected home for most cards — style it as normal, not as a failure state.
- **Scheme card (disclosure):** flat white editorial entry (16 px radius, 1 px border, hairline rules); summary (always visible) = verified scheme name (full official name as verified, wraps, no acronym-only logo) + **Who it helps** line + **The catch** always visible with a text label ("The catch") on a labelled `warning-bg` tinted strip — in every group, including "Doesn't look like it fits" when revealed. Expanded = **Actual benefit** block + verified official source link (external-link icon + destination domain + "opens the official portal in a new tab" and the leaving notice; opens in new tab, `rel="noopener noreferrer"`) + **Checked [date]** (calendar-check + date). Chevron rotates on open (160 ms) with a 160 ms underline draw; summary is a real `<summary>`/button.
- **No logos, no amounts or rules invented here, no "eligible/qualifies" badge, no per-scheme route, no saved/alerts.** Offline link tap: inline notice "You're offline — this link needs internet" + the URL as selectable mono text; announced politely. If a card expires at runtime it disappears; if fewer than 3 remain, the route and Home card disappear and a direct URL shows the neutral re-check notice. UI copy never names a scheme count.

**About (`/about`) and global states**
- **About:** plain document layout, no cards for its own sake: what Samjho (समझो) is and is not (trust line); who runs it (Dhairya Pratap Solanki, with the Hindi reviewer `[Real Name]` once filled); how verification works + the hide rule in plain language (never the word "UNVERIFIED"); corrections contact (mono email link with mail icon; a caution not to send ID/OTP details); licences/credits (SVG drawing, audio model/voice, fonts, TTS licence); privacy summary (two local keys only; cookieless page views; no accounts); under-18 note; the working tagline where the lockup appears. No forms, no inputs.
- **Offline banner:** small non-blocking bar (not a modal, not full-screen), `warning-bg` + cloud-off + exact copy; sits below the header; content remains fully usable from cache. No "Save for offline" control — all text is precached on first load; audio is precached when `/cheque` opens online.
- **Update banner:** "A new version is available — Refresh" with a real 44 px Refresh button (`primary`); never auto-reloads; may coexist with offline but sits below it. No toast-only announcement.
- **Re-checked / hidden notice (direct URL, or 404 → `/`):** calm centred block using `display` style sparingly, fixed §4.9 copy + Home link; no stale facts, no item counts, no placeholder. Never shows "UNVERIFIED".
- **Transient confirmations:** short inline polite live-region text beside the control (e.g., "Ticks cleared"), no confetti, no toast required; if a toast is used, 4 s max, dismissible, never the only signal.
- **Language toggle:** segmented text control "English / हिंदी", selected state = weight + underline/fill + `aria-pressed`/radio semantics per UI/UX; persists only `samjho:lang`; changes `<html lang>`; swaps wordmark Latin ↔ समझो; tagline slot empties in Hindi UI until a Hindi tagline is approved; audio language follows on `/cheque`.

### 4.11 Audio / Listen (summary)
- **Only on `/cheque`.** 8 (or 6 under P1) fields × 2 tracks (English, natural Hinglish); ≤3 MB total; mono 32–48 kbps MP3/AAC; precached in the background when `/cheque` is opened online; never downloaded on Home.
- Never autoplay; visible tip text is always the transcript; Listen absent where audio isn't allowed (checklist, schemes) and removed entirely under a written D5 fallback. One clip at a time; keyboard operable with visible pause/stop and accessible label including language; polite announcements for loading/failure/unsaved-offline. Audio is never the only way to get any information. Audio script/QA rules and the Hinglish reviewer sign-off belong to the content pipeline (SPEC §4.4).

### 4.12 Offline, update and hidden behaviour (summary)
- First online load precaches the shell for all five routes, CSS/JS/icons, verified content JSON and the cheque SVG (text first, no audio). A `/cheque` visit precaches the clips. Only verified, in-date items enter the bundle; runtime date checks still hide expired items (hide, never warn).
- Offline: Home, About, language switch, checklist + ticks/reset, cheque SVG + tips (+ Listen if cached), scheme cards + filter/groups + language all work from cache; outbound links show the offline message + selectable URL; analytics skipped, nothing queued.
- Update: new service worker waits; banner appears; accepting activates, clears old caches, reloads. No silent reload, no background sync.
- Storage eviction: text re-caches on next online load; missing audio shows the audio-offline message; missing content needs one online open. No offline promise beyond the saved copy.

### 4.13 Assets & licences
- **Fonts:** system fonts (device-licensed, not redistributed) + OFL 1.1 self-hosted subsets (Newsreader, Noto Serif Devanagari), total ≤90 KB woff2; OFL text in repo; fonts credited in About. No remote fonts.
- **Icons, cheque SVG, diagrams, Cleared Tick mark, wordmark art/icon source:** original, drawn in-repo as SVG, project-owned/CC0; no tracing of a real cheque, ID card, bank stationery or government emblem; no third-party icon pack in V1.
- **Illustrations:** the blank-cheque SVG is the only illustration (clearly marked SAMPLE); no photographs, no stock images, no real form/cheque scans, no AI-generated document imagery, no bank/scheme logos, no currency art.
- **Audio (D5):** Kokoro-82M (Apache-2.0) or self-recorded; model/voice, licence and QA initials in `content/audio/manifest.json`; credited in About; no cloned or celebrity voices.
- **Emoji:** none as UI icons; no flags.

### 4.14 Do / Don't

| Do | Don't |
|---|---|
| Use **Samjho / समझो** and the working tagline **Samjho. Check. Then go.** from the single brand config (header, manifest, metadata, About) | Scatter app-name or tagline literals in components/HTML/manifest; use any other working name |
| Mark the name, tagline, wordmark and icons as provisional pending the owner's name/trademark check | Treat the brand as final before the owner's availability/trademark check |
| Keep "Independent guide. Not a government website." on Home and footer | Use emblems, tricolour, flag, chakra/wheel, shield, seal, "official website/app", "सरकारी" badges, bank or scheme logos |
| Use "official source/portal" only for the linked government/bank page, with domain + leaving notice + new-tab note | Call Samjho "official", or imply affiliation with a bank, scheme or government body |
| Let unverified/expired items be absent; show the fixed re-check notice on direct URLs | Show "UNVERIFIED", greyed rows, placeholder cards, "coming soon", or counts like "5 schemes"/"8 fields" in UI copy |
| Render only verified records; keep feature cards/routes conditional on floors | Add any data path that can render an unverified field, tip, fee or scheme |
| Plain text list for red flags; icon + word + shape for tags and states | Icon-tile red flags, red scare cards, or colour-only meaning |
| Put the catch on every scheme card, visible in every group; fixed disclaimer before results | Hide the catch behind "details", shorten the disclaimer, add "eligible/qualifies" badges or verdicts |
| Mark the cheque clearly **SAMPLE** ("Sample — not a real cheque" as real text + visible SAMPLE mark), blank and schematic, with no bank name/logo/account details/customer name/signature/security mimicry | Scans, traced cheques, real bank details, realistic signatures/numbers, security-feature mimicry, or drawing it without the SAMPLE label |
| Mark the selected cheque field with outline + visible "Selected" text; keep hotspots pointer-only and `aria-hidden` | Put hotspots in the tab order, rely on hover, autoplay audio, or hide the tip text behind audio |
| Ship light only; declare `color-scheme: light`; keep dark tokens reserved and unwired | Wire dark mode, `prefers-color-scheme` switching, a theme toggle, or a dark theme_color |
| Keep self-hosted fonts ≤90 KB total with system fallbacks; display faces at headings only | Remote fonts, font CDNs, blocking font loads, exceeding 90 KB, or making body text serif |
| Write short, plain, spoken sentences; sentence case; English form terms kept in English inside Hindi | Slang that ages, fear-mongering, lecturing, "simply/just", urgency, fake countdowns, streaks, confetti |
| No inputs anywhere: native checkboxes, radios, buttons, details/summary; memory-only filter answers; local keys `samjho:lang` + `samjho:checklist-ticks` only | Search box, text/ID inputs, uploads, share buttons, image export, install prompts, saving filter answers to URL/storage/cookies, analytics events |
| Keep all Hindi drafts unshipped until the fluent Hindi reviewer signs off; never invent a Hindi tagline | Shipping machine-translated Hindi, an invented Hindi tagline, or unreviewed Hindi strings |
| Flat CSS, two small non-blocking display fonts, system body/Devanagari, one original SVG sprite | Rasters, stock photos, purple gradient "AI" look, glassmorphism, backdrop-filter, icon fonts, emoji icons |

---

## 5. Open questions, placeholders & owner follow-ups

Design direction and the §0.5 owner decisions are closed. Remaining open items are owner/content/ops follow-ups, not design blockers for UI/UX:

1. **Name availability + trademark check (owner):** Samjho / समझो, the tagline "Samjho. Check. Then go." and the domain are provisional. Owner to confirm availability/trademark and that the domain contains no "aadhaar", "gov", "official" or "india-gov" before final assets/launch. A rename edits the single brand config + wordmark rendering only (§3.8).
2. **Hindi tagline slot:** `taglineHindi` is `null`. No Hindi tagline translation is invented; it stays an empty slot until the fluent Hindi reviewer signs one off (or the owner confirms the tagline stays English-only).
3. **Hindi reviewer name (`[Real Name]`):** still a placeholder (D1, Q4; target 31 Dec 2026). All Hindi strings in §2.7 and §4.9 are drafts and **no Hindi ships until the reviewer signs off** (G3).
4. **Report email (`[your-real-email]`):** still a placeholder (D3, Q4; target 2 Jan 2027) — content for About, not design.
5. **Font subset verification at build:** the ~79 KB estimate (Newsreader ~24 KB + Noto Serif Devanagari ~55 KB) must be measured against the **90 KB total cap** and the lab LCP ≤2.5 s target; if exceeded, apply the documented fallback order (§2.3) without redesign.
6. **P1/P2 contingency:** UI copy and drawing labels never hard-code field or scheme counts (and the SAMPLE label never states a count), so a P1 8→6 field trim or scheme-card change needs no copy or design change. Confirm content team follows the same rule.
7. **Signature moment scope:** the annotated-cheque moment is an on-screen state only. There is no share button and no image export in V1 (SPEC §0.5); word-of-mouth screenshots only.

---

## Appendix A — Not selected / archived alternatives (record only — do not implement)

A · Parchi and C · Waymark were considered in the earlier proposal round and **were not selected**. They are archived here for history only, are not open options, and are not emitted in `tokens.css`; their palettes remain in `tokens.json → archivedDirections`. The old working name and old taglines are retired and must not appear in the product.

- **A · Parchi (the counter slip) — ARCHIVED.** Warm cream paper (`#FBF5E6`), slip-and-stamp visual language, ink blue `#1F4E8C` + stamp red `#A63228`, mono numerals, display Archivo Narrow 700 (~18 KB), radius 4/4/8. Signature idea was a specimen-slip cheque moment. Not selected: more "shop/receipt-like" than the calm explainer tone; receipt/stamp motifs sit closer to official-looking stationery.
- **C · Waymark (the counter sign) — ARCHIVED.** Flat wayfinding blocks (`#F2F5F4`), petrol `#0B5C6B` + fill-only signal yellow `#FFB703`, display Archivo 800 (~20 KB), radius 4, 2 px rules. Signature idea was a yellow-filled field with a big numeral tag. Not selected: strongest at-a-glance scan, but bolder and closer to "official signage" than the chosen notebook voice; heavier pictogram language than the notebook system needs.

**Do not** resurrect these as theme options, `data-dir` switches or user-facing themes. V1 ships Direction B · Margin only.

---

## Appendix B — Change log

- **29 Dec 2026 (this pass):** Direction B · Margin chosen and finalised for UI/UX; rebranded to **Samjho** (समझो) with working tagline **Samjho. Check. Then go.**; single brand config added (`tokens.json → brand`); wordmark/wordmark lockup, Cleared Tick, clearspace/min-size and PWA/favicon icon guidance added; tagline Hindi slot left null (awaits fluent Hindi reviewer); dark palettes kept reserved and unwired; fonts plan (~79 KB, 90 KB cap, fallback) approved; counts rule, no-share/no-export rule, cheque SAMPLE rule and Hindi-reviewer gate restated; A · Parchi and C · Waymark moved to archived appendix; Margin is the `:root` default in `tokens.css`.
- **29 Dec 2026 (earlier proposal pass):** reconciled to SPEC v3 (3 features + 2 support pages; Later cuts; audio only on `/cheque`; hidden-means-absent; budgets).
