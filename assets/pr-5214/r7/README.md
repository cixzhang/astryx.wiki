# PR 5214 — round 7 visual evidence

Exact arms: reviewed head `42ae22fca045bef8627f833f78957a34967e0a6a`, current head `d673c7dcbcf7d73b665ba3b9fba5012ded5c2b9e`, and current main `a7ad8f982f9e6b2056db1bfbd9a37da9c6b83a60`.

`probe.cjs` captured the built Storybook stories in Chromium 149. Every full frame has a sanitized `.sensors.json` receipt beside it. The `sizing-*` and `label-*` diffs are the exact review-only story fixtures; they were identical in content on both arms and never committed to the product worktree.

The first attempt set animation time before pausing. Same-arm controls exposed phase drift, so those images were discarded. Final captures apply the identical rotation-only instrumentation on every arm (`animation: none; transform: rotate(0deg)`), record the identity transform as a state sensor, and reproduce exactly across launches (0 differing pixels for all four default and themed sizes).

## Pixel results

- Current head vs current main, default sizes: `0 / 196`, `0 / 400`, `0 / 576`, `0 / 1296` differing pixels.
- Reviewed head vs current, default sizes: `11`, `16`, `19`, `30` differing pixels, confined to the arc cap.
- Reviewed head vs current, themed sizes: `20`, `24`, `33`, `38` differing pixels, confined to the arc cap.
- One-pixel endpoint: `9 / 900` pixels changed at the cap; both arms remain `30×30`, radius `14`, stroke `1px`.
- Inline-size fixture: reviewed head `180×180`; current head `36×36`, with caller opacity and margin preserved.
- Label-wrapper seam: both arms `52×52`, radius `20`, stroke `6px`, accessible name `Fetching data`; only the intended cap raster changes.
