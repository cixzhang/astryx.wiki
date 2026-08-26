# PR #5543 round 2 — responsive-tier evidence

Minimal evidence at exact head `f3e521e068f597e80222a94dac949c00cc0445f0`: one boundary pair and one explicit-pin/control pair. No extra gallery.

## Files

| Pair | First frame | Second frame | Sensor receipts | Exact arm diff |
|---|---|---|---|---|
| Width boundary | [`boundary-756.png`](boundary-756.png) | [`boundary-757.png`](boundary-757.png) | [`756`](boundary-756.sensors.json) · [`757`](boundary-757.sensors.json) | [`boundary-756-to-757.diff`](boundary-756-to-757.diff) |
| Equal-value pin | [`pin-600.png`](pin-600.png) | [`pin-800.png`](pin-800.png) | [`600`](pin-600.sensors.json) · [`800`](pin-800.sensors.json) | [`pin-600-to-800.diff`](pin-600-to-800.diff) |

## Receipt parity

| Sensor | Boundary 756 | Boundary 757 | Pin 600 | Pin 800 |
|---|---|---|---|---|
| Build | `f3e521e068f597e80222a94dac949c00cc0445f0` | same | same | same |
| Route | `boundary.html` | same | `pin.html` | same |
| Theme | `tiered` | same | `pin-differs` | same |
| Mode / direction | light / LTR | same | light / LTR | same |
| Viewport / DPR | 756×300 @1 | 757×300 @1 | 600×220 @1 | 800×220 @1 |
| Media | forced-colors off; reduced-motion off; fine pointer; hover | same | same | same |
| Targets | 1 | 1 | 2 | 2 |
| State | accent `rgb(255, 0, 0)` | accent `rgb(0, 160, 0)` | distinct pin 32px; equal-value pin 16px; pin kept false | distinct pin 32px; equal-value pin 14px; pin kept true |
| Geometry | visible; in viewport; 708×142 | visible; in viewport; 709×142 | visible; in viewport; 234×83.1875 | visible; in viewport; 334×41.59375 |
| Settled / errors | fonts loaded; 0 animations; no page error | same | same | same |
| Image SHA-256 | `24292618…` | `e89b5a67…` | `e5180268…` | `cd4cd22d…` |

The expected sensor values were authored before capture. The published JSON preserves every expected and observed sensor value. Only local filesystem fields (`build.root`, route paths, and `image.path`) were rewritten to portable commit/relative-path values.

## Exact arm deltas

Both comparisons use the same exact code at the same exact head; viewport is the only changed variable. Therefore both inspected arm diffs are exactly empty:

- [`boundary-756-to-757.diff`](boundary-756-to-757.diff) — SHA-256 `e3b0c442…`
- [`pin-600-to-800.diff`](pin-600-to-800.diff) — SHA-256 `e3b0c442…`

## Result

- The partition changes exactly between 756px and 757px.
- At 600px, the explicit pin equal to the generated 14px value is regenerated to 16px, while a distinct 2rem pin remains 32px.
- At the 800px control, both pins hold: 14px and 32px.
