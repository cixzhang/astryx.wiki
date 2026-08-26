# Review #5483 — Banner theme targets

**Versions:** Review Loop 1.0.0 · Component Audit Rubric 1.10  
**Head:** `29eabdb7` · **Verdict:** request changes

### PR
[#5483](https://github.com/facebook/astryx/pull/5483) feat(Banner): theme targets for the description and actions row by freddymeta (bucket: collaborator/internal)

### HEAD REVIEWED
29eabdb70474c8db367117a9a28fdb0a293924be

LOOP VERSION: 1.0.0
AUDIT RUBRIC: 1.10

### PROBLEM
A real adopter needs Banner's supporting text to use its text treatment and wants the 44px status header to grow to 52px around its controls. `banner-description` is currently unreachable without a child-order selector. The height outcome is already reachable by changing `padding-block` on the existing `banner` target.

VERDICT: BLOCKS — one of the two proposed targets serves an outcome the existing header target already provides

### SOLUTION
The PR adds stable targets to the description painter and the end-area layout row, then changes the title-only centering branch to count a collapse toggle as an action.

SOLUTION (3 decisions · ~16 runtime lines of 700)
1. Add `banner-description` to the element painting supporting typography and color.
2. Add `banner-actions` to the row owning flex, wrap, gap, margins, and edge compensation.
3. Count the collapse toggle in `isSingleLine` centering.

Decisions 2–3 are coupled: with shipped styles, decision 3 changes `align-items` but zero pixels; it changes pixels only after the row's private margin is overridden.

VERDICT: BLOCKS — the actions-row target and centering branch jointly expose and support private layout machinery

### ARCHITECTURE
OWNER: Banner owns its stable painted anatomy; Button owns both controls' interaction and paint; Icon owns each glyph; consumer `endContent` keeps its own contracts.
TIER 1: `themeProps` is composed on the description and action row; root `BaseProps`, ref, class/style, and capture handlers continue through `mergeProps` and `composeEventHandlers`.
TIER 2: Banner keeps `info | success | warning | error`, muted status surfaces, and the accent/success/warning/error icon family.
SEAMS: default/custom icon, arbitrary `endContent`, collapse toggle, dismiss Button, content mount/unmount, root DOM passthrough.
BEHAVIOR UNIT: inline is correct; the only new behavior is one derived boolean term and `useCollapsible` retains the state machine.

Fresh Chromium drove root DOM/ref/handler composition: neutral props, consumer class/style and ref reached the root; consumer capture handlers fired; keyboard dismissal restored focus. Both controls remained ordinary `Button`s and their glyphs ordinary `Icon`s.

Theming Infrastructure says: “A target must sit on the element that actually paints the thing you're theming — never a wrapper that exists only for layout, positioning, or event handling.” The new action row has transparent base paint and owns only flex/wrap/gap/max-width/margins/edge compensation. Audit T7 also keeps margins, positioning, display, clipping, stacking and sibling relationships component/layout-owned.

VERDICT: BLOCKS — `banner-actions` is a target on non-painting layout machinery

### IMPACT
Default users see no visual or interaction change. Themes opting into `banner-description` gain a stable painter for text, type and internal spacing; themes opting into `banner-actions` would gain control over Banner's private row geometry and freeze that wrapper as public API.

Fresh Chromium showed the existing `banner { padding-block: 16px }` seam changes the title-only toggle case from 44px to 52px while keeping title/control centers equal, without the action-row target or the centering change.

VERDICT: BLOCKS — the permanent row contract is unnecessary for the stated 52px result

### API
```tsx
defineTheme({
  name: 'brand',
  components: {
    'banner-description': {base: {color: 'var(--color-text-primary)', paddingBlockStart: '2px'}},
    banner: {base: {paddingBlock: '16px'}},
  },
});
```

| change | public? | class / precedent | verdict |
|---|---|---|---|
| `+ banner-description` target | yes — permanent target | painted supporting text; `empty-state-description` is landed precedent | `[Needs human judgement]` — recommend accept |
| `+ banner-actions` target | yes — permanent target | no landed `*-actions` target; layout-only row | BLOCKS — existing `banner` padding serves the stated need |

Both names follow `<component-kebab>-<part>`. Removing either later silently breaks themes. The class for description is real and demonstrated; the action-row class is not, because its use is changing component-owned margins and layout.

VERDICT: BLOCKS — `banner-actions` does not earn permanence; `banner-description` still needs the want-it decision

### THEMING
`banner-description` sits on a visible element with base typography/color and gives its internal padding to the theme; it is a sound target. `banner-actions` sits on a transparent layout wrapper and exposes margin, display, wrapping, alignment, gap, and edge compensation—the exact properties the current anatomy keeps private.

No token, existing target, status value, or semantic family changes. Status remains `info | success | warning | error`; header fills remain `--color-{accent|warning|error|success}-muted`, and icons remain the matching semantic colors.

VERDICT: BLOCKS — the description target is sound; the actions target violates the painting-element boundary

### BREAKING
- API: additive public targets; no existing call site stops compiling.
- Visual: current main and head are byte-identical in light, dark, RTL, and forced colors; the centering commit is also byte-identical to its parent under shipped styles.
- Theme: no existing target/token/override changes; `banner-actions` would newly freeze an internal wrapper.
- Behaviour: no default rendered behavior changes. With only `banner-actions {margin-block: 0}`, the centering commit changes title/control center delta from -4px to 0px.

VERDICT: clear

### PERFORMANCE & RESOURCES
Effects: 0. Listeners: 0. Observers/timers: 0. Async work: 0. O(N) work: 0. Two constant `themeProps` calls are added. No measurement was warranted.

VERDICT: clear

### VISUAL EVIDENCE
Chromium 149, current head, 760px viewport. Every listed frame was opened.

| case | light | dark | RTL | forced colors | result |
|---|---|---|---|---|---|
| current main → head, All Features | `main-head/*default.png` | same | same | same | byte-identical in all four |
| pre-centering simulation → current, shipped styles | `focused/{parent,current}-default__light.png` | same | same | same | byte-identical in all four; 44px, center delta 0px |
| pre-centering simulation → current, action margin 0 | `focused/{parent,current}-actions-margin0__light.png` | same | same | same | 52px; center delta -4px → 0px |
| existing `banner` padding 16px, pre-centering simulation | `focused/existing-banner-padding16__light.png` | dark/RTL/forced captured | captured | captured | 52px; center delta remains 0px |

Current-head target injection reached 6 descriptions and 5 action rows in each mode; no dismiss target remains. Description color/spacing and action-row geometry changed as expected. Forced colors substituted authored colors and retained geometry.

VERDICT: clear

### A11Y & I18N
No role, accessible name, keyboard path, focus order, locale string, or direction contract changes. `pr-a11y` and `pr-rtl` ran and passed on this head. Chromium confirmed the root passthrough/ref, both consumer capture handlers, keyboard focus on Dismiss, and focus restoration after dismissal.

VERDICT: clear

### JUDGEMENT
| slot | verdict |
|---|---|
| PROBLEM | BLOCKS — existing header padding already serves one stated need |
| SOLUTION | BLOCKS — action target and centering are coupled private-layout work |
| ARCHITECTURE | BLOCKS — target on a non-painting wrapper |
| IMPACT | BLOCKS — permanent unnecessary row contract |
| API | BLOCKS — actions target does not earn permanence; description needs human judgement |
| THEMING | BLOCKS — layout machinery exposed |
| BREAKING | clear |
| PERFORMANCE & RESOURCES | clear |
| VISUAL EVIDENCE | clear |
| A11Y & I18N | clear |

GOAL: partly met — the description target reaches a demonstrated painted need; the 52px action-row goal is already met by the existing header target.

DISPOSITION: `banner-actions` + centering commit → blocks now; `banner-description` → ready for Cindy's public-surface judgement, recommend accept.

ADVICE: proven remedy — keep `banner-description`; drop `banner-actions` and the centering commit; use `banner` padding for the 52px theme. Fresh Chromium reproduced 44→52px with equal centers.

WORST OUTCOME: “Themes opting into `banner-actions` would gain control over Banner's private row geometry and freeze that wrapper as public API.” → BLOCKS

PRIOR FINDINGS: the dismiss-control target was removed, appropriately narrowing speculative surface. The `banner-actions` and pixel-identical-centering findings are unchanged: range-diff shows the centering commit is byte-for-byte equivalent and only the dismiss target was removed from the target commit.

JUDGEMENT NEEDED: API — whether to accept `banner-description`; recommend yes because it is a stable painter with a demonstrated class and landed description precedent.

request changes

1. `banner-actions` exposes the private flex/margin/edge-compensation row
   → theme authors freeze Banner's layout for a 52px result the existing header padding already provides · `Banner.tsx:633`

2. The centering branch changes no shipped pixels and only supports that private margin override
   → it adds a visual branch and tests for the target that should not ship · `Banner.tsx:541`

### REVIEW
Thanks for narrowing this. `banner-description` now names a painted element with a demonstrated use, but `banner-actions` still exposes the flex/wrap/margin/edge-compensation row rather than a visual surface.

In Chromium, the centering commit changes zero pixels under shipped styles in light, dark, RTL, and forced colors; it only changes pixels after that private row margin is overridden. Setting `padding-block` on the existing `banner` target gets the same 44→52px result and keeps the title/control centers equal without exposing the row.

Could we keep `banner-description` and drop `banner-actions` plus the centering commit?

MERGE: hold(banner-actions exposes private layout machinery)

[Reviewed by Robohands]

### INLINE (0-3, only if genuinely line-anchored)
- `packages/core/src/Banner/Banner.tsx:633` — This target exposes layout-only margins; the existing header padding already provides the requested height.

### EVIDENCE I DID NOT SPEND
- 350 targeted tests passed: 56 Banner + 294 theming-target consistency.
- All required CI jobs ran and passed at this head; `review-required` is the only pending status.
- No open PR overlaps Banner theming, and current `main` has not changed Banner since the reviewed base.
