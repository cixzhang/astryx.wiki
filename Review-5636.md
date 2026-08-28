# Review 5636 — protected main quality shadow workflow

### PR
[#5636 ci: add protected main quality shadow workflow](https://github.com/facebook/astryx/pull/5636) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`812558d4c6bb19e12ff95cd733d62db56119c6b5`](https://github.com/facebook/astryx/commit/812558d4c6bb19e12ff95cd733d62db56119c6b5)

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4 (the page header/history are 1.14.4; its lower “Current” line is stale at 1.14.3)

### LANE
LANE: full
WHY: this adds a privileged protected-main workflow, a public report/status contract, a new shared-publisher route, four full-suite lanes, and a future branch-required gate.

### PROBLEM
WHY 1: visual, accessibility, RTL, and forced-colors evidence is split across narrower or scheduled runs instead of one result bound to protected main.
WHY 2: a maintainer cannot tell from one exact-main signal whether the release-quality sweep completed and what debt remains.
WHY 3: the status cannot safely become release-blocking until it proves complete, current, and publication-safe.
USER-FACING PROBLEM: the maintainer deciding whether protected main is ready lacks one exact-commit quality result that distinguishes suite debt, infrastructure failure, and publication failure.
PROBLEM SEVERITY: missing capability — the repository has component checks, but not this aggregate protected-main contract.
NEW FEATURE CASE: repository owner-authored maintainer infrastructure; the PR body names the rollout and the existing 108-violation plus visual-delta debt that prevent immediate enforcement.
EARLY STOP: clear — the owner-authored need and current missing signal are explicit.

VERDICT: clear

### SOLUTION
A protected-main run resolves one main commit and checks out that exact commit in every lane. It builds Storybook once, runs the full stable visual, accessibility, RTL, and forced-colors suites, then composes one report. The report is published through the shared queue and projected as one status whose suite debt is green only in shadow mode while publication failure remains red.

SOLUTION (4 decisions · 993 production/config lines of 1,154 additions)
1. Resolve and validate an exact main ancestor for push and manual runs.
2. Build once and run the full visual (`full,theme-matrix,probe`), accessibility, RTL, and forced-colors slices.
3. Compose, publish, and project one exact-SHA aggregate report/status.
4. Keep suite debt non-blocking until one clean current-main run, with branch-protection promotion left manual.

BURDEN: high — one 530-line workflow, one 379-line reporter, one publisher operation, one versioned public report, one status context, four suite jobs, and shared-queue mutation.
BURDEN MATCH: proportionate in concept, but not yet in execution — the status is intended to become required, so incomplete artifact transfer, fail-open suite errors, and stale report projection cannot remain.

VERDICT: BLOCKS — the system can publish an incomplete or stale aggregate and fail under overlap.

### ARCHITECTURE
OWNER: `protected-main-quality.yml` owns exact-main orchestration; `main-quality-report.mjs` owns aggregation; the approved shared publisher owns `gh-pages` mutation.
TIER 1: approved publisher stack [#5629](https://github.com/facebook/astryx/pull/5629), [#5631](https://github.com/facebook/astryx/pull/5631), and [#5635](https://github.com/facebook/astryx/pull/5635); existing visual/a11y/RTL reporters; [#5608](https://github.com/facebook/astryx/pull/5608) remains baseline/pruning owner.
TIER 2: none.
SEAMS: exact push/manual SHA, build failure and skipped suites, hidden artifact paths, story-load failure, overlapping publication, rejected push, out-of-order main runs, shadow/enforced status, and future required-check promotion.
BEHAVIOR UNIT: pure reporter plus shared publisher functions, with workflow text contracts and local bare-remote tests.
COMPLEXITY BUDGET: one exact-SHA owner, one report schema, one status context, one publisher scope, four suite verdict inputs, and no baseline/pruning authority.
ACTUAL BURDEN: 6 files; 993 production/config lines; 161 test lines; 1 workflow; 1 report schema; 1 new publisher route; 1 mutable `latest` projection; 39 focused tests plus 11 forced-colors tests run locally.
BURDEN TREND: first reviewed head → current head: flat — one exact head was reviewed.
RESET TRIGGER: not triggered — the model is coherent; the findings are execution gaps at its artifact, liveness, completeness, and latest-projection seams.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| exact main identity | `resolve.outputs.main_sha` after ancestry validation | checkout refs, report SHA, status target | none |
| suite verdict | each suite’s machine report | summary Markdown and aggregate row | none intended; visual artifact is dropped |
| aggregate verdict | `main-quality.json` | HTML, step summary, commit status | none |
| publication health | publisher step outcome | failure status targeted to the Actions run | none |
| current report identity | exact SHA/run directory | `main-quality/latest` | unconditional mutable copy can regress to an older SHA |
| visual baseline membership/pruning | [#5608](https://github.com/facebook/astryx/pull/5608) | read-only `.visual-baseline` snapshot | none added here |

| seam | driven result |
|---|---|
| exact push/manual SHA | full SHA format, commit existence, and ancestry are checked; every checkout uses the resolved output — pass |
| full suite selection | visual tiers are `full,theme-matrix,probe`; accessibility and RTL are unfiltered; all 8 current forced-colors test files are listed — pass |
| skipped build-dependent jobs | aggregate defaults missing a11y/RTL to `crashed`, and missing visual JSON to `crashed` — pass in composition |
| visual artifact | upload combines `.visual-run/**` with root `visual-summary.md`; upload-artifact v7 excludes hidden paths by default, while publish expects `suites/visual/.visual-run/**` — BLOCKS |
| a11y story load failure | a zero-violation report with one `storyDetails.error` emits `status=clean` and says no violations — BLOCKS |
| shared publisher overlap | caller has `contents: write` and `statuses: write`, but no `actions: read` for `runStatus()` — BLOCKS |
| out-of-order main completion | publishing newer then older leaves both exact paths intact but rewrites `latest` to the older SHA — BLOCKS |
| publication failure | publisher failure overrides shadow mode, targets the workflow run, and fails the job — pass |
| required-check mutation | no branch-protection API, direct writer, or bypass exists; rollout is prose-only — pass |

VERDICT: BLOCKS — artifact, liveness, fail-closed, and monotonic-current-report contracts are incomplete.

### IMPACT
A maintainer can receive a protected-main status whose visual row is always `crashed`, whose a11y row says clean despite an unaudited story, or whose publication fails only when another writer is active. A bookmarked `main-quality/latest` report can also move backward to an older main commit after a slower run finishes.
NEW FEATURE IMPACT: the intended improvement is one trustworthy current-main signal; these gaps make the first rollout evidence incomplete or stale.

VERDICT: BLOCKS — the status is not yet reliable enough to promote from shadow mode.

### API
No package or installed-consumer API change.

| | change | public? | class | doc’d? | verdict |
|---|---|---|---|---|---|
| `+` | `workflow_dispatch.main_sha?: full SHA` | repository operator input | exact-ref workflow inputs | workflow description | clear |
| `+` | `gh-pages-publisher.mjs main-quality --source --sha` | repository CI CLI | approved scoped publishers | workflow and focused test | finding — caller permission/latest semantics |
| `+` | `main-quality.json` v1 + `protected-main-quality` status | public repository automation contract | release/visual reports and statuses | report HTML/summary and PR body | finding — incomplete-clean semantics |

OSSIFICATION: installed consumers cannot depend on these surfaces, but branch protection and release operators will. The status context and `latest` alias therefore need correct semantics before promotion.

VERDICT: BLOCKS — the repository automation contract can report incomplete data and a stale latest identity.

### THEMING
No CSS, token, theme target, variable, selector, story, or rendered component contract changes.

VERDICT: clear

### BREAKING
BEHAVIOR: new internal behavior; shadow mode intentionally maps suite debt to success, while publication failure remains failure. The implementation also introduces the unintended incomplete/stale cases above.
API: no package API or existing caller default changes.
VISUAL: no UI, component, CSS, DOM, or story output changes.
THEME: no theme change; current baseline is read only.

VERDICT: BLOCKS — the future required status can be green after an incomplete a11y sweep, and the visual artifact cannot reach aggregation.

### PERFORMANCE & RESOURCES
EFFECTS: zero React Effects.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | none | n/a | n/a | n/a | n/a |

RENDER: no application render path changes.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or lockfile change.
CI: one shared build, then 120-minute visual/a11y, 90-minute RTL, and 30-minute forced-colors bounds; browser install runs in three jobs. This review measured correctness, not hosted-runner cost.

VERDICT: note — high bounded CI cost is intentional; no application runtime cost or new dependency.

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: all changed paths are workflow YAML, Node CI scripts, or tests; no rendered product, component story, CSS, DOM, or visual behavior changes. The generated report defect is artifact plumbing, established without a browser.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
The workflow requests a full unfiltered a11y run, a full unfiltered RTL run, and the complete current forced-colors unit slice (8 files / 11 matching tests). RTL aggregation counts D1, D5, and curated failures. Accessibility aggregation is not fail-closed: the existing audit records story-load errors separately, the weekly summary emits `clean` from `totalViolations === 0`, and the new reporter trusts that fallback. No product strings, locale formatting, or direction-sensitive UI changed.

VERDICT: BLOCKS — an unaudited story can be projected as a clean full accessibility sweep.

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — aggregate execution is incomplete under real artifact/failure seams |
| ARCHITECTURE | BLOCKS — hidden visual data, missing liveness permission, and non-monotonic latest |
| IMPACT | BLOCKS — a maintainer can receive incomplete/stale quality evidence |
| API | BLOCKS — future required status semantics are not safe |
| THEMING | clear |
| BREAKING | BLOCKS — incomplete a11y can become green and visual data is dropped |
| PERFORMANCE | note — bounded CI-only cost |
| VISUAL | clear — not applicable |
| A11Y & I18N | BLOCKS — story errors can be clean |

GOAL: partly met — exact-SHA binding, suite scope, shadow semantics, shared-publisher use, publication-health separation, baseline read-only ownership, and no branch-protection mutation are present. Four driven/static execution seams remain incorrect.
DISPOSITION: hidden visual artifact → blocks now; missing `actions: read` → blocks now; a11y story errors projected clean → blocks now; non-monotonic `latest` → blocks now; Prettier red in four changed scripts → blocks the repository hygiene gate; absent exact-head substantive Actions CI → landing gate after parents, not a code finding.
ADVICE: bounded outcome criteria — transfer visual verdict/report explicitly; grant only Actions read access needed by queue liveness; make every incomplete suite state non-clean; update `latest` only when it remains the newest protected-main identity; format the changed scripts.
AUTHOR CAN PROCEED: yes — these criteria fix execution without changing the approved parent publisher, [#5608](https://github.com/facebook/astryx/pull/5608) baseline ownership, or branch protection.
WORST OUTCOME: “A required protected-main status can say clean after part of the full sweep never reached aggregation.” → request changes.

JUDGEMENT NEEDED: none — all findings are reproducible workflow correctness defects.

request changes (self-authored semantic COMMENT; no merge or auto-merge)

1. Visual verdict/report files are hidden from the aggregate artifact.
   → every maintainer gets a crashed visual row and fallback page even after the full visual sweep completed · `.github/workflows/protected-main-quality.yml:207`
2. The queued publisher has no Actions liveness permission and `latest` is completion-ordered rather than main-ordered.
   → overlap can fail publication, and a delayed older run can replace the current report alias · `.github/workflows/protected-main-quality.yml:416`
3. Story-load failures do not prevent an accessibility-clean aggregate.
   → a maintainer can promote a gate that never audited part of Storybook · `.github/scripts/main-quality-report.mjs:150`

### REVIEW
Semantic verdict: request changes

Thanks — exact-main binding, full scope, shadow semantics, and separate publication failure are right. Three contracts still fail:

- [The visual upload](https://github.com/facebook/astryx/blob/812558d4c6bb19e12ff95cd733d62db56119c6b5/.github/workflows/protected-main-quality.yml#L207-L216) mixes `.visual-run/**` with a root summary; upload-artifact excludes hidden paths, so aggregation gets no verdict or report.
- [The publisher job](https://github.com/facebook/astryx/blob/812558d4c6bb19e12ff95cd733d62db56119c6b5/.github/workflows/protected-main-quality.yml#L411-L418) lacks `actions: read` for queue liveness; a delayed older run can also replace `latest` after a newer report.
- [The a11y aggregate](https://github.com/facebook/astryx/blob/812558d4c6bb19e12ff95cd733d62db56119c6b5/.github/scripts/main-quality-report.mjs#L150-L158) can label an incomplete sweep clean; one story-load error with zero violations emitted `status=clean`.

Please make artifact transfer explicit, grant least privilege, keep `latest` monotonic, and fail closed on every unexecuted suite or story before promoting this context.

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None — each finding crosses producer/consumer or workflow/publisher boundaries.

### EVIDENCE I DID NOT SPEND
- Local focused suite: 3 files / 39 tests passed; forced-colors slice: 8 files / 11 matching tests passed.
- `actionlint`, five Node syntax checks, `git diff --check`, and `pnpm check:repo` passed; Prettier alone listed four changed scripts.
- Exact GitHub head has only Meta CLA, Vercel Preview Comments, and Vercel success; no substantive Actions workflow ran because the draft is stacked.

### TIME
TIME total 15m
  setup      4m  exact worktree/stack, full kit/mirrors/rubric/parent records, trust gate; warm main reused: no build needed
  reading    4m  six changed files, shared publisher, reporters, [#5608](https://github.com/facebook/astryx/pull/5608), comments/checks
  measuring  3m  39 focused + 11 forced-colors tests, static checks, artifact/race/error probes; 0 re-measures
  writing    4m  draft, critic loop, final presentation and proposed record
  waste      2m  large rule reads were repeated in smaller chunks; one combined static command stopped at expected Prettier failure

### WHAT I COULD NOT VERIFY
- No heavyweight visual/a11y/RTL sweep was run locally; exact-head GitHub Actions has not run on this stacked draft.
- No live publication or branch-protection change was dispatched because both mutate shared state.

## CURRENT CI AND LANDING GATE
At exact head `812558d4c6bb19e12ff95cd733d62db56119c6b5`, GitHub reports Meta CLA and Vercel Preview Comments green plus the Vercel status green; there are zero Actions workflow runs, so no substantive exact-head repository CI exists.

The stack remains open, mergeable, and exact: [#5629](https://github.com/facebook/astryx/pull/5629) `88195bb8` → [#5631](https://github.com/facebook/astryx/pull/5631) `29dafeba` → [#5635](https://github.com/facebook/astryx/pull/5635) `df65ecdd` → [#5636](https://github.com/facebook/astryx/pull/5636) `812558d4`. Landing is separately gated on fixing this review, landing those parents in order, rebasing/retargeting onto current `main`, and then obtaining substantive green exact-head Actions CI. No merge or auto-merge was requested.

## What changed before posting
Posted as drafted after three critic passes; the first reduced the public finding count and the second enforced the word cap.

## Delivery
GitHub review: [self-authored semantic COMMENT](https://github.com/facebook/astryx/pull/5636#pullrequestreview-5050988224)

## Round 2 — 99ef8cd8

### PR
[#5636 ci: add protected main quality shadow workflow](https://github.com/facebook/astryx/pull/5636) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`99ef8cd892fbd9a12bf5420a61a14165c967e327`](https://github.com/facebook/astryx/commit/99ef8cd892fbd9a12bf5420a61a14165c967e327) — every claim below was verified at this exact head. Its sole parent is approved [#5635](https://github.com/facebook/astryx/pull/5635) head `df65ecdd4b44e9565c3a7108d081e6facdfc09f7`, stacked on approved [#5631](https://github.com/facebook/astryx/pull/5631) head `29dafeba0e6cef644c36bd9e99725baa09259dfe` and [#5629](https://github.com/facebook/astryx/pull/5629) head `88195bb8e6765f7fd10fd5abf7521e09d157bc42`.

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4

### LANE
LANE: full
WHY: this is an exact-head re-review of a privileged protected-main workflow with prior artifact, permission, ordering, completeness, and formatting blockers; the future required-status contract and missing-artifact radius require the full lane.

### PROBLEM
WHY 1: visual, accessibility, RTL, and forced-colors evidence needs one result bound to an exact protected-main commit.
WHY 2: a maintainer cannot trust that result if an unexecuted suite, story, or transferred artifact can look clean.
WHY 3: the aggregate cannot safely become required until completeness, publication, and current-report identity all fail closed.

USER-FACING PROBLEM: the maintainer deciding whether protected main is ready needs one exact-commit quality result that distinguishes real cleanliness, known debt, incomplete execution, and publication failure.
PROBLEM SEVERITY: broken task — a clean status after part of the requested sweep was absent can promote an unverified main commit.
NEW FEATURE CASE: repository owner-authored maintainer infrastructure; the prior review established both the missing aggregate and the execution contracts it must satisfy.
EARLY STOP: clear — this re-review verifies the prior acceptance criteria at the replacement exact head.

VERDICT: clear

### SOLUTION
The workflow resolves one protected-main commit, runs four quality suites, stages their outputs into visible artifacts, and composes one report. The shared publisher stores every exact SHA/run report and advances `latest` only when the new report is newer in main history; a single status links to the report while publication failure links to the workflow run. Accessibility adds expected, audited, failed, and scan-status fields so incomplete story execution can fail closed.

SOLUTION (4 delta decisions · 682 additions / 108 deletions across 9 files)
1. Stage the complete visual capture and diff report through a non-hidden artifact and link both from the aggregate.
2. Grant the publisher `actions: read` for shared-queue liveness.
3. Persist exact SHA/run reports while ordering `latest` by main ancestry and same-SHA run id.
4. Add accessibility coverage counts/status and require them in both weekly and aggregate summaries.

BURDEN: high overall, medium in this delta — one workflow, four suite jobs, one report schema, one shared-publisher route, one mutable alias, and 47 focused workflow/script tests.
BURDEN MATCH: proportionate for the exact-main signal, but incomplete while a missing Storybook manifest can collapse the full accessibility plan to a clean zero-story scan.

VERDICT: BLOCKS — the a11y completeness source can disappear before expected work is counted.

### ARCHITECTURE
OWNER: `protected-main-quality.yml` owns exact-main orchestration; `main-quality-report.mjs` owns aggregation; the approved shared publisher owns `gh-pages` mutation; `accessibility-audit.js` owns the story manifest and per-story completion accounting.
TIER 1: the approved publisher stack [#5629](https://github.com/facebook/astryx/pull/5629), [#5631](https://github.com/facebook/astryx/pull/5631), and [#5635](https://github.com/facebook/astryx/pull/5635); existing visual/a11y/RTL reporters; [#5608](https://github.com/facebook/astryx/pull/5608) remains baseline/pruning owner.
TIER 2: none.
SEAMS: exact push/manual SHA, skipped suites, hidden artifact paths, missing or malformed Storybook index, per-story failure, out-of-order publication, same-SHA reruns, shadow/enforced status, and future required-check promotion.
BEHAVIOR UNIT: pure reporters and shared publisher functions, with workflow text contracts and local bare-remote tests.
COMPLEXITY BUDGET: one exact-SHA owner, one report schema, one status context, one publisher scope, four suite verdict inputs, one a11y manifest source, and no baseline/pruning authority.
ACTUAL BURDEN: 10 full-PR files; 1,762 additions / 35 deletions; 1 workflow; 1 report schema; 1 publisher route; 1 mutable `latest`; 47 focused script/workflow tests plus 11 matching forced-colors tests.
BURDEN TREND: `812558d4` → `99ef8cd8`: runtime/config grew 682 additions / 108 deletions to make artifacts explicit, add one ancestry comparison, and add a11y completeness accounting; no owner, workflow, baseline authority, or status context was added.
RESET TRIGGER: not triggered — the fixes preserve the original owner model; the remaining defect is the missing-manifest input to the existing completeness owner.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| exact main identity | validated `resolve.outputs.main_sha` | suite checkouts, report SHA, status target | none |
| visual result | `.visual-run` manifest/shots/verdict/report | visible `visual-result`, aggregate capture/report links | none |
| a11y expected and completed work | Storybook `index.json` plus per-story counters | report summary and aggregate row | none intended; unreadable manifest currently becomes an empty plan |
| report recency | GitHub main ancestry and same-SHA run id | mutable `main-quality/latest` | exact SHA/run reports remain immutable by path |
| baseline membership/pruning | [#5608](https://github.com/facebook/astryx/pull/5608) | read-only baseline snapshot | none added here |

| seam | driven result |
|---|---|
| visual artifact round-trip | verdict, manifest, shots, diff report, summary, and both aggregate links survive staging — pass |
| shared publisher liveness | `actions: read` is present on the publish job — pass |
| newer then older main completion | older exact SHA/run report persists while `latest` remains on the newer report — pass |
| missing suite artifacts | all four aggregate rows become `crashed`; enforced status fails and links to the report — pass |
| partial a11y report | mismatched counts or missing completeness fields become `crashed` — pass |
| missing/unreadable Storybook `index.json` | `getStories()` returns `{}`, the audit writes `0/0`, `scanStatus: complete`, and the weekly summary emits `status=clean` — BLOCKS |
| publication failure | status fails independently and links to the workflow run — pass |
| required/release mutation | no branch-protection API, release dispatch, baseline publication, or pruning authority is added — pass |

VERDICT: BLOCKS — an absent manifest is interpreted as a complete empty plan instead of a failed full-suite plan.

### IMPACT
The prior visual, permission, ordering, and formatting failures are fixed. A maintainer can still receive a clean accessibility row after the Storybook artifact directory transferred without its `index.json`, meaning zero stories were even discovered.
NEW FEATURE IMPACT: the exact-main signal becomes useful only when absence of the suite manifest is distinguishable from a legitimately empty explicitly scoped scan.

VERDICT: BLOCKS — a partial build artifact can still produce clean full-sweep evidence.

### API
No package or installed-consumer API changes.

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `+` | a11y summary fields `expectedStories`, `auditedStories`, `failedStories`, `scanStatus` | public repository report | completeness manifests | producer/summary/reporter tests | finding — the source manifest may collapse to zero |
| `+` | exact `main-quality/<sha>/<runId>/` report plus `latest` | public repository report | existing Pages reports | HTML links and publisher tests | clear |
| `+` | `protected-main-quality` status context | repository status contract | existing visual/release statuses | report and workflow | clear in shadow mode |

OSSIFICATION: installed consumers cannot depend on these repository contracts, but branch protection and release operators will; zero expected work therefore cannot mean complete on an unscoped full-suite run.

VERDICT: BLOCKS — completeness schema is present, but its manifest source still fails open.

### THEMING
No CSS, token, theme target, variable, selector, story, or rendered component contract changes.

VERDICT: clear

### BREAKING
BEHAVIOR: the prior hidden artifact, liveness, and stale-latest behaviors are fixed; full a11y still treats a missing manifest as a complete empty run.
API: no package API or existing installed caller changes.
VISUAL: no UI, component, CSS, DOM, or story output changes.
THEME: no theme change; baseline remains read only.

VERDICT: BLOCKS — future enforcement can trust a clean a11y row whose discovery phase found no manifest.

### PERFORMANCE & RESOURCES
EFFECTS: zero React Effects.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | none | n/a | n/a | n/a | n/a |

RENDER: no application render path changes.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or lockfile change.
CI: one shared build plus bounded visual, accessibility, RTL, and forced-colors jobs; this review measured correctness rather than hosted-runner cost.

VERDICT: note — high bounded CI-only cost is intentional; no application runtime cost or dependency change.

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: all changed paths are workflow YAML, Node CI scripts, or tests; no rendered product, component story, CSS, DOM, or visual behavior changes. The report and capture links were verified as file artifacts rather than pixels.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
The full audit now records expected, audited, failed, and scan status; a per-story failure and a missing/partial aggregate report become `crashed`. The discovery phase still catches an unreadable Storybook index and substitutes an empty object, so an unscoped full-library run records `0/0 complete` and emits `clean`. The explicit `--components ''` skip is a separate legitimate zero-work contract and remains covered.

VERDICT: BLOCKS — a missing/unreadable full-suite story manifest can report clean.

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — completeness source can disappear before counting |
| ARCHITECTURE | BLOCKS — absent manifest becomes an empty authoritative plan |
| IMPACT | BLOCKS — zero discovered stories can look clean |
| API | BLOCKS — completeness schema fails open at discovery |
| THEMING | clear |
| BREAKING | BLOCKS — future required status can trust zero-story clean |
| PERFORMANCE | note — bounded CI-only cost |
| VISUAL | clear — not applicable |
| A11Y & I18N | BLOCKS — missing manifest can report clean |

GOAL: partly met — visual artifact round-trip and links, `actions: read`, out-of-order monotonic `latest` with persistent exact reports, partial-report fail-closed logic, status links, and formatting all pass. An executable missing-`index.json` control produces `expectedStories: 0`, `scanStatus: complete`, and `status=clean`.
DISPOSITION: prior visual artifact blocker → resolved; prior liveness permission blocker → resolved; prior stale-latest blocker → resolved; prior per-story partial-scan blocker → resolved; prior formatting blocker → resolved; missing/unreadable full-suite manifest in the same completeness class → blocks now; substantive exact-head Actions CI → post-parent landing gate, separate from code review.
ADVICE: bounded outcome criteria — an absent, unreadable, malformed, or unexpectedly empty Storybook manifest on the unscoped full-suite path must produce a crashed report/status; preserve the explicit empty-component skip and add the missing-manifest negative test.
AUTHOR CAN PROCEED: yes — fail the discovery phase closed and cover that exact path; no publisher, baseline, status, or rollout redesign is needed.
WORST OUTCOME: “A maintainer can receive a clean accessibility result after the full sweep discovered and audited zero stories.” → request changes.

JUDGEMENT NEEDED: none — this is a reproduced fail-closed correctness defect with bounded acceptance criteria.

request changes (self-authored semantic COMMENT; no merge or auto-merge)

1. Missing or unreadable full-suite Storybook manifests become an empty successful plan.
   → a maintainer can promote a clean exact-main result even though no accessibility story was discovered or audited · `.github/scripts/accessibility-audit.js:123`

### REVIEW
Semantic verdict: request changes

The prior review's visual artifact round-trip, `actions: read`, monotonic `latest`, and formatting asks are fixed; 47 focused tests and the out-of-order and missing-suite controls pass. One a11y completeness hole remains.

When the Storybook directory exists but [`index.json` is missing or unreadable](https://github.com/facebook/astryx/blob/99ef8cd892fbd9a12bf5420a61a14165c967e327/.github/scripts/accessibility-audit.js#L115-L126), `getStories()` returns `{}`. The full audit then records `expectedStories: 0`, `scanStatus: complete`; the weekly summary emits `status=clean`. I reproduced that exact path at this head, so a partial build artifact can still look like a clean full scan.

Could we make a missing/unreadable full-suite story manifest crash the scan while preserving the explicit empty-component skip, and add that negative case?

[Full review](https://github.com/cixzhang/astryx/wiki/Review-5636)

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None — the finding crosses Storybook discovery, audit completeness, and weekly aggregation.

### EVIDENCE I DID NOT SPEND
- Missing all suite artifacts yields four `crashed` rows; shadow status links to the exact report, enforced status fails, and publication failure links to the workflow run.
- The visual round-trip retains capture manifest/shots plus report before/after/diff assets and links both directories from aggregate HTML.
- Parent heads and sole-parent chain remain exact at `88195bb8` → `29dafeba` → `df65ecdd` → `99ef8cd8`.

### TIME
TIME total 12m
  setup      4m  exact worktree, full kit/current loop/rubric, parent records, prior round, trust and CI preflight; warm main reused: no build needed
  reading    3m  exact delta, workflow, reporter, publisher, a11y producer/summary, tests, ownership and mutation boundaries
  measuring  3m  47 focused + 11 forced-colors tests, static checks, out-of-order/artifact/status/a11y controls; 0 re-measures
  writing    2m  presentation, critic pass, exact-head recheck, delivery, record and index
  waste      1m  one unavailable search command was replaced with file-scoped grep

### WHAT I COULD NOT VERIFY
- No heavyweight visual, accessibility, or RTL sweep was rerun locally; the focused artifact/completeness paths were executed instead.
- Substantive exact-head GitHub Actions CI cannot run on this stacked draft until its parents land.

## Current CI and landing gate
At exact head `99ef8cd892fbd9a12bf5420a61a14165c967e327`, Meta CLA, Vercel Preview Comments, and Vercel are green. GitHub reports zero Actions workflow runs, so no substantive exact-head repository CI exists. Code review remains blocked independently. After fixes, landing still waits for [#5629](https://github.com/facebook/astryx/pull/5629) → [#5631](https://github.com/facebook/astryx/pull/5631) → [#5635](https://github.com/facebook/astryx/pull/5635), then substantive exact-head CI. No merge or auto-merge was requested.

## Focused evidence
- Focused workflow/script Vitest: 5 files / 47 tests passed in 110.88s.
- Forced-colors slice: 8 files / 11 matching tests passed.
- Prior blockers: visible visual staging and both report links pass; publish job has `actions: read`; newer-then-older publication preserves the new `latest` and both exact reports; partial report fields become `crashed`; all 10 changed files pass Prettier.
- Negative control: an existing Storybook directory with no `index.json` writes `0/0`, `scanStatus: complete`; weekly summary emits `status=clean`.
- Missing artifacts/status links: absent suite inputs aggregate to `crashed`; shadow links to the exact report, enforced mode fails to the exact report, and publication failure links to the Actions run.
- Repository checks: actionlint passes 4 relevant workflows; 9 Node syntax checks, `git diff --check`, and `pnpm check:repo` pass.
- Separation/ownership: no required-check API, release dispatch, baseline write/prune, or direct publication path appears; [#5608](https://github.com/facebook/astryx/pull/5608) ownership is unchanged.

## What changed before posting
Posted as drafted after one critic pass.

## Delivery
GitHub review: [self-authored semantic COMMENT](https://github.com/facebook/astryx/pull/5636#pullrequestreview-5051148775)

## Round 3 — 6a94cfe5

### PR
[#5636 ci: add protected main quality shadow workflow](https://github.com/facebook/astryx/pull/5636) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`6a94cfe531313e86c873ae3d9f19121b4b7de756`](https://github.com/facebook/astryx/commit/6a94cfe531313e86c873ae3d9f19121b4b7de756) — every claim below was reverified at this exact head. Its sole parent is approved [#5635](https://github.com/facebook/astryx/pull/5635) head `df65ecdd4b44e9565c3a7108d081e6facdfc09f7`, stacked on approved [#5631](https://github.com/facebook/astryx/pull/5631) head `29dafeba0e6cef644c36bd9e99725baa09259dfe` and [#5629](https://github.com/facebook/astryx/pull/5629) head `88195bb8e6765f7fd10fd5abf7521e09d157bc42`.

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4 (the fresh page header/history are 1.14.4; its lower `Current` line is stale at 1.14.3)

### LANE
LANE: full
WHY: this is an exact-head delta re-review of a privileged protected-main workflow with a prior completeness blocker; the clean positive path and all failure classes must be executed, not inferred.

### PROBLEM
WHY 1: visual, accessibility, RTL, and forced-colors evidence needs one result bound to an exact protected-main commit.
WHY 2: a maintainer cannot trust that result if an absent or incomplete suite can look clean, or if a valid suite cannot finish.
WHY 3: the aggregate cannot safely become required until every valid full run can produce a complete report and every incomplete run fails closed.
USER-FACING PROBLEM: the maintainer deciding whether protected main is ready needs one exact-commit signal that is clean only after every expected story produced one integral result.
PROBLEM SEVERITY: broken task — a full valid accessibility run currently cannot produce any report.
NEW FEATURE CASE: repository owner-authored maintainer infrastructure; the prior rounds established the aggregate need and its completeness contract.
EARLY STOP: clear — this round verifies the bounded prior acceptance criteria and the positive control at the replacement exact head.

VERDICT: clear

### SOLUTION
The audit reads and validates Storybook's index before execution, records one result per eligible story, and gives downstream summaries enough information to reject missing, partial, duplicate, or mismatched work. The explicit empty-component PR skip remains a separate zero-work contract. In the refactor, however, the valid-index branch stopped creating its static server while later code still uses and closes it.

SOLUTION (3 delta decisions · 586 additions / 170 deletions across 6 files)
1. Classify missing, malformed, and zero-eligible full-suite indexes as crashed infrastructure.
2. Record expected, audited, failed, result, and unique-result counts and validate them in weekly and aggregate summaries.
3. Preserve explicit empty-component skips and add negative/synthetic clean tests, but omit an executed valid-index audit control.

BURDEN: medium delta, high system — six script/test files changed around one existing workflow, one report schema, two report consumers, and one browser audit runner.
BURDEN MATCH: proportionate in model, incomplete in execution — the validity checks solve the prior hole but the ordinary success path lost required initialization.

VERDICT: BLOCKS — no valid Storybook index can reach terminal success or write a report.

### ARCHITECTURE
OWNER: `accessibility-audit.js` owns Storybook discovery, execution, and completeness accounting; weekly and aggregate reporters validate its immutable report; the unchanged workflow and shared publisher retain orchestration/publication ownership.
TIER 1: approved publisher stack [#5629](https://github.com/facebook/astryx/pull/5629), [#5631](https://github.com/facebook/astryx/pull/5631), and [#5635](https://github.com/facebook/astryx/pull/5635); existing visual/a11y/RTL reporters; [#5608](https://github.com/facebook/astryx/pull/5608) retains baseline/pruning ownership.
TIER 2: none.
SEAMS: absent index, invalid JSON/schema, docs-only index, explicit empty component set, valid one-story clean run, partial/duplicate/mismatched results, exact SHA, four-suite aggregation, shadow/enforced status, artifact round-trip, monotonic latest, and publication failure.
BEHAVIOR UNIT: browser audit runner plus pure report validators exercised through their CLIs.
COMPLEXITY BUDGET: one discovery owner, one report schema, one terminal success definition, two read-only projections, no new workflow/publisher/baseline owner.
ACTUAL BURDEN: delta 6 files / +586 -170; full PR 10 files / +2215 -72; one existing workflow, one schema, one publisher route, one mutable latest alias; 56 focused script/workflow tests plus 11 forced-colors matches.
BURDEN TREND: `99ef8cd8` → `6a94cfe5`: grew by six-file completeness accounting and tests; owners, workflow count, publisher scope, status context, and baseline authority stayed flat.
RESET TRIGGER: not triggered — the completeness model remains one discovery source plus projections; the blocker is a dropped initialization step on that model's success path.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| exact main identity | validated `resolve.outputs.main_sha` | suite checkouts, report SHA, status target | none |
| expected a11y work | parsed Storybook `index.json` after eligibility filtering | `expectedStories` and scope | none |
| completed a11y work | per-story audit loop | audited/failed/result/unique counters and story details | none |
| terminal cleanliness | complete report: parsed index, expected > 0, terminal success, exact integral results, zero violations | weekly status, aggregate row and commit status | none |
| report recency | GitHub main ancestry plus same-SHA run id | exact SHA/run paths and mutable `latest` | none |
| visual baseline membership/pruning | [#5608](https://github.com/facebook/astryx/pull/5608) | read-only snapshot | none added here |

| seam | driven result |
|---|---|
| explicit `--components ''` | exits 0 with `scope=explicit-empty-components`, `0/0`, and `complete` — pass |
| missing index | exits 1 and writes `indexStatus=missing`, `scanStatus=crashed` — pass |
| malformed JSON/schema | each exits 1 and writes `indexStatus=malformed`, `scanStatus=crashed` — pass |
| zero eligible full-suite stories | exits 1 and writes parsed/crashed with an explicit error — pass |
| partial, duplicate, mismatched, malformed result | weekly and aggregate accessibility statuses are `crashed`; aggregate verdict is `crashed` — pass |
| synthetic complete 1/1 zero-violation report | weekly, suite, and aggregate are `clean` — pass |
| actual valid one-story zero-violation audit | exits 1 with `ReferenceError: server is not defined` and writes no report — BLOCKS |
| retained artifact/latest/status boundaries | unchanged from prior head; focused publisher/workflow tests pass — pass |

VERDICT: BLOCKS — the success branch uses `port` and `server` after deleting their creation.

### IMPACT
The requested negative classes now fail closed, and downstream completeness semantics are correct. But every ordinary full run with a valid Storybook index enters the browser path without a server, fails every story on the undeclared `port`, then throws again while closing the undeclared `server`; no report reaches aggregation.
NEW FEATURE IMPACT: instead of one trustworthy current-main quality result, maintainers receive a missing accessibility artifact and a crashed aggregate on every valid build, so the workflow cannot produce the clean run required to leave shadow mode.

VERDICT: BLOCKS — the intended protected-main signal cannot complete on its normal path.

### API
No package or installed-consumer API change.

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `+` | a11y summary fields `scope`, `indexStatus`, `resultStories`, `uniqueResultStories` | repository report | completeness manifest | producer/summary/reporter tests | BLOCKS — producer cannot finish a valid run |
| `~` | clean requires parsed index, expected > 0, terminal completion, exact integral results, zero violations | repository status contract | fail-closed quality gates | focused tests | clear downstream; blocked end to end |

OSSIFICATION: installed consumers cannot depend on these repository contracts, but branch protection and release operators will. The schema is bounded and coherent; the missing success-path execution must be fixed before promotion.

VERDICT: BLOCKS — report semantics are right, but the report producer cannot emit a valid complete instance.

### THEMING
No CSS, token, theme target, variable, selector, story, or rendered component contract changes.

VERDICT: clear

### BREAKING
BEHAVIOR: the prior missing-manifest case now crashes correctly, but the same refactor makes every valid-index audit crash before producing a report.
API: no package API or installed caller changes.
VISUAL: no UI, component, CSS, DOM, or story output changes.
THEME: no theme change; baseline remains read only.

VERDICT: BLOCKS — the full accessibility lane regressed from executable to universally non-terminal.

### PERFORMANCE & RESOURCES
EFFECTS: zero React Effects.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | none | n/a | n/a | n/a | n/a |

RENDER: no application render path changes.
LISTENERS/OBSERVERS: the audit's local HTTP server is intended to live for one run and close afterward; at this head it is never created.
LAYOUT: none.
BUNDLE: no dependency or lockfile change.
CI: one shared build plus bounded visual, accessibility, RTL, and forced-colors jobs; no hosted suite ran on this stacked exact head.

VERDICT: note — bounded CI-only cost is unchanged; the server lifecycle is a correctness block, not a performance finding.

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: all delta paths are Node CI scripts and tests; no product render, component story, CSS, DOM, or theme output changed. The browser probe exercised audit control flow, not product pixels.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
Missing, malformed, zero-eligible, partial, duplicate, mismatched, and malformed-result cases now become crashed; a synthetic complete 1/1 zero-violation report becomes clean. An actual valid one-story fixture cannot be audited because the static server initialization was deleted. The explicit empty-component skip remains correct. No user-facing strings, locale formatting, or direction-sensitive product UI changed.

VERDICT: BLOCKS — the full accessibility suite cannot execute any eligible story.

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — ordinary success-path initialization was deleted |
| ARCHITECTURE | BLOCKS — producer cannot emit its valid schema |
| IMPACT | BLOCKS — every valid full audit crashes |
| API | BLOCKS — repository status contract has no producible clean instance |
| THEMING | clear |
| BREAKING | BLOCKS — valid-index audit execution regressed |
| PERFORMANCE | note — bounded CI-only cost |
| VISUAL | clear — not applicable |
| A11Y & I18N | BLOCKS — no eligible story can execute |

GOAL: partly met — all requested negative and downstream-integrity classes fail closed, explicit empty scope is preserved, and the synthetic clean report is clean. The required executable clean positive case exits 1 with an undeclared-server error and no report.
DISPOSITION: prior missing/unreadable manifest blocker → resolved; malformed and zero-eligible manifest classes → resolved; partial/duplicate/mismatched result classes → resolved; actual clean positive execution → blocks now; retained publisher/status/ownership boundaries → pass; substantive exact-head Actions CI → separate post-parent landing gate.
ADVICE: bounded outcome criteria — start the static server after index validation and before browser execution, close only the server that was created, and add an executed valid-index test proving exit 0, terminal 1/1 completeness, one integral result, and zero violations/clean semantics.
AUTHOR CAN PROCEED: yes — the failed path and acceptance criteria are exact; no publisher, report-schema, baseline, status, or rollout redesign is needed.
WORST OUTCOME: “Every valid protected-main accessibility run crashes before producing the report the aggregate is meant to trust.” → request changes.

JUDGEMENT NEEDED: none — the regression is independently established by the exact delta and an executed one-story fixture.

request changes (self-authored semantic COMMENT; no merge or auto-merge)

1. [BLOCKS] The valid-index branch deleted the static server initialization but still uses `port` and closes `server`.
   → every protected-main run with eligible stories exits 1 and writes no accessibility report · `.github/scripts/accessibility-audit.js:199`

### REVIEW
Semantic verdict: request changes

Our prior review asked for fail-closed Storybook discovery. Missing, malformed, zero-story, partial, duplicate, and mismatched inputs now become `crashed`, and the explicit empty-component skip remains correct.

But that completeness ask is only partly resolved: [the valid-index branch now reaches browser execution without starting Storybook](https://github.com/facebook/astryx/blob/6a94cfe531313e86c873ae3d9f19121b4b7de756/.github/scripts/accessibility-audit.js#L199-L265). It still reads `port` and closes `server`; my one-story zero-violation fixture exits 1 with `ReferenceError: server is not defined` and writes no report. The 56 focused tests pass because none executes a valid index.

Could we restore server startup after index validation and add an executed positive test proving terminal 1/1 clean semantics?

[Full review](https://github.com/cixzhang/astryx/wiki/Review-5636)

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None — the root cause spans index validation, browser execution, and lifecycle cleanup.

### EVIDENCE I DID NOT SPEND
- Visual artifact round-trip/links, `actions: read`, monotonic `latest` with persistent exact reports, exact SHA, four suites, shadow mode, publication failure, and [#5608](https://github.com/facebook/astryx/pull/5608) ownership remain unchanged from `99ef8cd8`; focused tests pass.
- Focused workflow/script Vitest: 5 files / 56 tests; forced-colors slice: 8 files / 11 matching tests.
- Structural actionlint, nine Node syntax checks, Prettier on all 10 PR files, `git diff --check`, and `pnpm check:repo` pass. Default actionlint also reports the repository-specific custom runner label and one SC2086 info diagnostic on the unchanged workflow.

### TIME
TIME total 11m
  setup      3m  trust-first diff, exact detached worktree/install, fresh kit/current loop/rubric/parent/prior records; warm main reused: no build needed
  reading    3m  exact six-file delta, producer/consumer contracts, retained workflow/publisher boundaries
  measuring  3m  56 focused + 11 forced-colors tests, seven negative/synthetic cases, two actual CLI controls, static/repository checks; 0 re-measures
  writing    2m  presentation, critic pass, exact-head delivery and record preparation
  waste      1m  stale rubric remote-tracking ref and unconfigured actionlint runner labels were corrected

### WHAT I COULD NOT VERIFY
- No heavyweight full visual, accessibility, or RTL sweep was run; the valid one-story browser path and every requested completeness/status class were driven instead.
- No substantive exact-head GitHub Actions run exists on this stacked draft.

## Current CI and landing gate
At exact head `6a94cfe531313e86c873ae3d9f19121b4b7de756`, Meta CLA, Vercel Preview Comments, and Vercel are green. GitHub reports zero Actions workflow runs, so substantive exact-head repository CI is absent. Code review is independently blocked by the clean-path crash.

Landing remains separate: after a fixed exact head passes re-review, [#5629](https://github.com/facebook/astryx/pull/5629) → [#5631](https://github.com/facebook/astryx/pull/5631) → [#5635](https://github.com/facebook/astryx/pull/5635) must land in order, this PR must retarget/rebase onto current `main`, and substantive exact-head Actions CI must pass. No merge or auto-merge was requested.

## Focused evidence
- Actual audit controls: explicit empty components exit 0 as `0/0 complete`; missing index, malformed JSON/schema, and docs-only/zero-eligible index each exit 1 with a crashed report; valid one-story index exits 1 with `server is not defined` and no report.
- Report semantics: missing/malformed/zero-eligible, partial, duplicate, mismatched, and malformed per-story results yield weekly `crashed`, suite `crashed`, aggregate `crashed`; complete parsed 1/1 zero-violation report is clean. Shadow mode keeps suite debt non-blocking by design; publication failure remains independently red.
- Retained invariants: artifact round-trip and links, `actions: read`, ancestry/run-id monotonic `latest`, exact SHA, four suites, shadow mode, no branch/release mutation, shared publisher, and [#5608](https://github.com/facebook/astryx/pull/5608) ownership are unchanged from the prior reviewed head.
- Tests/checks: 56/56 focused workflow/script tests and 11/11 forced-colors matches pass; structural actionlint, nine Node syntax checks, Prettier, diff-check, and `check:repo` pass. Default actionlint emits expected custom-runner diagnostics plus SC2086 info on the unchanged workflow.

## What changed before posting
One critic pass added the explicit prior-review reconciliation and marked the finding that carries the verdict; no substantive finding changed.

## Delivery
GitHub review: [self-authored semantic COMMENT](https://github.com/facebook/astryx/pull/5636#pullrequestreview-5051292239)

## Round 4 — 218a4a2b

### PR
[#5636 ci: add protected main quality shadow workflow](https://github.com/facebook/astryx/pull/5636) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`218a4a2b98d04fb293ff01bb889042ec903a35c3`](https://github.com/facebook/astryx/commit/218a4a2b98d04fb293ff01bb889042ec903a35c3) — every claim below was verified at this exact head. Its sole parent remains approved [#5635](https://github.com/facebook/astryx/pull/5635) head `df65ecdd4b44e9565c3a7108d081e6facdfc09f7`, stacked on approved [#5631](https://github.com/facebook/astryx/pull/5631) head `29dafeba0e6cef644c36bd9e99725baa09259dfe` and [#5629](https://github.com/facebook/astryx/pull/5629) head `88195bb8e6765f7fd10fd5abf7521e09d157bc42`.

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4

### LANE
LANE: full
WHY: this is an exact-head re-review of a privileged protected-main workflow with three prior correctness rounds; executable browser/server lifecycle, fail-closed report projection, retained publication invariants, and future required-status semantics exclude the fast lane.

### PROBLEM
WHY 1: protected main needs one exact-commit result covering the full visual, accessibility, RTL, and forced-colors sweep.
WHY 2: a maintainer cannot trust that result if the ordinary valid-index path crashes or an execution failure becomes clean.
WHY 3: that signal cannot safely become required until its producer emits a complete report on success and a non-clean report on every incomplete path.
USER-FACING PROBLEM: the maintainer deciding whether protected main is ready needs one current result that distinguishes real cleanliness, known debt, incomplete execution, and publication failure.
PROBLEM SEVERITY: broken task — at the prior head every valid accessibility run crashed before producing the report the aggregate trusts.
NEW FEATURE CASE: repository-owner maintainer infrastructure; the missing aggregate and its rollout need were established in Round 1.
EARLY STOP: clear — this round verifies the exact acceptance criteria from our Round 3 review.

VERDICT: clear

### SOLUTION
The audit validates its Storybook manifest before opening local infrastructure. A valid plan then starts one server and one browser, records every story result, writes the report atomically, and closes resources in `finally`. Discovery, scan, browser, or server failures produce a complete non-clean record for downstream summaries rather than disappearing or becoming clean.

SOLUTION (1 delta decision · 59 runtime lines / 66 test lines)
1. Restore the production server/browser lifecycle after index validation, make startup failure reportable, write reports atomically, and cover the executable clean and bind-failure paths.

BURDEN: medium — one local server and one browser per audit, one atomic report writer, no new owner/schema/workflow, and two focused integration cases.
BURDEN MATCH: proportionate — the prior normal path was universally broken, and the fix stays inside the existing audit producer.

VERDICT: clear

### ARCHITECTURE
OWNER: `accessibility-audit.js` owns Storybook discovery, local serving, per-story execution, and the terminal accessibility report; existing summary/report modules own projections.
TIER 1: approved shared publisher stack [#5629](https://github.com/facebook/astryx/pull/5629), [#5631](https://github.com/facebook/astryx/pull/5631), and [#5635](https://github.com/facebook/astryx/pull/5635); [#5608](https://github.com/facebook/astryx/pull/5608) remains the visual baseline/pruning owner.
TIER 2: none.
SEAMS: valid Storybook index, missing/malformed/zero-eligible index, per-story scan failure, server bind failure, partial/duplicate/mismatched result projection, visual artifact transfer, out-of-order publication, shadow status, and publication failure.
BEHAVIOR UNIT: executable audit CLI plus pure summary/publisher functions — the production entry point and every retained projection are focused-testable.
COMPLEXITY BUDGET: one audit producer, one report schema, one server/browser lifecycle, existing four-suite aggregate, and zero new baseline or branch-protection authority.
ACTUAL BURDEN: delta 2 files, +114/−11; full PR 10 files, +2325/−79; one workflow, one report schema, one publisher route, one mutable `latest`, 58 focused script/workflow tests plus 11 forced-colors matches.
BURDEN TREND: first reviewed head `812558d4` → current grew to close artifact, completeness, publication-order, and executable-lifecycle failures; Round 3 `6a94cfe5` → current adds only the missing lifecycle and its integration controls, with no new owner or durable representation.
RESET TRIGGER: not triggered — the repair restores the existing producer lifecycle and adds no owner, registry, policy copy, workflow, or parallel truth.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| exact main identity | validated `resolve.outputs.main_sha` | suite checkouts, report SHA, status target | none |
| expected accessibility work | parsed Storybook index after eligibility filtering | `expectedStories` and scope | none |
| completed accessibility work | per-story production audit loop | audited/failed/result/unique counters and details | none |
| terminal cleanliness | complete report with parsed non-empty index and exact integral results | weekly status, aggregate row, commit status | none |
| report recency | GitHub main ancestry plus same-SHA run id | exact SHA/run paths and mutable `latest` | none |
| visual baseline membership/pruning | [#5608](https://github.com/facebook/astryx/pull/5608) | read-only baseline snapshot | none added here |

| seam | driven result |
|---|---|
| prior valid one-story path | actual production CLI exits 0; parsed 1/1 result, zero failures/violations, `scanStatus=complete`; weekly and aggregate are clean — pass |
| server lifecycle | the executable clean case can immediately run twice; independent process tracking saw no surviving descendants and port 6007 was free after exit — pass |
| injected per-story scan exception | production CLI exits 1, writes 0/1 audited + 1 failed + `scanStatus=incomplete`; weekly and aggregate statuses are `crashed`; no descendants/listener remain — pass |
| occupied server port | production CLI exits 1, writes parsed 1-story `scanStatus=crashed`; weekly and aggregate statuses are `crashed`; no listener remains after the owned blocker closes — pass |
| explicit `--components ''` | exits 0 as the intentional `0/0 complete` scoped skip — pass |
| missing/malformed/zero-eligible index | each exits 1 and writes a crashed report — pass |
| partial/duplicate/mismatched/malformed result | weekly and aggregate accessibility statuses remain `crashed` — pass |
| visual artifact + exact/latest publisher | visible capture/report round-trip, immutable exact path, ancestry/run-id monotonic `latest`, and shared queue tests pass — pass |
| exact SHA/four suites/shadow/publication boundaries | workflow stays exact-SHA, four-suite, shadow-only for suite debt; publication failure remains red; no branch-protection, release, baseline-write, or prune mutation — pass |

VERDICT: clear

### IMPACT
The previous normal-path crash is fixed. A maintainer can now receive a complete accessibility row from a real valid Storybook run, while scan and server failures remain visibly non-clean and cannot be promoted as a successful full sweep.
NEW FEATURE IMPACT: the protected-main report now has one executable clean instance and explicit failed instances, making its later shadow-to-required rollout evidence meaningful.

VERDICT: clear

### API
No package or installed-consumer API change. The existing repository report contract gains no field or owner in this delta; the producer can now emit its already-reviewed valid instance.

OSSIFICATION: the report and status context remain repository automation contracts, not installed surface; this delta restores their existing semantics rather than adding a concept.

VERDICT: clear

### THEMING
No CSS, token, theme target, variable, selector, story, or rendered component contract changes.

VERDICT: clear

### BREAKING
BEHAVIOR: fixes the prior universal valid-index crash; explicit empty scope and all fail-closed classes retain their reviewed behavior.
API: no package API or installed caller change.
VISUAL: no UI, component, CSS, DOM, story output, or report styling change in this delta.
THEME: no theme change; the visual baseline remains read only.

VERDICT: clear

### PERFORMANCE & RESOURCES
EFFECTS: zero React Effects.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | none | n/a | n/a | n/a | n/a |

RENDER: no application render path changes.
LISTENERS/OBSERVERS: one local HTTP listener and one Playwright browser exist only for a non-empty validated audit; both close in `finally`. Clean and scan-failure probes left zero descendants and no listener.
LAYOUT: none.
BUNDLE: no dependency or lockfile change.
CI: one shared build and the existing bounded four-suite jobs; no additional hosted lane or retry loop is added.

VERDICT: note — the intended CI-only browser/server cost is unchanged and its cleanup is now driven.

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: the delta changes Node CI control flow and tests only; it writes no CSS/DOM/story/product pixels and changes no report presentation.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
The production audit now executes a real eligible story and produces 1/1 complete zero-violation evidence. Missing, malformed, zero-eligible, partial, duplicate, mismatched, scan-failure, and server-failure paths remain non-clean; the intentional empty-component skip remains separate. No product string, locale, or direction behavior changes.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | clear |
| ARCHITECTURE | clear |
| IMPACT | clear |
| API | clear |
| THEMING | clear |
| BREAKING | clear |
| PERFORMANCE | note — bounded CI-only lifecycle, cleanup driven |
| VISUAL | clear — not applicable |
| A11Y & I18N | clear |

GOAL: met — the actual production CLI reaches terminal 1/1 clean, scan and bind failures write non-clean reports that project as crashed, and cleanup leaves no listener or descendants.
DISPOSITION: Round 3 valid-index/server blocker → resolved; prior missing/malformed/zero/partial/duplicate/mismatch and publication invariants → retained; substantive exact-head Actions CI → landing gate after parent stack, not a code finding.
ADVICE: omitted — the exact acceptance criteria are satisfied and no negative finding remains.
AUTHOR CAN PROCEED: yes — code review is clear at this exact head; landing still requires the approved parent stack and substantive exact-head Actions CI.
WORST OUTCOME: none found → approve.

JUDGEMENT NEEDED: none — bounded correctness repair against the existing contract.

approve (self-authored semantic COMMENT; no merge or auto-merge)

### REVIEW
Semantic verdict: approve

We asked for an executable valid-index path; this head reaches 1/1 clean, keeps scan/bind failures non-clean, and leaves no listener or descendants. Parents and exact-head Actions CI still gate landing.

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None.

### EVIDENCE I DID NOT SPEND
- The clean production fixture propagated through weekly summary and the four-suite aggregate as `clean`; scan and bind failures propagated as `crashed`.
- Exact visual capture/report publication, monotonic `latest`, shared queue, publication-failure status, shadow semantics, and [#5608](https://github.com/facebook/astryx/pull/5608) ownership remain covered by the retained focused suite.
- Current `main` has not touched the PR-owned runner/report/workflow files since Round 3.

### TIME
TIME total 10m
  setup      2m  trust-first diff, exact detached worktree, current kit/rubric/parent/prior records, seeded dependencies; warm main reused: yes
  reading    3m  exact two-file delta plus producer/summary/workflow/publisher contracts
  measuring  3m  58 focused + 11 forced-colors tests, three production runner paths, downstream projections, resource checks, static/repository gates; 0 re-measures
  writing    2m  presentation, critic pass, exact-head comment and wiki/index record
  waste      1m  first bind-failure probe used an IPv4-only blocker and the first syntax loop quoted its file list incorrectly; both were corrected

### WHAT I COULD NOT VERIFY
- No heavyweight full visual, accessibility, or RTL sweep was run; the exact production runner lifecycle and every requested completeness/status class were driven instead.
- No substantive exact-head GitHub Actions run exists on this stacked draft.

## Current CI and landing gate
At exact head `218a4a2b98d04fb293ff01bb889042ec903a35c3`, Meta CLA, Vercel Preview Comments, and Vercel are green. GitHub reports zero Actions workflow runs, so substantive exact-head repository CI remains absent.

Landing remains separate: approved [#5629](https://github.com/facebook/astryx/pull/5629) → [#5631](https://github.com/facebook/astryx/pull/5631) → [#5635](https://github.com/facebook/astryx/pull/5635) must land in order, this PR must retarget/rebase onto current `main`, and substantive exact-head Actions CI must pass. No merge, auto-merge, branch-protection change, release action, baseline mutation, or Automation enablement was requested or performed.

## Focused evidence
- Production integration: actual Chromium audit of one valid Storybook story exits 0 and writes parsed 1/1 complete, one integral result, zero failures/violations; weekly summary and aggregate both say clean.
- Failure integration: injected axe scan failure exits 1 with an incomplete report; occupied-port startup exits 1 with a crashed report; both downstream summaries/aggregates say crashed, and both leave no owned listener or descendant.
- Completeness: explicit empty scope passes; missing index, malformed JSON/schema, zero eligible stories, partial execution, duplicate IDs, mismatched counts, and malformed results cannot become clean.
- Retained invariants: visible visual artifact round-trip and links, exact SHA, four suites, shadow-only debt, independently red publication failure, immutable exact reports, ancestry/run-id monotonic `latest`, shared publisher, [#5608](https://github.com/facebook/astryx/pull/5608) baseline ownership, and no branch/release mutation.
- Tests/checks: 58/58 focused workflow/script tests and 11/11 forced-colors matches pass; actionlint, nine Node syntax checks, Prettier, diff-check, and `check:repo` pass.

## What changed before posting
One critic pass confirmed the prior-review reconciliation, exact-head scope, clean/non-clean claim wording, approval length, public-safe content, and separate CI landing gate. Posted as drafted.

## Delivery
GitHub review: [self-authored semantic COMMENT](https://github.com/facebook/astryx/pull/5636#pullrequestreview-5051504336)
