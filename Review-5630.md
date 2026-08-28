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

---

## Round 2 — exact-head delta re-review

### PR

[#5630 — fix(ci): simplify PR visual scope](https://github.com/facebook/astryx/pull/5630) by [@cixzhang](https://github.com/cixzhang)  (bucket: the maintainer)

### HEAD REVIEWED

[`c51b1b93fa6267ab5470f2af0fc2fb58564619d3`](https://github.com/facebook/astryx/commit/c51b1b93fa6267ab5470f2af0fc2fb58564619d3) — direct child of approved [#5608](https://github.com/facebook/astryx/pull/5608) head `37d70566fd5203763877d8f93f8e8469255f9005`.

### VERSIONS

LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.1

### LANE

LANE: full
WHY: this re-review changes trusted visual evidence, persisted baseline mutation, and the release authority; it must resolve the prior lifecycle block and preserve every affected path.

### PRIOR REVIEW AND CURRENT MAIN

The prior [Robohands review](https://github.com/facebook/astryx/pull/5630#pullrequestreview-5049395503) at `1fc6cbe3d65123d3c3e60e6e3c9b7a54f9838cd7` concluded that accepted Probe images entered the release baseline and then became uncapturable and unprunable. The `c51b1b9` delta fixes that finding: post-merge verification still recaptures Neutral and Probe, but promotion persists only Neutral and records Probe as reviewed current-only evidence. This round extends rather than contradicts that finding with a separate scope-lifecycle defect.

Current `main` remains `936256386b74d67f88a41adee235b91699977b2f`, already represented in the approved parent stack, and no later main commit touches the reviewed files.

### PROBLEM

WHY 1: full component/theme visual plans are too large for useful pull-request review, while truncating them makes partial evidence look complete.
WHY 2: maintainers need a compact exact-head plan and a protected full release decision without letting private Probe evidence become stable release state.
WHY 3: the scope contract must remain usable for the whole file lifecycle, including removing an opted-in story.

USER-FACING PROBLEM: a maintainer deleting a `stable-visual` story file receives a failed trusted publisher instead of a clean PR scope handoff to the release authority.
PROBLEM SEVERITY: broken task — the deletion is classified from the default-branch file after the head lookup returns 404, but the exact-head Storybook contains no matching story, so `trusted-plan` refuses the empty plan.
NEW FEATURE CASE: not a product feature — this changes internal CI scope and evidence policy.
EARLY STOP: clear — source tracing and a production-CLI reproducer establish the deletion failure independently.

VERDICT: BLOCKS — the new opt-in scope cannot remove its own story file

### SOLUTION

The trusted publisher builds a complete compact plan before budgeting it. Changed Core components use their Theme Sheet in Neutral and Probe; tagged stories use Neutral; broad or over-budget plans defer without truncation. Probe is verified again after merge but filtered before the stable baseline write. The same head-snapshot path does not represent deletion, so classification substitutes the default-branch file and asks the exact-head planner for a story that no longer exists.

SOLUTION (4 decisions · 5 runtime/workflow files, +479/−170; 12 files, +1268/−261 total)
1. Component scope uses one required Theme Sheet in Neutral and Probe, light and dark.
2. Changed `stable-visual` stories add Neutral light/dark coverage.
3. Plans warn above 24 and defer intact above 40; theme/global scope defers directly.
4. Probe remains current-only through recapture and is excluded from baseline mutation.

BURDEN: medium-high — one trusted publisher, one compact-plan helper, one changed-story projection, one current-only policy, fixed budget thresholds, and 266 focused tests.
BURDEN MATCH: proportionate except for the missing deleted-file state in the new story-scope projection.

VERDICT: BLOCKS — exact-head absence is not represented in the scope snapshot

### ARCHITECTURE

OWNER: GitHub’s exact PR head owns changed-file content and absence; the built exact-head Storybook owns current stories; the accepted baseline owns stable persisted keys.
TIER 1: trusted `workflow_run` publisher, Storybook index/tags, visual-gate config, accepted baseline, and protected release gate.
TIER 2: none.
SEAMS: file-scope classification, compact planning, trusted capture/report, acceptance, post-merge recapture/promotion, next-PR planning, release accounting, explicit prune, and capture failure.
BEHAVIOR UNIT: pure scope/planner/accounting/comparison functions plus the existing trusted workflow and acceptance CLI.
COMPLEXITY BUDGET: one exact-head scope source, one PR-plan owner, one stable-baseline owner, one removal authority, two fixed thresholds, zero substituted stale content.
ACTUAL BURDEN: 12 files; 5 runtime/workflow files +479/−170; 5 test files +770/−78; 2 docs +19/−13; no dependency, module, workflow, registry, or public API added; 19 focused files / 266 tests.
BURDEN TREND: prior reviewed head `1fc6cbe3` → current adds 38/−7 runtime lines and 201 tests to make Probe current-only; the prior baseline-membership defect contracts, but the new story-scope path remains incomplete for deletion.
RESET TRIGGER: not triggered — the prior model-level baseline finding is fixed; this is one bounded missing state in the PR scope source.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| changed story content or absence | GitHub exact PR head | `fileSnapshots` | default-branch file incorrectly substitutes for an absent head file |
| compact PR plan | exact-head Storybook index + trusted scope | capture manifest and immutable evidence | none |
| Probe current-only policy | trusted plan/config | accepted recapture plan and `reviewedCurrentOnly` decision entry | none |
| stable baseline membership | gh-pages baseline manifest | release accounting categories | none |
| removal authority | canonical protected release verdict | explicit named prune | none |

| seam | driven result |
|---|---|
| Theme Sheet | 4 exact keys: Neutral light/dark + Probe light/dark |
| `stable-visual` | 2 exact keys: Neutral light/dark |
| missing Theme Sheet | one actionable error naming the missing component |
| 121-story component | 4 shots; no truncation |
| budget | 24 captures; 25 warns; 40 captures with warning; 41 defers with all 41 counted |
| global scope | shared Core and stable-theme changes both defer |
| Neutral + Probe acceptance | both are recaptured; only Neutral is written to manifest/PNG baseline |
| next PR | Probe light/dark are regenerated with current-only policy despite no Probe baseline |
| removed Probe evidence | scoped acceptance rejects it before mutation; no Probe key exists for release accounting or prune |
| capture failure | failed verdict, zero removals |
| upsert-only | promotion decision has `promoted: [Neutral]`, `reviewedCurrentOnly: [Probe]`, `pruned: []` |
| live baseline + exact-head CI index | 974 = 882 current stable + 92 intentionally excluded + 0 legacy + 0 unclassified; zero Probe keys/files |
| deleted `stable-visual` file | 404 leaves no head snapshot; classifier falls back to base file, returns stable scope; exact-head plan is empty and production CLI exits `trusted visual plan has invalid size 0` |

The blocking path begins at [`pr-comment.yml` lines 228–238](https://github.com/facebook/astryx/blob/c51b1b93fa6267ab5470f2af0fc2fb58564619d3/.github/workflows/pr-comment.yml#L228-L238): a listed story file that is absent at the PR head reaches the literal catch `if (error.status !== 404) throw error;`, leaving no authoritative snapshot. [`visual-scope.mjs` lines 44–47](https://github.com/facebook/astryx/blob/c51b1b93fa6267ab5470f2af0fc2fb58564619d3/.github/scripts/visual-scope.mjs#L44-L47) then reads the default-branch copy.

VERDICT: BLOCKS — exact-head absence is replaced by stale default-branch content, so deletion cannot complete

### IMPACT

The prior Probe lifecycle is fixed with no stable Probe baseline or orphan. Separately, a maintainer deleting a file that contains an opted-in stable story cannot get the trusted publisher green: scope says the deleted story still exists, while the exact-head Storybook correctly says it does not.

NEW FEATURE IMPACT: not a product feature; the affected person is the maintainer changing visual evidence policy, and the observable failure is a red trusted plan before capture.

VERDICT: BLOCKS — deleting opt-in coverage is not a usable builder path

### API

No published package API change.

| | change | public? | class | doc’d? | verdict |
|---|---|---|---|---|---|
| `+` | Storybook tag `stable-visual` | internal CI/story metadata | existing Storybook tags | both READMEs + tests | BLOCKS on deleted-file lifecycle |
| `+` | scope field `stableStoryFiles: string[]` | internal immutable workflow data | existing component/theme scope | source + tests | BLOCKS because absence is not encoded |
| `+` | `baselinePolicy: 'current-only'` for Probe plan shots | internal immutable evidence metadata | private Probe contract | source + tests | clear |
| `~` | promotion filters current-only/Probe before baseline mutation | internal persisted CI policy | existing upsert-only promotion | source + tests | clear |

OSSIFICATION: no consumer surface. The internal scope field is still workflow contract; treating missing head content as base content freezes an incorrect deletion behavior into that contract.

VERDICT: BLOCKS — the changed-story scope has no correct deletion representation

### THEMING

No CSS, token, target, variable, selector, or rendered theme behavior changes. Probe remains private; Neutral remains the only PR evidence theme eligible for stable promotion.

VERDICT: clear

### BREAKING

BEHAVIOR: yes inside CI — compact scope, opt-in story coverage, defer thresholds, and current-only Probe promotion; deleting an opted-in story newly fails the trusted publisher.
API: no published package API.
VISUAL: no component/story/style pixels change.
THEME: no theme contract changes.

VERDICT: BLOCKS — the new scope behavior makes a valid story deletion fail

### PERFORMANCE & RESOURCES

EFFECTS: zero.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | none | n/a | n/a | n/a | n/a |

RENDER: no UI render path.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or lockfile delta. A 121-story component reduces to 4 shots; plans above 40 defer before browser installation and keep the full count.

VERDICT: clear

### VISUAL EVIDENCE

VISUAL CHECK: not applicable
WHY: all changed behavior is CI planning, trusted evidence, workflow orchestration, and documentation. No component, story implementation, style, or rendered output changes. Exact-head `Stable visual regression` is path-skipped and is not claimed as evidence; no Storybook server/browser was started.

VERDICT: clear

### REMEDY SEARCH

REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N

No rendered element, role, accessible state, focus path, translation, locale formatting, or directional layout changes. Exact-head `pr-a11y` and `pr-rtl` are path-skipped and are not claimed as coverage.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | BLOCKS — deleting opted-in story coverage fails trusted planning |
| SOLUTION | BLOCKS — exact-head absence is not represented |
| ARCHITECTURE | BLOCKS — default-branch content substitutes for the head source |
| IMPACT | BLOCKS — a valid builder deletion cannot complete |
| API | BLOCKS — new internal scope lacks a deletion state |
| THEMING | clear |
| BREAKING | BLOCKS — new CI regression |
| PERFORMANCE | clear |
| VISUAL | clear |
| A11Y & I18N | clear |

GOAL: partly met — the prior Probe lifecycle blocker is fixed and all requested compact-plan/budget/accounting behaviors pass, but deleting a `stable-visual` story produces false scope and a zero-plan failure.
DISPOSITION: one new scope finding blocks now. A listed story file absent at the exact head must not be classified from default-branch content; its PR path must remain non-removal-authoritative and let the protected release gate own any baseline deletion.
ADVICE: bounded outcome criteria — represent exact-head absence authoritatively; no implementation is prescribed.
AUTHOR CAN PROCEED: yes — the failure, affected state, and required outcome are deterministic.
WORST OUTCOME: “A maintainer cannot delete an opted-in visual story because trusted scope resurrects the base file and then asks exact-head Storybook to plan a story that no longer exists.” → request changes.

JUDGEMENT NEEDED: none.

comment — semantic request changes (self-authored draft)

1. [BLOCKS] Exact-head story absence is replaced with default-branch content.
   → a maintainer deleting a `stable-visual` story gets a zero-plan publisher failure instead of a release-owned removal · [`pr-comment.yml:228`](https://github.com/facebook/astryx/blob/c51b1b93fa6267ab5470f2af0fc2fb58564619d3/.github/workflows/pr-comment.yml#L228-L238)
   → confirmed independently by source tracing and an executable production-CLI reproduction. This is new in Round 2 but changes the PR’s scope contract, so re-blocking is warranted.

### REVIEW

Semantic verdict: request changes

Thanks — the Probe lifecycle from my prior review is fixed: promotion recaptures both themes but persists only Neutral, the next PR regenerates Probe evidence, and neither PR acceptance nor release accounting can prune or strand a Probe key.

One scope case still blocks undrafting. Deleting a `stable-visual` story makes the head-content request return 404; [the snapshot loop leaves that absence unrecorded](https://github.com/facebook/astryx/blob/c51b1b93fa6267ab5470f2af0fc2fb58564619d3/.github/workflows/pr-comment.yml#L228-L238), so classification falls back to the default-branch file while exact-head Storybook has no matching story. `trusted-plan` fails with `invalid size 0`, and the builder cannot remove opt-in coverage.

Please make head-file absence authoritative while keeping the protected release gate as the only removal authority.

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)

None — the defect crosses trusted head retrieval, scope classification, and exact-head planning.

### EVIDENCE I DID NOT SPEND

- Exact-head local focused suite: 19 files, 266/266 tests; six runtime scripts pass `node --check`; actionlint passes all three interacting workflows.
- Exact-head checks: 14 check-run successes + 5 documented skips; `review-required`, Vercel, and `visual-acceptance` statuses are success. [CI run 33156738791](https://github.com/facebook/astryx/actions/runs/33156738791) is green at `c51b1b9`.
- Independent lifecycle probe used production modules/CLI with capture-shaped Probe metadata (no persisted policy field): Neutral alone entered the baseline; Probe remained current-only, reappeared in the next plan, could not authorize removal, and release capture failure reported zero removals.

### TIME

TIME  total 15m
  setup      3m  rules, exact heads, trust guard, isolated code/wiki worktrees, clone/reconcile install
  reading    4m  prior #5608/#5630 rounds, delta, workflow and lifecycle source
  measuring  5m  266 tests, actionlint, syntax, live baseline/index accounting, lifecycle and deletion probes
  writing    3m  presentation, two critic passes, exact-head GitHub/wiki delivery
  waste      1m  corrected one artifact-path/accounting probe setup error

### WHAT I COULD NOT VERIFY

- The protected scheduled Release Gate was not dispatched, as requested.
- No Storybook server/browser was run; this is a non-rendering CI change, and the exact-head CI-built index was read only as data.

## What changed before posting

Posted as drafted in the exact-head GitHub [COMMENT review](https://github.com/facebook/astryx/pull/5630#pullrequestreview-5049716751); GitHub recorded `COMMENTED` at `c51b1b93fa6267ab5470f2af0fc2fb58564619d3`.
