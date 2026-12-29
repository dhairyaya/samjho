# Verified content fixtures — TEST ONLY, NEVER SHIP

These JSON files are synthetic, fully verified fixtures for unit tests and later
tasks (T-006/T-007 render guards and freshness selectors). They are deliberately
outside `content/`, `src/` and `public/` so they never enter the static build.

- Dates are deterministic for `--now=2026-12-30` (verified/reviewed before now, `recheckBy` in 2027).
- People and pages named "Fixture ... (test only)" are synthetic, not real reviewers or sources.
- Audio entries are metadata only; no audio clip files exist here.
- Do not reference this directory from production code or copy these files into `content/`.
