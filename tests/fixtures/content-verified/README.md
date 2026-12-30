# Verified content fixtures — TEST ONLY, NEVER SHIP

These JSON files are synthetic, fully verified fixtures for unit tests and later
tasks (T-006/T-007 render guards and freshness selectors). They are deliberately
outside `content/`, `src/` and `public/` so they never enter the static build.

- Dates are deterministic for `--now=2026-12-30` (verified/reviewed before now, `recheckBy` in 2027).
- People and pages named "Fixture ... (test only)" are synthetic, not real reviewers or sources.
- Audio entries are backed by tiny synthetic MP3 clips in the sibling
  `tests/fixtures/public/audio/fixture-<field>-<lang>.mp3` files (256 bytes
  each: ID3v2 header + MPEG frame sync + `SAMJHO-FIXTURE-AUDIO-TEST-ONLY`
  sentinel). They are test-only; no real audio, and they must never be copied
  into repo `public/`, `content/`, `src/` or built `dist/`.
- Do not reference this directory from production code or copy these files into `content/`.
