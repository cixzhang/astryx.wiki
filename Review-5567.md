# #5567 — feat(Collapsible): animate the content reveal, and rewrite the block examples

**ernestt** · open · [view on GitHub](https://github.com/facebook/astryx/pull/5567)

**Verdict: request changes** ([posted review](https://github.com/facebook/astryx/pull/5567#pullrequestreview-5035424010))

### PR
#5567 feat(Collapsible): animate the content reveal, and rewrite the block examples by ernestt  (bucket: internal)

### HEAD REVIEWED
8816c92dfb7af8e45ae70e3bf776eaf014a84ee3

### VERSIONS
LOOP VERSION: 1.4.1
AUDIT RUBRIC: 1.12

### LANE
LANE: full
WHY: three independent runtime decisions, intended visual change, two new Effects, and a browser-dependent state machine.

### PROBLEM
Collapsible currently snaps between open and closed, its undensified trigger can fall below the target-size floor, and its examples do not clearly distinguish row labels from section headings. The PR also promises that browser find can reveal text inside a closed panel.

VERDICT: clear

### SOLUTION
The component keeps closed content mounted, changes its height and opacity over time, and delays browser hiding until the close finishes. A browser match is meant to reopen the panel, while the trigger receives minimum pointer sizes and the examples demonstrate clearer hierarchy.

SOLUTION (3 decisions · ~260 runtime lines of 817 additions)
1. Animate disclosure height and opacity around the existing open state.
2. Coordinate `hidden="until-found"`, `inert`, `beforematch`, animation frames, and transition completion.
3. Floor the trigger at 24px for precise pointers and 44px for coarse pointers.

The block and story rewrite is evidence/documentation around those runtime decisions, not another core behavior decision.

VERDICT: BLOCKS — the browser-hiding decision does not survive the repository reset.

### ARCHITECTURE
OWNER: Collapsible owns disclosure visibility and motion.
TIER 1: native `hidden`, `inert`, `beforematch`, React state, and the repository reset.
TIER 2: target-size tokens.
SEAMS: standalone, CollapsibleGroup-controlled, Card/Section wrappers, and the shipped `collapsible-content` theme target.
BEHAVIOR UNIT: inline — the new timing protocol spans state, refs, two Effects, rAF, transition events, and a fallback timer, but has no focused browser-level test boundary.

| seam | driven result |
|---|---|
| native browser hiding + repository reset | fails: `[hidden]` is forced to `display:none` |
| standalone / grouped state | 72 targeted tests pass |
| shipped content theme target | remains present, but now sits on the animation track rather than the inner content box |

VERDICT: BLOCKS — the shared reset defeats the native `until-found` behavior the component depends on.

### IMPACT
Pointer and keyboard users get the intended reveal and larger trigger targets, and builders get rewritten examples. A person using browser find still cannot find an answer inside a closed panel because the panel computes to `display:none`.

VERDICT: BLOCKS — one stated user outcome is absent.

### API
No prop, export, accepted value, or default changes. The four `--_collapsible-*` variables are private implementation details rather than public theme surface, so no new public API ossifies.

VERDICT: clear

### THEMING
No target is added or removed, and all new duration/easing defaults use motion tokens. The released `collapsible-content` target now sits on the animation track; because the current reset still makes rested closed panels `display:none`, no target regression is established on this head.

VERDICT: clear

### BREAKING
BEHAVIOR: no regression from main for find-in-page—it remains broken—but the promised improvement is not delivered.
API: no; exported signatures and defaults are unchanged.
VISUAL: yes, intentionally; reveal motion and 24px/44px trigger floors.
THEME: no demonstrated break on this head; the existing target still resolves.

VERDICT: clear — the shipped changes are intentional; the unmet findability goal is judged separately.

### PERFORMANCE & RESOURCES
EFFECTS: +1 layout Effect `[canInterpolateSize, isOpen]` for attributes/rAF/timer/transition listener; +1 Effect `[isOpen, isDisabled, toggle]` for `beforematch`.
RENDER: the supported path schedules `setIsExpanded`; render-count delta was not profiled.
LISTENERS/OBSERVERS: one per-instance `beforematch`; one temporary `transitionend` plus a 1.5s fallback timer while closing, all cleaned up.
LAYOUT: height animates per frame under the rubric's sanctioned unknown-height disclosure exception; BUNDLE: no dependency change.

VERDICT: not looked at — source costs enumerated, but render/layout counts were not profiled after the correctness block.

### VISUAL EVIDENCE
VISUAL CHECK: manual frames required
WHY: the PR intentionally changes motion and minimum target geometry; exact-head `pr-visual` ran and changed the light/dark Single Mode snapshots, but static CI cannot validate the timing protocol.

| what it proves | frames or exact-head gate | sensor receipt |
|---|---|---|
| collapsed Dividers endpoint at 900×500, neutral/light/LTR | `before-theme-padding.png` / `after-theme-padding.png` | matching `.sensors.json`; both report three collapsed triggers and zero running animations |
| exact-head automated coverage | `pr-visual`: 2/20 changed, Single Mode neutral light + dark | workflow 33001426427 |
| narrow / RTL / 200% zoom / forced colors | no layout-direction dependency in the finding; `pr-rtl` is green | not separately captured |

The frames were opened after capture. Their receipts match on story, globals, theme, mode, direction, viewport, media, state, and target count; only Build differs.

VERDICT: clear — intended static endpoint differences are covered; the browser-state defect is recorded under A11Y.

### A11Y & I18N
`pr-a11y` is green on the exact head with no baseline addition; keyboard semantics and target size remain native-button based. In Chromium, every rested closed panel has `hidden="until-found"` and `inert`, but computes to `display:none` because `reset.css:359-360` matches every `[hidden]`; the manually dispatched test never exercises browser find.

VERDICT: BLOCKS — closed answers remain absent from browser find, so `beforematch` cannot provide the promised recovery path.

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — browser hiding does not survive reset |
| ARCHITECTURE | BLOCKS — shared reset seam fails |
| IMPACT | BLOCKS — closed answers remain unfindable |
| API | clear |
| THEMING | clear |
| BREAKING | clear — intentional visual change |
| PERFORMANCE | not looked at — no render/layout profile after correctness block |
| VISUAL | clear |
| A11Y & I18N | BLOCKS — browser find path is dead |

GOAL: partly met — the 24px/44px targets render and motion styles apply, but Chromium computes closed panels as `display:none`, so find-in-page cannot reveal them.
DISPOSITION: find-in-page failure → blocks now; the target-size and example work are independently landable; performance profiling → deferred to the corrected reveal head.
ADVICE: bounded direction — make `until-found` survive the shared reset and add a browser-level regression that finds closed content.
AUTHOR CAN PROCEED: yes — closed content must be browser-searchable while staying out of tab/a11y navigation, proved through the real reset and browser path.
WORST OUTCOME: “A person using browser find still cannot find an answer inside a closed panel because the panel computes to `display:none`.” → request changes

JUDGEMENT NEEDED: none — this is correctness against the stated browser-find behavior.

request changes

1. `hidden="until-found"` is neutralized by the shared `[hidden]` reset.
   → browser find still skips every collapsed answer · `packages/core/src/Collapsible/Collapsible.tsx:496`

Prior-review gate: no prior human reviews or inline comments exist on this PR.

### REVIEW
Thanks — the target-size and example updates look good, and I'd split those so they can land now.

The reveal's find-in-page path isn't live yet. `hidden="until-found"` still matches our `[hidden] {display:none}` reset, so closed panels remain unsearchable and `beforematch` never gets a chance to open them. The test dispatches that event directly, which skips the broken browser path.

Could we make `until-found` survive the reset and cover the actual browser path before landing the reveal?

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
- `packages/core/src/Collapsible/Collapsible.tsx:496` — Our reset still makes this `display:none`, so browser find cannot reach it.
- `packages/core/src/Collapsible/Collapsible.test.tsx:198` — This synthetic event skips the browser path that is broken.

### EVIDENCE I DID NOT SPEND
- All 72 targeted Collapsible and CollapsibleGroup tests pass.
- Exact-head CI ran build, tests, lint, docsite, a11y, RTL, and visual checks successfully.
- The PR has no earlier human review to reconcile.

### TIME
TIME  total 24m
  setup       5m  dedicated worktree + cloned install + Storybook dev on 6267 (warm main reused: yes)
  reading     8m  kit, PR body/history, full diff, source, tests, rubric, conventions
  measuring   7m  targeted tests + 2 browser probes + 1 before/after capture pair; 0 re-measures after code changes
  writing     4m  three presentations + three critic gates
  waste       3m  fetched the wrong ref once, retried a mis-scoped test, and reran capture after two sensor failures

### WHAT I COULD NOT VERIFY
- Native browser find UI was not automated; Chromium's computed `display:none`, the reset rule, and the platform contract establish why the path cannot run.
- Render/layout event counts were not profiled after the correctness block.

## What changed before posting

Posted as drafted. The required teammate [Full review](https://github.com/cixzhang/astryx/wiki/Review-5567) line was appended before the attribution. [View the posted review](https://github.com/facebook/astryx/pull/5567#pullrequestreview-5035424010).
