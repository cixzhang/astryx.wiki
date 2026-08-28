# Review-5630

### PR

[#5630 — fix(ci): simplify PR visual scope](https://github.com/facebook/astryx/pull/5630) by [@cixzhang](https://github.com/cixzhang)  (bucket: the maintainer)

### HEAD REVIEWED

[`1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7`](https://github.com/facebook/astryx/commit/1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7) — direct child of approved [#5608](https://github.com/facebook/astryx/pull/5608) head `37d70566fd5203763877d8f93f8e8469255f9005`.

### VERSIONS

LOOP VERSION: 1.9.1  
AUDIT RUBRIC: 1.14.1

### LANE

LANE: full  
WHY: this changes a trusted `workflow_run` publisher, private-theme admission, persisted visual-baseline membership, and the release authority approved in #5608.

### PRIOR REVIEW AND CURRENT MAIN

No GitHub review, inline comment, or existing `Review-5630` record existed. The two existing issue comments are the Vercel deployment report and the PR Analysis Report; neither contains review feedback.

The reviewed commit has exactly one parent, approved #5608 head `37d70566`. Current `main` remains `93625638`, already represented in that parent stack. This review rechecked every #5608 wiki revision and both exact-head GitHub COMMENT reviews before evaluating the child delta.

### PROBLEM

WHY 1: broad component and theme plans can produce hundreds of pictures, too many for a person to inspect during a pull request.  
WHY 2: truncating that plan gives the reviewer a partial answer that can look complete.  
WHY 3: visual approval is release evidence, so its plan must be both human-sized and explicit when the protected daily gate owns the full answer.

USER-FACING PROBLEM: a maintainer reviewing a visual change needs a small, predictable set of representative pictures, while global changes must defer intact rather than present a sampled decision.  
PROBLEM SEVERITY: harmful friction — the protected release gate still exists, but the PR review set can become too large to inspect meaningfully.  
NEW FEATURE CASE: not a new feature — this contracts and clarifies an existing internal CI authority.  
EARLY STOP: clear — the PR body names the scope, the #5510-shaped case, the two thresholds, and the private Probe constraint.

VERDICT: clear

### SOLUTION

The trusted publisher derives a complete PR plan before deciding whether a person can review it. Touched Core components use one Theme Sheet under Neutral and Probe; explicitly tagged stories use Neutral. Global scopes defer to the daily gate, while oversized compact plans warn or defer without being sliced.

SOLUTION (3 decisions · 4 runtime scripts + 1 workflow)
1. Define compact component and tagged-story plans — serves the stated human-sized review problem.
2. Build before budgeting, warn above 24, defer above 40, and defer global theme/shared scopes — serves the no-truncation requirement.
3. Admit private Probe pictures into trusted PR evidence and promotion — serves the stated Probe evidence requirement, but conflicts with the release baseline’s private-theme policy.

BURDEN: medium-high — 12 changed files, +1030/−255; 442 runtime/workflow additions, 569 test additions, two docs; no new dependency, module, workflow, or public package API.  
BURDEN MATCH: disproportionate at one seam — the compact planner is justified, but carrying private Probe pictures into the release baseline reintroduces the membership ambiguity #5608 removed.

VERDICT: BLOCKS — accepted Probe keys enter a baseline whose release owner permanently excludes them

### ARCHITECTURE

OWNER: the trusted PR planner owns PR evidence membership; the accepted release baseline owns persisted membership and the protected release lane owns removal reporting.  
TIER 1: Storybook index/tags, workspace package manifests, visual-gate config, the #5608 baseline accounting model, and trusted default-branch workflow code.  
TIER 2: none.  
SEAMS: file-scope classification, trusted plan, PR report, acceptance, post-merge recapture/promotion, release accounting, explicit prune.  
BEHAVIOR UNIT: pure planner/classifier functions plus one trusted workflow orchestration path; all required planning states are driven without a browser.  
COMPLEXITY BUDGET: one PR-plan owner, one persisted-baseline membership owner, two fixed review thresholds, zero conflicting eligibility policies.  
ACTUAL BURDEN: 12 files; 4 runtime scripts + 1 trusted workflow; one new compact-plan helper; one new changed-story projection; one Probe exception in report, recapture, and promotion; 263 focused tests.  
BURDEN TREND: approved #5608 ended at 10 files and +963/−222; this child adds +1030/−255 across 12 files without a new module, but reopens the same persisted-membership boundary.  
RESET TRIGGER: triggered — promotion now accepts the private Probe policy that release accounting rejects for the same durable key.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| changed PR paths | GitHub’s exact-head file list and snapshots | trusted scope JSON | none |
| compact PR plan | `buildPrVisualPlan` | capture manifest and immutable PR evidence | none |
| release baseline membership | accepted baseline record under #5608 | release accounting categories | **Probe promotion writes keys that package metadata immediately classifies outside release membership** |
| review budget | trusted workflow thresholds 24 / 40 | warning or skipped verdict | none |

| required seam | driven exact-head result |
|---|---|
| Theme Sheet | Neutral light/dark + Probe light/dark: 4 exact keys |
| `stable-visual` | Neutral light/dark: 2 exact keys |
| missing Theme Sheet | one actionable error naming both missing components and `Core/<Component>` |
| budget | 24 captures; 25 warns; 40 captures with warning; 41 defers; the full count is retained |
| global scope | shared Core infrastructure and stable-theme source both classify `broadStableVisual: true` and take the separate defer path |
| #5510-shaped component | 121 indexed stories reduce to the Theme Sheet’s 4 shots |
| Probe persistence | end-to-end promotion writes `core-button--theme-sheet__probe-light` with `stableThemeVisual: false` |
| Probe after story deletion | release accounting remains `intentionallyExcluded: 1`, with 0 release-manifest keys and 0 removals |
| #5608 invariants | 263/263 visual-gate tests pass, including accounting, failed-zero-removal, removal refusal, exact promotion, publication lock, and recovery identity |

The split is visible at the [promotion admission boundary](https://github.com/facebook/astryx/blob/1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7/.github/scripts/visual-gate/visual-acceptance.mjs#L795-L811): Probe is allowed despite `stableThemeVisual: false`. Promotion then writes every accepted key into the baseline at [lines 946–950](https://github.com/facebook/astryx/blob/1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7/.github/scripts/visual-gate/visual-acceptance.mjs#L946-L950), while release accounting classifies that same private theme as ineligible at [`plan.mjs` lines 224–264](https://github.com/facebook/astryx/blob/1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7/.github/scripts/visual-gate/lib/plan.mjs#L224-L264).

VERDICT: BLOCKS — persisted Probe membership has two incompatible policies and no complete removal lifecycle

### IMPACT

After a maintainer accepts a component PR, its Probe pictures are written into the release baseline. If that Theme Sheet or component later disappears, the daily release lane still classifies those keys as intentionally excluded, PR acceptance cannot remove them, and explicit prune can only consume keys from a canonical release removal verdict. The maintainer therefore accumulates accepted keys that no authority can recapture or present for removal.

NEW FEATURE IMPACT: not a new feature.

VERDICT: BLOCKS — the exact accepted-key lifecycle invariant approved in #5608 regresses for Probe

### API

No published package API change.

| | change | public? | class | doc’d? | verdict |
|---|---|---|---|---|---|
| `+` | Storybook tag `stable-visual` | internal CI/story metadata | existing Storybook tags | both READMEs + tests | clear |
| `+` | scope field `stableStoryFiles: string[]` | internal immutable workflow data | existing `stableComponents` / `stableThemes` | source + tests | clear |
| `+` | `buildPrVisualPlan(...)` | internal pure helper | existing `buildPlan` | JSDoc + tests | clear |
| `~` | accepted private theme policy: Probe permitted | internal persisted CI policy | no safe release-baseline sibling | source + tests | BLOCKS |

OSSIFICATION: no consumer surface. The internal baseline format is durable release state, however, so accepting a new key class without a complete lifecycle is still expensive to undo.

VERDICT: BLOCKS — internal Probe admission changes durable release state

### THEMING

No CSS, token, target, variable, selector, or rendered theme behavior changes. Probe remains a private package by manifest; the defect is that CI persists its pictures into the stable release baseline despite that classification.

VERDICT: note — private theme metadata is preserved, but its baseline lifecycle is inconsistent

### BREAKING

BEHAVIOR: yes, intentionally inside CI — component plans shrink, tagged stories opt in, broad plans defer, and Probe can enter trusted evidence. The unintended behavior is that Probe can now enter the durable release baseline.  
API: no published API, prop, export, or default change.  
VISUAL: no component, story, style, or pixel output changes.  
THEME: no theme contract changes; package privacy remains unchanged.

VERDICT: BLOCKS — internal persisted behavior regresses the accepted-key ownership contract

### PERFORMANCE & RESOURCES

EFFECTS: zero.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | none | n/a | n/a | n/a | n/a |

RENDER: no UI render path.  
LISTENERS/OBSERVERS: none.  
LAYOUT: none.  
BUNDLE: no dependency or lockfile delta. Planning is bounded and deterministic: one 121-story component yields 4 shots; 41-shot plans defer before browser installation/capture.

VERDICT: clear — the compact plan removes rather than adds capture work; no runtime dependency or process leak

### VISUAL EVIDENCE

VISUAL CHECK: not applicable  
WHY: all changed runtime behavior is CI planning, trusted publication, and documentation. No component, story rendering, style, or package visual output changes. Exact-head Stable visual regression is path-skipped and is not claimed as evidence. No Storybook server or browser was started.

VERDICT: clear

### REMEDY SEARCH

REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N

No rendered element, role, accessible state, focus path, translation, locale formatting, or directional layout changes. Exact-head `pr-a11y` and `pr-rtl` are path-skipped and are not claimed as coverage.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — Probe persistence exceeds the compact-evidence problem |
| ARCHITECTURE | BLOCKS — persisted membership has conflicting policies |
| IMPACT | BLOCKS — accepted Probe keys cannot reach a removal decision |
| API | BLOCKS — internal durable admission is incomplete |
| THEMING | note — package privacy itself remains correct |
| BREAKING | BLOCKS — #5608’s ownership invariant regresses |
| PERFORMANCE | clear |
| VISUAL | clear |
| A11Y & I18N | clear |

GOAL: partly met — all seven requested planning/scope behaviors are proved, but private Probe evidence is promoted into stable release state and then excluded from every release removal decision.  
DISPOSITION: one architecture/correctness finding blocks now. Keep Probe evidence outside the release baseline, or give every persisted Probe key one complete, authoritative accounting/capture/removal lifecycle.  
ADVICE: bounded outcome criteria — no implementation is prescribed; the invariant is that no accepted key may be simultaneously excluded from release planning and unreachable by removal authority.  
AUTHOR CAN PROCEED: yes — the defect, affected lifecycle, and acceptance criterion are all deterministic.  
WORST OUTCOME: “The maintainer accumulates accepted Probe keys that no authority can recapture or present for removal.” → request changes.

JUDGEMENT NEEDED: none — this is a regression against the approved #5608 contract, not a new API or design choice.

comment — semantic request changes (self-authored draft)

1. Probe promotion creates accepted keys with no complete release lifecycle.
   → after a Theme Sheet/component disappears, the release maintainer cannot recapture or approve removal of its accepted Probe keys · [`visual-acceptance.mjs:795`](https://github.com/facebook/astryx/blob/1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7/.github/scripts/visual-gate/visual-acceptance.mjs#L795-L811)
   → confirmed independently by an end-to-end Probe promotion and a production-module story-present/story-deleted accounting probe.

### REVIEW

Semantic verdict: request changes

Probe is meant to stay private/test-only, but this head promotes accepted Probe images into the release baseline at [the promotion boundary](https://github.com/facebook/astryx/blob/1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7/.github/scripts/visual-gate/visual-acceptance.mjs#L795-L811). The release planner then classifies the same keys as intentionally excluded, so it never recaptures or reports their removal; scoped PR acceptance is add/update-only, and explicit pruning only accepts keys from a canonical release removal verdict.

Once a Theme Sheet or component disappears, those Probe keys are stranded in the accepted baseline—the same unowned-key failure [#5608](https://github.com/facebook/astryx/pull/5608) just closed.

Please keep Probe evidence out of the release baseline, or give those keys one complete accounting and removal lifecycle.

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)

None — the lifecycle crosses promotion and release accounting, so the summary carries one representative anchor.

### EVIDENCE I DID NOT SPEND

- Exact-head focused suite: 19 files, 263/263 tests; four changed runtime scripts pass `node --check`; actionlint passes both interacting workflows.
- Exact-head Actions: CI run [33153224666](https://github.com/facebook/astryx/actions/runs/33153224666) passed every executed job; all other required contexts and statuses are green. The three component-only jobs are correctly path-skipped.
- Trust scan: unchanged lockfile/root scripts; no dependency, permission, secret, shell-expansion, public-package, or private-residue delta. The trusted workflow reads PR-head story files as data and never checks out PR code.

### TIME

TIME  total 13m  
  setup      3m  exact heads, fresh isolated checkout, public rules/wiki, trust guard  
  reading    4m  complete child delta, all #5608 review revisions, current source/workflow paths  
  measuring  4m  263 tests, 2 focused Probe probes, threshold/scope matrix, CI/security checks  
  writing    2m  presentation and two critic passes  
  waste      1m  retried one wiki-history extraction after shell word-splitting

### WHAT I COULD NOT VERIFY

- The edited `workflow_run` workflow cannot execute from PR-head YAML; its behavior is covered by exact-head actionlint, workflow-contract tests, and production-module probes rather than a PR-head workflow run.
- The protected daily release gate was not dispatched. No Storybook/browser run was needed for these non-rendering planning semantics.

## What changed before posting

Posted as drafted in the exact-head GitHub [COMMENT review](https://github.com/facebook/astryx/pull/5630#pullrequestreview-5049395503). An accidental leading blank line was removed immediately so `Semantic verdict: request changes` is literally the first line; no review words changed.
