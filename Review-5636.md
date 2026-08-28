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
