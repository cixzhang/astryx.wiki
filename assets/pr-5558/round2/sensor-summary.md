# PR 5558 Round 2 sensor summary

All frames were captured from current head `e116dacfb4f381e7985f6b8b83baad5a851c9d63` in Chromium.

| frame | story | theme/mode/dir | viewport/media | semantic state |
|---|---|---|---|---|
| `long-labels-story-current.png` | `core-badge--long-labels` | neutral / light / LTR | 520×420 @1, fine pointer, hover | actual PR story: two clipped long string labels have `title`; short label also has `title` |
| `recovery-matrix-desktop.png` | `core-badge-review-5558--recovery-matrix` | neutral / light / LTR | 520×560 @1, fine pointer, hover | string+number clipped labels have `title`; rich clipped label has none; all badges `tabIndex=-1` |
| `keyboard-after-tab.png` | same | neutral / light / LTR | 520×560 @1, fine pointer, hover | after Tab, focus remains on the document body; no badge receives focus |
| `touch-after-tap.png` | same | neutral / light / LTR | 520×560 @1, coarse pointer, no hover | tap leaves the same clipped pixels; no focusable/touch-visible recovery UI appears |

The review-only story source is `review-harness-story.tsx`; it is not part of the PR.
