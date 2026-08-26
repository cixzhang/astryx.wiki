# Review [#5547](https://github.com/facebook/astryx/pull/5547) — Toast shadow clipping

**freddymeta** · collaborator · OPEN · [view on GitHub](https://github.com/facebook/astryx/pull/5547)

### PR

[#5547](https://github.com/facebook/astryx/pull/5547) — `fix(Toast): the card's shadow is no longer clipped away`

### HEAD REVIEWED

`b962d810bdebad86f382853ced4bb2db7a820e08`

### VERSIONS

LOOP VERSION: 1.4.1
AUDIT RUBRIC: 1.12

Gate 1 read 1.4.1 from the Mac source of truth. The task named 1.4.0, but 1.4.1 had become current before this review began; the patch only makes the same loop self-contained and does not change judgement.

### LANE

LANE: full
WHY: this intentionally changes pixels and the clipping primitive, so browser paint, exit clipping, pointer hit testing, stacking, and scroll-container semantics all require direct evidence.

### STEP 0

Clear. The head is in `facebook/astryx`, `freddymeta` has write permission, and the exact two changed paths are one component source file plus one changeset. No dependency, lockfile, workflow, install hook, executable script, credential, environment, or build-network path changed.

### PROBLEM

The Toast card already declares its elevation shadow, but the inner grid-collapse wrapper clips exactly at the card border box. A person therefore sees a flat Toast, and a theme-authored shadow cannot paint outside the card.

The exact parent reproduced the defect: all 15 sampled pixel rows below the card were `255,255,255` even though the computed `box-shadow` was present.

VERDICT: clear

### SOLUTION

The inner grid item remains the collapse clip, but changes from `overflow: hidden` to `overflow: clip` and extends its clip edge by 32px. Because `clip` does not zero a grid item's automatic minimum size, `min-height: 0` keeps the row able to collapse. The chosen primitive restores the shadow in Chromium, but it also depends on engine support and extends descendant hit testing during exit.

SOLUTION (2 decisions · 3 declarations in 16 added runtime lines of 42 changed lines)

1. Change the clip primitive and extend its edge by 32px so the existing Toast shadow can paint.
2. Explicitly zero the grid item's minimum block size so the exit row still reaches zero.

VERDICT: BLOCKS — the selected primitive does not restore the shadow in WebKit and broadens Chromium's exit hit boundary.

### ARCHITECTURE

OWNER: `ToastViewport` owns the stack, the collapse row, and its clipping boundary; `Toast` remains the painted and themed surface.
TIER 1: browser-native grid transitions, `overflow: clip`, and `overflow-clip-margin`.
TIER 2: none.
SEAMS: top-layer popover viewport, nested dialog viewport, stacked sibling order, `endContent` actions, all four positions.
BEHAVIOR UNIT: inline CSS declarations — the behavior is a browser layout/paint contract, so the focused boundary probes are the testable unit.

| seam | driven result |
|---|---|
| top-layer portal | exact head remained `:popover-open`; the outer viewport stayed `overflow: visible` and the Toast remained at the same 400×52 geometry |
| stack paint/order | a middle Toast overlapped the later sibling during collapse, but the later sibling's dismiss target still won hit testing in both parent and head |
| action during exit | Chromium exact head kept an out-of-clip `Undo` action hit-testable and a real pointer click fired it; exact parent did not |
| scroll-container semantics | `hidden` → `clip` removes the inner scroll container; this private grid item has no scroll API, sticky descendant, or scroll-linked behavior, so no reachable scroll regression was found |
| candidate boundary | resetting only the exit-state clip margin to 0 restored the old action hit boundary while leaving the resting shadow frame pixel-identical |

The owner remains correct and no portal/z-index owner moves. The cross-engine and pointer behavior of the chosen clip primitive is not safe yet.

VERDICT: BLOCKS — the clipping boundary changes beyond shadow paint.

### IMPACT

In Chromium, every stock and themed Toast gets the intended elevation; the exact-head centerline changes from white to a 14px shadow falloff. In WebKit 26.5, `overflow-clip-margin` is unsupported and every sampled row remains white, so WebKit 26.5 users keep the original defect.

During Chromium dismissal, content admitted by the 32px clip margin remains hit-testable outside the collapsed row. A Toast action can therefore fire after dismissal has begun while the surface is mostly transparent.

Two open Toast layout PRs — [#5353](https://github.com/facebook/astryx/pull/5353) and [#5541](https://github.com/facebook/astryx/pull/5541) — also touch this wrapper. They will need to rebase around whichever cross-browser clipping shape lands, but they do not prevent this author from correcting the exact head.

VERDICT: BLOCKS — WebKit 26.5 users do not receive the fix, and Chromium users gain an unintended exit action window.

### API

No public prop, type, export, default, callback, role, DOM attribute, or call shape changes.

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| — | no API change | — | — | — | clear |

OSSIFICATION: the 32px clip allowance is private layout implementation, not a new theme target or public promise. Its engine dependence still has to be corrected before landing.

VERDICT: clear

### THEMING

No theme target, token, variable, selector, or state reflection changes. The existing `astryx-toast` target remains on the element that paints the shadow, and `--shadow-med` remains the source of the default value. The 32px clip allowance is component-owned clipping, not theme surface.

The intended result reaches existing shadows only in engines that implement `overflow-clip-margin`; WebKit leaves the same theme paint clipped.

VERDICT: BLOCKS — existing theme shadow output remains unreachable in WebKit.

### BREAKING

BEHAVIOR: yes — Chromium pointer hit testing expands outside the collapsing inner box; an exiting `Undo` action can now fire where the parent rejected the same click.
API: no — signatures and semantics exposed to TypeScript are unchanged.
VISUAL: yes — the resting shadow is intentionally restored in Chromium; the card also paints farther outside the shrinking row during exit. WebKit remains visually unchanged and therefore unfixed.
THEME: no surface break — no target/token changes, but existing shadow overrides remain clipped on WebKit.

VERDICT: BLOCKS — the behavior delta is unintended and the stated visual goal is engine-incomplete.

### PERFORMANCE & RESOURCES

EFFECTS: zero added or moved.
RENDER: no React render-path change.
LISTENERS/OBSERVERS: zero added.
LAYOUT: no JavaScript reads/writes or forced reflow; CSS paint may extend up to 32px around at most five visible Toasts.
BUNDLE: no dependency and only three runtime CSS declarations in the reviewed source change.

No performance or resource regression was found. The paint-area cost was not separately timed because there is no hot O(N) JavaScript path and wall-clock paint timing would not be an actionable invariant.

VERDICT: clear

### VISUAL EVIDENCE

VISUAL CHECK: manual frames required
WHY: the PR intentionally changes visible shadow pixels, and the exact-head visual job reported no compared Toast change because 16 shots had no baseline.

The decisive pair was opened and inspected. The before image has a hard white edge directly under the card; the after image has a soft gray falloff through row +14, with no card geometry change.

| Sensor | Before | After |
|---|---|---|
| Build | parent `58f95421362527e586c078b9377b1fcab2274910` | head `b962d810bdebad86f382853ced4bb2db7a820e08` |
| Receipt | [JSON](assets/pr-5547/before__toast-shadow.png.sensors.json) | [JSON](assets/pr-5547/after__toast-shadow.png.sensors.json) |
| Story | `core-toast--default` | same |
| Theme / mode / direction | neutral / light / LTR | same |
| Viewport / media | 900×520 @1; forced colors off; reduced motion off; fine pointer; hover | same |
| Semantic state | one 400×52 info Toast; `role=status`; `aria-live=polite`; one dismiss control | same |
| Geometry | x484, y452, 400×52, visible in viewport | same |
| Settled / errors | fonts loaded; 0 animations; no page/Storybook error | same |
| Pair check | [all sensors match except Build](assets/pr-5547/sensor-pair-check.log) | same |

| Exact parent — shadow clipped | Exact head — shadow visible |
|---|---|
| ![Toast before: the card ends at a hard white edge with no visible shadow](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5547/before__toast-shadow.png) | ![Toast after: a soft shadow is visible below and around the card](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5547/after__toast-shadow.png) |

[Pixel receipt](assets/pr-5547/pixel-comparison.json): at the card centerline, row +1 changes `255 → 229`, +6 `255 → 245`, +10 `255 → 251`, +14 `255 → 254`, and rows +15/+16 return to white. The exact PR delta is banked as [`exact-pr.diff`](assets/pr-5547/exact-pr.diff).

Cross-engine control: [WebKit 26.5 exact head](assets/pr-5547/after__webkit-paint.json) reports `CSS.supports(...) = false`, no computed clip margin, and 15/15 white rows below the card. The [exact parent](assets/pr-5547/before__webkit-paint.json) is identically clipped.

VERDICT: BLOCKS — Chromium proves the intended pixels, while WebKit proves the stated cross-browser outcome is not achieved.

### A11Y & I18N

No role, accessible name, live-region policy, focus handoff, string, locale, or logical-direction declaration changes. Exact-head `pr-a11y` and `pr-rtl` passed. The new pointer reach is a behavior regression rather than a change to the accessibility tree; it is carried in ARCHITECTURE, IMPACT, and BREAKING instead of double-counted here.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — engine support and hit testing |
| ARCHITECTURE | BLOCKS — clipping boundary widens beyond paint |
| IMPACT | BLOCKS — WebKit remains broken; Chromium exit action stays live |
| API | clear |
| THEMING | BLOCKS — shadow remains clipped in WebKit |
| BREAKING | BLOCKS — unintended pointer behavior |
| PERFORMANCE | clear |
| VISUAL | BLOCKS — stated result does not reach WebKit |
| A11Y & I18N | clear |

GOAL: partly met — Chromium restores the 14px shadow falloff with unchanged 400×52 geometry; WebKit 26.5 leaves all sampled rows white.
DISPOSITION: both negative findings block this head. A cross-browser clipping shape must restore the resting shadow, and exiting content must not remain pointer-active outside the collapsing box.
ADVICE: proven bounded direction — an inspected candidate that resets the clip margin only while exiting makes the out-of-box Undo click stop firing and preserves the resting Chromium frame pixel-for-pixel; it does not solve WebKit, so the final mechanism still needs a cross-browser paint path. [`candidate-exit-clip.diff`](assets/pr-5547/candidate-exit-clip.diff) · [candidate action receipt](assets/pr-5547/candidate__exit-action.json) · [pixel control](assets/pr-5547/candidate-pixel-comparison.json).
AUTHOR CAN PROCEED: yes — acceptance is concrete: the stock resting shadow paints in Chromium and WebKit, the collapse reaches zero, and an action outside the shrinking clip cannot receive a real pointer click during exit.
WORST OUTCOME: “WebKit 26.5 users still get no Toast shadow, while Chromium users can activate an almost-gone Toast action after dismissal starts.” → request changes

JUDGEMENT NEEDED: none

request changes

1. [BLOCKS] WebKit 26.5 ignores `overflow-clip-margin`, so the shadow remains fully clipped.
   → WebKit 26.5 users receive no visible fix · `packages/core/src/Toast/ToastViewport.tsx:101`
2. [BLOCKS] Chromium applies the 32px margin to hit testing during exit.
   → a real click can fire an action outside a 2.73px collapse box while the Toast is 23% opaque · `packages/core/src/Toast/ToastViewport.tsx:101`

Independent confirmation: the exact parent rejects the same action click, and the exact candidate exit-only 0px margin rejects it while leaving the resting frame byte-identical.

### REVIEW

> Thanks — the Chromium shadow and collapse both work.
>
> `ToastViewport.tsx:101` still needs a cross-engine fix. WebKit 26.5 does not support `overflow-clip-margin`; all 15 sampled rows below the card stayed white, so the shadow remains clipped. In Chromium, the 32px margin also expands hit testing during exit: with the clip box 2.73px tall and the toast 23% opaque, a real click on the out-of-bounds Undo action fired; the parent did not.
>
> Could we preserve the old exit hit boundary and make the resting shadow visible in WebKit too?
>
> [Reviewed by Robohands]

Public review length: 90 words (request-changes cap: 150).

### INLINE

None. Both failures come from the same declaration and are clearer together in the summary.

### EVIDENCE I DID NOT SPEND

- The head is 20 commits behind current `main` but GitHub reports it mergeable; age is under one day, so this is not a staleness finding.
- [#5353](https://github.com/facebook/astryx/pull/5353) and [#5541](https://github.com/facebook/astryx/pull/5541) overlap the Toast wrapper, but neither makes this exact-head cross-engine/pointer result disappear.
- The 13-line inline comment largely repeats the PR body; omitted as polish because the two behavior defects decide the verdict.

### EVIDENCE AND TESTS

- Focused Vitest: `ToastViewport.test.tsx` — 13/13 passed.
- Strict ESLint on `ToastViewport.tsx` — passed.
- Core TypeScript `--noEmit` — passed.
- Changeset gate — 28 changesets valid; this `[fix]` / patch entry passed.
- Exact-head CI: build, test, lint, Storybook, a11y, RTL, theme layers, sandbox, and Vercel green; `review-required` remains pending as expected.
- Chromium manual pair: passing `captureWithSensors()` receipts; pair equality checked with only Build differing.
- Chromium action probe: parent `hit=false/fired=false`; head `hit=true/fired=true`; candidate `hit=false/fired=false`.
- WebKit 26.5 paint probe: `overflow: clip`, `overflow-clip-margin` unsupported, 0/15 non-white rows on both parent and head.
- Full reproducibility bundle: [assets/pr-5547](assets/pr-5547/README).

### TIME

TIME total 42m
setup 6m — exact-head worktree, fresh fork/public wiki clones, fast install, Storybook
reading 9m — body/test plan, current kit, audit 1.12, rulings, design/API guidance, source/history/overlapping work
measuring 18m — Chromium frames, pointer action A/B, candidate arm, WebKit control, focused checks
writing 6m — R16 presentation, public text, evidence receipts
waste 3m — corrected one generic readiness selector and one transparent-surface sensor expectation before banking evidence

### WHAT I COULD NOT VERIFY

- Firefox was not run after WebKit independently falsified the cross-engine claim; another passing engine would not change either blocker.

### CRITIC

One artifact-only critic pass found four presentation defects and they were corrected: the page title now links the PR, the WebKit result no longer overclaims every Safari build, the unsupported bundle-report claim was removed, and the time ledger now sums. The critic also rechecked both blocks against independent controls, the 90-word cap, the signature, every slot verdict, `AUTHOR CAN PROCEED`, and the exact-head anchor. No verdict changed.

### WHAT CHANGED BEFORE POSTING

Nothing was posted to the PR. This run made no GitHub review, comment, merge, auto-merge, or contributor-branch push. Only this fork-wiki review record and its evidence assets will be published.
