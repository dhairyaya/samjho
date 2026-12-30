# Fixture audio assets - TEST ONLY, NEVER SHIP

This directory is the synthetic static-asset root for the verified/mixed test
fixtures. `content-verified/audio/manifest.json` and
`content-mixed/audio/manifest.json` reference clips under `/audio/` here.

- Each `audio/fixture-<field>-<lang>.mp3` clip is 256 bytes: an ID3v2 header,
  an MPEG frame-sync header, zero padding, and the ASCII sentinel
  `SAMJHO-FIXTURE-AUDIO-TEST-ONLY`.
- The clips are test-only stubs used by release-mode validation and compiler
  tests. They are never real audio and must never be copied into `content/`,
  repo `public/`, `src/` or built `dist/`.
- Validation resolves this sibling `public/` directory as the default audio
  asset root for fixture content roots; tests may also pass an explicit
  `--public-root` / `--assets-root`.