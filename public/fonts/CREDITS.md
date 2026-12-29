# Self-hosted fonts

Both display faces are self-hosted under the SIL Open Font License 1.1. No remote font CDN is used.

| File | Family / weight | Source | Bytes | Licence |
|---|---|---|---|---|
| `newsreader-600-latin.woff2` | Newsreader 600, Latin subset (Latin, digits, punctuation) | `@fontsource/newsreader` 6.0.2 — Copyright 2020 The Newsreader Project Authors (http://github.com/productiontype/Newsreader) | 25,404 | OFL 1.1 — see `OFL-Newsreader.txt` |
| `noto-serif-devanagari-600-subset.woff2` | Noto Serif Devanagari 600, Devanagari subset | `@fontsource/noto-serif-devanagari` 6.0.0 — Copyright 2022 The Noto Project Authors (https://github.com/notofonts/devanagari) | 52,348 | OFL 1.1 — see `OFL-NotoSerifDevanagari.txt` |

Total woff2 bytes: **77,752** (under the 90 KB cap).

Usage: display headings only (`--fp-font-display`), `font-display: swap`, non-blocking; only the Latin Newsreader file is preloaded. Body and UI text use the system sans stack (`--fp-font-sans`).
