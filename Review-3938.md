# Review — PR #3938, `feat(tablist): add isFullBleed to bleed a tab bar to container edges`

LOOP VERSION: 1.4.0
AUDIT RUBRIC: 1.12
AUTHOR CAN PROCEED: yes

Author: jiunshinn · branch `feat/2622-tablist-bleed` · issue #2622

| Round | Head | Date | Outcome |
|---|---|---|---|
| 1 | `b765a250fe1` | 2026-08-24 | Changes requested — block-axis gating |
| 2 | `24893c04872` | 2026-08-26 | Changes requested — edge stops do not compensate |
| 2a | `24893c04872` | 2026-08-26 | **Correction** — asked for the wrong shape in round 2; see below |
| 3 | `8a18544aaed` | 2026-08-26 | Changes requested — geometry guard is not CI-enforced |

---

## Round 2

### What changed since round 1

Round 1 blocked on the block-axis gating: `:first-child`/`:last-child` matched the
strip's own parent rather than the padded container, so the rule meant to prevent
the strip being pulled up was what pulled it up 16px into the metadata row.

The author fixed it in `24893c04872` and fixed it correctly. `isFullBleed` is now
inline-only, the docblock says so and says why, and the template keeps its
block-axis dock with an honest comment explaining that no component prop can
reach the header's padding edge from inside `StackItem > HStack`. **That blocker
is resolved and is not re-raised.**

### What remains

The strip's box bleeds, but the first and last stops do not pad back in, so
their labels land 4px short of the container's content inset. Everything else
on the row — the metadata line above, the section heading below — sits on that
inset, so the tab labels are the only thing off it.

This is the second half of the prop's own promise. The docblock says the strip
extends "out to the container's content edges"; the box does, the content does
not.

### Measurement

Real `detail-page` template rendered by `apps/template-viewer` (which globs
`packages/cli/assets/templates/**` and renders `page.tsx` itself, with
`@astryxdesign/core` aliased to source). Not a repro story.

| arm | build | first tab label vs content inset | ghost centre / tab centre |
|---|---|---|---|
| A — main today | `58f95421362` | 0.00px | 133.98 / 133.48 (Δ 0.50) |
| **B — this branch** | `edbc7d8c8ce` | **−4.00px** | 133.98 / 133.48 (Δ 0.50) |
| D — + block-end rule as well | `b9e95feb00b` | 0.00px | 131.98 / 139.48 (Δ −7.50) |
| **D2 — + edge-stop compensation only** | `b747a345b03` | **0.00px** | **133.98 / 133.48 (Δ 0.50)** |

![B vs D2](assets/pr-3938/compare-b-d2.png)

D2 is the shape to ask for. D is recorded because it is the trap: adding a
block-end cancel *as well* double-docks against the template's own
`marginBottom: -16`, pushing the strip 9px below the divider and the tab centre
6px down. The inline-only version leaves the block axis bit-identical to main.

An earlier arm that deleted the whole `tabsRow` object and flipped
`vAlign="center"` to `"end"` lifted the header's ghost panel-toggle 14px out of
the row (ghost centre 119.98 vs tab centre 133.48). That regression is
attributable to the block-axis deletion, **not** to `isFullBleed`; it is the
reason the template's block margins should stay until a `LayoutHeader` docking
slot exists.

### Receipts

All four frames carry `<shot>.sensors.json`. Identical on every sensor except
Build:

```
route=/packages/cli/assets/templates/pages/detail-page
theme=neutral · mode=light dark · dir=ltr · 1440x1000@3
media: forcedColors=false reducedMotion=false coarsePointer=false hover=true
targets=1 · state={tabs:4, active:"Details", ghost:"present"}
fonts=loaded · runningAnimations=0 · pageErrors=none
```

Builds: A `58f95421362` · B `edbc7d8c8ce` · D `b9e95feb00b` · D2 `b747a345b03`.
Surface luminance reads `unknown` on all four — the header paints no background,
so `expected.surfaceClass` was omitted rather than loosened.

Frames and raw receipts: [`assets/pr-3938/armd/`](assets/pr-3938/armd/).

**Arm isolation.** A receipt proves a frame is of the surface and conditions it
claims; it does not prove the build is the change it claims. Arms D and D2 were
hand-built, so the exact diffs are recorded beside the frames:
[`A-to-B.diff`](assets/pr-3938/armd/A-to-B.diff),
[`B-to-D2.diff`](assets/pr-3938/armd/B-to-D2.diff),
[`D2-to-D.diff`](assets/pr-3938/armd/D2-to-D.diff).

B→D2 is functionally three things and nothing else: `TabList` publishes
`--_tab-edge-inset-{start,end}` from the container padding, clamped
`max(…, --spacing-2)`; `Tab` and `TabMenu` consume them at `:first-child` /
`:last-child`. The rest of that diff is comment churn from the two arms having
been cut from different bases — inert, and inspected to confirm it.

D2→D adds exactly one rule, `fullBleedBlockEnd`. That is the whole cost of the
6px push in arm D.
Round-1 evidence set (33 frames, isolated repros and full pages):
[`assets/pr-3938/`](assets/pr-3938/).

RTL measured identically to LTR in every arm.

### Tests

The three added tests assert `className` contains the string `fullBleed`. StyleX
emits that class from the object's key, so all three pass against an empty style
object — they cannot fail for the reason they exist. The third is weaker still:
it asserts only that the class *count* grew.

This is inherited, not invented: `Divider`'s `isFullBleed` test says so in its own
comment (`// we verify component renders without error`). Worth not copying
forward.

jsdom has no layout, so the geometry belongs in a browser test: set
`--container-padding-inline-start` on a wrapper, assert the strip's box escapes it
and the first stop's label lands back on it.

### Also noted

- Dropping `marginInline: -12` moves the ghost panel-toggle inline as well:
  `ghost_box_end_inset` −12 → 0. It now lands on the content inset like
  everything else. An improvement, but a visible change to that button, and it
  should be called out rather than discovered.
- The template moved on main: `packages/cli/templates/` →
  `packages/cli/assets/templates/`. The branch is ~904 commits behind, so the
  rebase will not apply cleanly here.
- Unrelated formatting churn in the template diff (`Icon`, `MetadataListItem`,
  `Collapsible` re-wrapped). Harmless, but it is noise in a review.
- Not this PR's: `TabList` renders no `tablist`/`tab` roles at all — plain `nav`
  plus buttons. Separate issue.

### Ask

1. Keep the prop and the name. Both are right.
2. Add the edge-stop compensation, inline only — the first and last stops pad
   back in by the amount the box bled out, clamped so a stop never insets less
   than its normal padding. This is three files, not one: `TabList` publishes
   the amount, and **both** `Tab` and `TabMenu` consume it. In this template the
   last stop is the `TabMenu` ("More ⌄"), so the end edge does not move without
   it.
3. Do **not** add a block-end rule. Arm D shows what it costs.
4. Leave `marginBottom: -16` / `marginTop: 12` and `vAlign="center"` in the
   template exactly as they are now.
5. Replace the three class-name tests with browser geometry assertions.
6. Rebase.

---

## Round 2a — correction

Round 2 asked for the wrong shape. The diagnosis holds (the branch is a 4px
regression against main); the remedy does not. **Arm E supersedes D2 as the ask.**

### Arm E

One rule, one file. `TabList` keeps the negative margins on the `nav` and pads
the **strip** back in by whatever the bleed exceeds a stop's own inline padding:

```ts
const STOP_INLINE_PADDING = spacingVars['--spacing-3'];
const EDGE_PAD_START = `max(var(--container-padding-inline-start, 0px) - ${STOP_INLINE_PADDING}, 0px)`;
const EDGE_PAD_END   = `max(var(--container-padding-inline-end,   0px) - ${STOP_INLINE_PADDING}, 0px)`;
```

`Tab` and `TabMenu` are untouched. No private var protocol, no child selectors.
Built as `0584db591b2` on `vis-3938-e`; diffs
[`main-to-E-core.diff`](assets/pr-3938/armd/main-to-E-core.diff),
[`D2-to-E.diff`](assets/pr-3938/armd/D2-to-E.diff).

### Why D2 was wrong

Measured across 13 rigs per arm
([`matrix-D2.json`](assets/pr-3938/armd/matrix-D2.json),
[`matrix-E.json`](assets/pr-3938/armd/matrix-E.json)):

1. **D2's `TabMenu` rule never fires.** `TabMenu` returns a fragment — the
   trigger `<button>` plus the popover's `<template>` and a zero-size `<div>`,
   all strip siblings — so the trigger is never `:last-child`. In
   `layout="fill"` D2's chevron lands **4px outside** the inset: the exact
   regression this PR exists to fix, at the other edge. E lands 0.00 and needs
   no `TabMenu` change.
2. **Widens stops that are not at an edge.** `:last-child` fires on the last
   Tab even in `hug`, where it is nowhere near the end — a 4px-wider hover pill
   on one tab for no reason. Single-tab strips get both rules and grow 8px.
3. **Regresses `padding={0}`.** The property is published as `0px`, so
   `max(0px, --spacing-2)` resolves to 8px and the first stop's padding
   *shrinks* 12 → 8, in a container with no padding to bleed. E is a no-op there.

At rest on this template E and D2 are **pixel-identical** (0 differing pixels);
the only on-screen difference is a 13px band at the first hover pill, where E
matches main's −12 and D2 sits at −16.

### What E costs

- **Container padding below 12px** (`padding={2}` → 8px): E's label lands 4px
  *inside* the inset; D2 is exact. Structural — the strip can add padding, never
  remove it. Main has the same flaw today (its hardcoded `-12` over-bleeds an
  8px container), so E is no worse than the status quo, and D2 is strictly
  better on this one axis.
- **A restated constant.** E duplicates `--spacing-3` in `TabList` to subtract
  the stop's own padding; the import would be circular. If a stop's inline
  padding changes, edge alignment drifts silently. Wants a unit test.
- `layout="fill"` distributable area is 8px narrower (~1.3px per stop). Not
  visible.

Everything else measured the same in both: RTL, unpadded containers, scrolling
strips, `overflow="none"`, and the entire block axis.

Full write-up: [`arm-E-report.md`](assets/pr-3938/armd/arm-E-report.md).

### Revised ask

1. Keep the prop and the name.
2. Add the strip-padding compensation (arm E). **One file** — `Tab` and
   `TabMenu` stay untouched.
3. No block-end rule.
4. Template keeps `marginBottom: -16`, `marginTop: 12`, `vAlign="center"`.
5. Browser geometry tests, not class-name assertions. Include a stop-padding
   coupling test.
6. Rebase.

---

## Round 3

LOOP VERSION: 1.4.0
AUDIT RUBRIC: 1.12
HEAD REVIEWED: `8a18544aaed20fe7760f16fb96eda7e87b6ffcf9`
AUTHOR CAN PROCEED: yes

### Reconciliation

Every code/layout finding from rounds 1, 2, and 2a is resolved at this head.
The block-axis cancel is gone; arm E's one-file strip compensation is present;
`Tab` and `TabMenu` remain untouched; the template removes only its inline
margin and keeps the measured block dock. This round extends 2a with one finding
about whether the replacement browser assertion is actually enforced.

### Problem

A builder placing TabList at the bottom of a padded header otherwise needs a
fixed negative margin to make the strip meet the header edge. That workaround
does not follow container padding and drags the adjacent panel-toggle button
outside the content inset.

### Solution — 2 decisions, about 18 runtime lines

1. `isFullBleed` expands TabList through the logical container padding and pads
   the strip back only by the amount a tab stop does not already provide.
2. `detail-page` adopts the prop and removes `marginInline`; its measured
   `marginTop`, `marginBottom`, and `vAlign="center"` block dock stay intact.

### Architecture

TabList owns the opt-in inline behavior; Layout publishes the padding values.
The implementation uses the existing logical container vars and spacing token,
with no child selector or per-stop protocol.

The ruling's Toolbar alternative was also driven on the real template and is
not a smaller replacement: without `isFullBleed` it shrank the strip
968→316px, left the first label 4px inside, put the ghost action 8px outside,
and left the rail 10px above the header edge; adding the prop over-pulled the
label 8px. Current Toolbar would need new slot-fill and docking behavior.

### Impact

Existing callers do not move because the prop defaults false. On `detail-page`,
the label remains aligned, the strip reaches the header box edge, the panel
toggle returns from 12px outside to the content inset, and the block axis is
unchanged.

The accepted arm-E boundary remains: 16/24px padding is exact; at 8px the normal
12px tab-stop inset leaves content 4px inside; 0px and unset are matching no-ops.

### API

```tsx
<TabList value={activeTab} onChange={setActiveTab} isFullBleed>
  <Tab value="details" label="Details" />
  <TabMenu label="More" options={moreTabs} />
</TabList>
```

| change | public? | class | documented | verdict |
|---|---|---|---|---|
| `+ TabList.isFullBleed?: boolean = false` | core subpath + root barrel | existing full-bleed family; ruling 4 settles TabList | JSDoc + typed docs + usage | accepted |

No new theme targets, vars, or tokens.

### Breaking

- **API** — no; additive and default false.
- **Visual** — existing TabList callers do not move. The template intentionally
  moves its panel toggle to the content inset and extends the strip 4px to the
  header box edge.
- **Theme** — no; existing targets and overrides still resolve.
- **Behaviour** — no interaction/state/default change.

### Performance and accessibility

No effect, listener, observer, dependency, or O(N) work is added. Exact-head
unit, build, a11y, RTL, and visual jobs are green; a fresh Chromium matrix also
matched logical LTR/RTL geometry.

### Visual evidence

Manual capture was required because pixels intentionally change. Fresh
sensor-backed Chromium frames on the real template showed only the intended
panel-toggle shift; labels, underline, type, spacing, and block alignment were
visually coherent. Geometry measured:

| case | result |
|---|---|
| real template, current main → exact head | label 0→0px vs inset; nav box 4→0px from edge; ghost −12→0px; tab/ghost centres and header height unchanged |
| exact head 16/24px | both logical edges exact |
| exact head 8px | both logical edges +4px inside, accepted clamp |
| exact head 0px / unset | matching no-ops with normal 12px stop inset |
| RTL, hug, fill + trailing TabMenu | match LTR and pass |

### Tests

The old class-name assertions are gone and `FullBleedGeometry.play` contains
real 16px hug/fill/TabMenu geometry assertions. But no CI test target enforces
that play result: Vitest collects only `*.test.*`, and the visual/a11y loaders
wait for rendered DOM without observing and failing on play outcomes. A broken
geometry assertion can therefore leave required checks green.

### Judgement

**Request changes.** The implementation and intended layout are correct; the
remaining blocker is regression protection, not another API or layout redesign.

1. Wire the existing assertions into a CI-enforced browser check.
2. Include the accepted far side: 8px preserves the 12px stop inset; 0px/unset
   is a no-op.

AUTHOR CAN PROCEED: yes — the acceptance criterion is fully specified and no
human-owned API/design choice remains.

### The review, as drafted

> Thanks — the one-file strip compensation is the right shape, and this head now holds the intended geometry for hug/fill, RTL, and a trailing `TabMenu`.
>
> One blocker remains: `FullBleedGeometry.play` (`apps/storybook/stories/TabList.stories.tsx:103`) is not an enforced test. Vitest never collects stories, and the visual/a11y jobs load this story without waiting for or failing on its play result, so a broken geometry assertion can stay green.
>
> Could you wire these assertions into a CI-enforced browser check and include the clamp's far side (8px preserves the 12px stop inset; 0/unset is a no-op)? If you'd rather talk it through with someone, we're in [Discord](https://discord.com/invite/XnsUcFykEP).
>
> [Reviewed by Robohands]

### What changed before posting

Not posted — this was a read-only re-review; Cindy has not judged the draft.
