# [PR #5547](https://github.com/facebook/astryx/pull/5547) evidence

Exact review head: `b962d810bdebad86f382853ced4bb2db7a820e08`
Exact parent: `58f95421362527e586c078b9377b1fcab2274910`

## Decisive visual pair

- `before__toast-shadow.png` + receipt: exact parent, `core-toast--default`, neutral/light/LTR, 900×520 @1.
- `after__toast-shadow.png` + receipt: exact head, same semantic state and sensors; only Build differs.
- `pixel-comparison.json`: 6,092 changed pixels; centerline below the card changes from white to the expected shadow falloff through row +14.
- `sensor-pair-check.log`: `MATCH_EXCEPT_BUILD_LABEL_IMAGE True`.

## Cross-engine and interaction checks

- `after__webkit-paint.json`: WebKit 26.5 reports `CSS.supports('overflow-clip-margin', '32px') === false`; all 15 sampled rows below the card stay white.
- `before__webkit-paint.json`: exact-parent control; the same rows are white.
- `before__exit-action.json`: Chromium exact parent; an out-of-clip Undo action does not hit and does not fire.
- `after__exit-action.json`: Chromium exact head; the same real pointer click hits Undo and fires while the inner clip is 2.73px tall and the toast is 23% opaque.
- `candidate__exit-action.json`: the inspected candidate arm resets the margin to 0 only while exiting; Undo no longer hits or fires.
- `candidate-pixel-comparison.json`: the candidate's resting frame is pixel-identical to the exact head (`0` pixels changed over threshold).

## Exact deltas

- `exact-pr.diff`: parent → reviewed head.
- `candidate-exit-clip.diff`: only the tested exit-state margin override.

## Reproduction

The three `pr5547-*.cjs` files are the exact probes. They use `captureWithSensors()` for the manual frames and fail closed on build, story, globals, mode, direction, viewport/media, semantic state, geometry, animation, and page errors.

```bash
SB_PORT=6254 ROOT=<worktree> EXPECT_SHA=<sha> ARM=before \
  EXPECT_OVERFLOW=hidden EXPECT_CLIP_MARGIN=0px EXPECT_MIN_HEIGHT=auto \
  OUT=<out> node pr5547-toast-shadow.cjs

ENGINE=webkit SB_PORT=6254 ROOT=<worktree> EXPECT_OVERFLOW=clip \
  EXPECT_CLIP_MARGIN=unsupported OUT=<out.json> node pr5547-toast-engine.cjs

ENGINE=chromium SB_PORT=6254 EXPECT_OVERFLOW=clip EXPECT_CLIP_MARGIN=32px \
  OUT=<out.json> node pr5547-toast-exit-action.cjs
```
