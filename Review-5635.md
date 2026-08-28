# Review 5635 — promote accepted visuals from main

### PR
[#5635 ci: promote accepted visuals from main](https://github.com/facebook/astryx/pull/5635) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`139291a447361636a066fa5c3e6888d4248b1cbb`](https://github.com/facebook/astryx/commit/139291a447361636a066fa5c3e6888d4248b1cbb) — every claim below was verified at this exact head. Its sole parent is approved [#5631](https://github.com/facebook/astryx/pull/5631) head `29dafeba0e6cef644c36bd9e99725baa09259dfe`, whose approved parent is [#5629](https://github.com/facebook/astryx/pull/5629) head `88195bb8e6765f7fd10fd5abf7521e09d157bc42`.

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4

### LANE
LANE: full
WHY: this changes the privileged post-merge trigger, adds main-commit-to-PR discovery and a dynamic promotion matrix, moves status ownership to main, and dispatches release evidence; identity, queueing, failure, retry, and stack behavior require the full security and concurrency radius.

### PROBLEM
WHY 1: A pull-request close event can run from PR-shaped context after merge instead of beginning from the protected main commit that actually shipped.
WHY 2: Promotion can then bind reviewed pixels or failures to the wrong source identity and leave maintainers without a trustworthy post-merge result.
WHY 3: Visual acceptance is release evidence only when the reviewed PR head, the merged main commit, the accepted CI run, and the published baseline all refer to the same change.

USER-FACING PROBLEM: A maintainer merging an accepted visual change needs the exact protected-main commit to reproduce and publish those pixels, with a status and release-gate run that identify the same merge.
PROBLEM SEVERITY: broken task — a missed or misbound promotion can leave the release baseline stale or make the wrong commit appear ready.
NEW FEATURE CASE: not a product feature — this is maintainer-facing reliability work on the approved publication subsystem from [#5629](https://github.com/facebook/astryx/pull/5629) and [#5631](https://github.com/facebook/astryx/pull/5631).
EARLY STOP: clear — the approved parent stack and prior recovery failures establish the need.

VERDICT: clear

### SOLUTION
A protected-main push identifies which merged pull requests produced each new main commit, then resolves each PR head and immutable acceptance record. Accepted candidates run one at a time through the existing shared publisher, recapture the exact main result, and publish success, deferral, or failure on that main commit. A successful publication dispatches a release-gate run carrying its source identity.

SOLUTION (3 decisions · 363 added / 240 removed production/config lines of 811 total changed lines)
1. Replace normal PR-close promotion with protected-main push discovery while retaining one-PR manual recovery.
2. Carry `{pr, headSha, mergeSha, mainSha, acceptance}` through a serial matrix and revalidate immediately before the shared publisher mutates the baseline.
3. Project per-PR outcomes onto the exact main commit and add source metadata to the release-gate report.

BURDEN: high — two event paths, an inline GitHub API resolver, a dynamic matrix, privileged status/workflow dispatch, one additive report schema, and shared-queue publication with retry and cleanup.
BURDEN MATCH: proportionate for the cross-workflow identity problem, but its central automatic candidate selector lacks an executable regression boundary and the direct helper contract test is red.

VERDICT: BLOCKS — the new main-push identity route is not protected by a passing executable contract.

### ARCHITECTURE
OWNER: the promotion workflow owns post-merge source resolution and status; the approved shared publisher owns every mutation this path makes to `gh-pages`.
TIER 1: the approved [#5629](https://github.com/facebook/astryx/pull/5629)/[#5631](https://github.com/facebook/astryx/pull/5631) queue, immutable acceptance record, CI-attempt resolver, and baseline publisher.
TIER 2: none.
SEAMS: squash/rebase merges, multi-commit main pushes, manual recovery, active CI retries, concurrent promotion runs, idempotent repeat dispatch, cleanup races, release-gate publication, and terminal queue cleanup.
BEHAVIOR UNIT: inline workflow script plus `promotion-identity.mjs` utility — downstream identity validation is unit-tested, but automatic main-commit candidate selection remains embedded in YAML and unexecuted.
COMPLEXITY BUDGET: one candidate resolver, one immutable promotion item schema, one publisher owner, two trusted event paths, and one status context per promoted PR.
ACTUAL BURDEN: 5 changed files; 363 added / 240 removed production/config lines; 124 added / 84 removed test lines; 2 workflows; 1 extended identity helper; 1 additive release-report projection; 94 relevant focused tests, with 1 direct contract failure.
BURDEN TREND: approved parent `29dafeba` → current `139291a4`: the publication owner and durable acceptance/queue schemas remain flat; one main-promotion resolver, matrix projection, and release-source projection are added for the new trigger.
RESET TRIGGER: not triggered — this is the first review of this PR and the runtime model still has one acceptance source and one publication owner; the block is the missing testable boundary for its new resolver.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| merged PR/head/main identity | GitHub PR and commit APIs, validated by `resolvePullRequestIdentity` | immutable matrix item and status target | none |
| accepted evidence identity | immutable acceptance record plus `current.json` pointer | `record_rel` carried into the matrix and revalidated | none |
| baseline publication order | shared publisher tickets and holder | inherited legacy compatibility projection from the approved parent | none added here |
| release provenance | successful promotion dispatch inputs | additive `source` object in `release-gate.json` | no public-repository consumer currently treats it as authority |

| seam | driven result |
|---|---|
| live squash-merge lookup | three landed main commits each resolve to the PR whose `merge_commit_sha` exactly matches — pass |
| wrong main identity | helper rejects a PR whose merge SHA differs from the supplied main SHA — pass |
| immutable acceptance / latest CI | focused tests reject stale pointers, wrong heads/runs, tampered pixels, and superseded CI — pass |
| cleanup race / retry | local bare-remote workflow test survives preview cleanup winning the first push race — pass |
| repeat recovery | repeated promotion records one baseline decision — pass |
| shared publication | all changed promotion/report mutations call the shared publisher; no changed workflow contains a direct `git push` — pass |
| automatic candidate selection | invert the exact `merge_commit_sha` filter so the real merged PR is skipped; 29/29 workflow tests remain green — BLOCKS |
| direct identity contract | unchanged `promotion-identity.test.mjs` expects no `mainSha`; exact head returns it and fails 1 of 48 tests — BLOCKS |

VERDICT: BLOCKS — the automatic source-discovery owner can silently stop emitting promotions while every workflow-level test stays green.

### IMPACT
At this exact implementation, live GitHub data for three squash-merged main commits matches the intended PR/main identity, and accepted publication remains serialized, retried, idempotent, and terminally cleaned by the approved publisher. But a future one-character regression in the new candidate filter can make a maintainer merge an accepted visual PR and receive no baseline update, no main status, and no release-gate dispatch while the focused workflow suite stays green.
NEW FEATURE IMPACT: not a product feature — maintainers gain main-bound release evidence only if this new discovery boundary remains protected.

VERDICT: BLOCKS — the defining automatic path is currently regression-silent.

### API
No package or consumer API changes.

| | change | public? | class | doc’d? | verdict |
|---|---|---|---|---|---|
| `~` | promotion item adds `mainSha` beside PR/head/merge identity | no — repository workflow contract | existing recovery identity | workflow/test call sites | direct contract test red |
| `+` | release dispatch inputs `source`, `source_pr`, `source_main_sha` | no — repository workflow contract | release provenance | workflow descriptions | clear |
| `+` | additive `source` object in `release-gate.json` | public build artifact, not package API | release report metadata | producer only | clear; current release preflight ignores it |

OSSIFICATION: these schemas are repository automation contracts rather than installed surface. Existing release-gate fields and parent acceptance/publisher schemas remain unchanged; the new source object is additive.

VERDICT: note — schema compatibility is preserved, but the changed helper return contract has an unchanged failing direct test.

### THEMING
No CSS, tokens, theme targets, rendered elements, or style contracts change.

VERDICT: clear

### BREAKING
BEHAVIOR: normal promotion intentionally moves from merged-PR close to protected-main push; one-PR manual recovery remains, accepted records are revalidated after queueing, and success/failure moves from the contributor head to the exact main commit.
API: no installed-consumer API change; internal workflow/report additions are additive.
VISUAL: no rendered UI, story, CSS, or DOM path changes.
THEME: no theme change.

VERDICT: clear — the intended event/status behavior changes are explicit and compatible with the approved parent schemas.

### PERFORMANCE & RESOURCES
EFFECTS: zero React Effects.
RENDER: no application render path changes.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or package change.
CI cost: each protected-main push performs one associated-PR lookup per unique pushed SHA; accepted candidates run serially with a 90-minute per-job bound and the publisher’s bounded wait/retry loops.

VERDICT: clear — CI work scales with pushed commits and accepted candidates; application runtime is unchanged.

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: all five changed paths are workflow YAML, a Node identity helper, or Node tests; no UI, CSS, markup, story, or rendered component path changes.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
No rendered element, interaction, role, accessible string, locale formatting, or direction-sensitive path changes.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — the new source-identity path lacks a passing executable contract |
| ARCHITECTURE | BLOCKS — automatic candidate selection is inline and mutation-silent |
| IMPACT | BLOCKS — the whole post-merge path can disappear under green workflow tests |
| API | note — additive internal schema; direct helper test is stale/red |
| THEMING | clear |
| BREAKING | clear |
| PERFORMANCE | clear |
| VISUAL | clear — not applicable |
| A11Y & I18N | clear — not applicable |

GOAL: partly met — current code resolves three live squash merges correctly and 93/94 relevant focused tests pass, but the one direct helper test fails and the automatic exact-match selector survives an inverted filter with 29/29 workflow tests green.
DISPOSITION: executable coverage for automatic candidate discovery → blocks now; stale direct helper expectation → blocks now; Prettier failures in two changed files → blocks now; absent substantive exact-head Actions CI → post-parent-landing landing gate, separate from the code verdict.
ADVICE: bounded outcome criteria — the checked-in suite must execute main-push candidate discovery and fail when exact-match filtering, squash/rebase identity, or multi-commit selection is broken; the direct helper contract and formatting must be green.
AUTHOR CAN PROCEED: yes — add that executable boundary, update the expected `mainSha` contract, format the two files, and rerun the same focused checks.
WORST OUTCOME: “A maintainer merges an accepted visual PR and receives no baseline update, no main status, and no release-gate dispatch while focused tests stay green.” → request changes.

JUDGEMENT NEEDED: none — this is deterministic workflow verification, not an API or design decision.

request changes (self-authored semantic COMMENT; no merge or auto-merge)

1. Main-push candidate discovery is not executed by the focused suite.
   → a future filter regression can silently skip every post-merge publication while tests stay green · `.github/workflows/visual-acceptance-promote.yml:119`

### REVIEW
Semantic verdict: request changes

Thanks — moving promotion onto protected `main` and keeping publication behind the shared owner looks right.

The new [main-commit candidate resolver](https://github.com/facebook/astryx/blob/139291a447361636a066fa5c3e6888d4248b1cbb/.github/workflows/visual-acceptance-promote.yml#L119-L139) has no executable test boundary. I inverted its exact `merge_commit_sha` filter so the merged PR is silently skipped; all 29 workflow tests still passed, meaning accepted pixels, main status, and the release-gate dispatch can all disappear under green focused tests. The direct identity test is also red because `mainSha` changed its return contract, and Prettier is red in two changed files.

Could we exercise squash/rebase and multi-commit push selection through the real resolver, update the direct contract test, and format the changed files?

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None — the finding spans inline main-push discovery and its absent executable boundary.

### EVIDENCE I DID NOT SPEND
- The exact implementation’s GitHub API lookup returned exact PR/merge pairs for three recent main squash commits.
- Publisher, workflow-concurrency, and promotion-workflow suites pass 46/46; the independent direct identity suite is 47/48 because its expected return shape omits `mainSha`.
- Four inherited preview/vibe workflows still contain direct `gh-pages` pushes, but none is changed or called by this PR; every mutation in this delta routes through the approved shared publisher.

### TIME
TIME total 16m
- setup/rules: 5m — loop 1.9.1, official audit 1.14.4, parent review rounds, feedback, exact stack, and untrusted-code preflight
- worktree/install: 1m — dedicated detached exact-head worktree; lockfile-matched install with lifecycle scripts disabled
- build/server: 0m — not applicable
- browser/a11y: 0m — non-rendering change
- focused tests/checks: 4m — 94 relevant tests, actionlint, syntax, Prettier, diff-check, and `check:repo`
- code/history/probes: 4m — source identity, live merge lookups, shared publisher, retry/idempotency/cleanup, permissions, direct-writer census, and one mutation
- critique/wiki/delivery: 2m — presentation, critic pass, exact-head recheck, COMMENT, record/index update, and readback
- CI wait: 0m — no substantive Actions workflow exists for this stacked exact head
- waste: 1m — one formatter-diff attempt ran outside the repository config and was discarded

### WHAT I COULD NOT VERIFY
- A live post-merge promotion was not dispatched because it would mutate shared `gh-pages` and run the release gate.
- Substantive exact-head GitHub Actions CI has not run on this stacked draft.

## Current CI and landing gate
At exact head `139291a447361636a066fa5c3e6888d4248b1cbb`, Meta CLA, Vercel Preview Comments, and Vercel are green. Delivery triggered [Review signal run 33168074223](https://github.com/facebook/astryx/actions/runs/33168074223); both jobs skipped, so no substantive Actions workflow ran. Code review requests changes independently. After the finding is fixed, [#5629](https://github.com/facebook/astryx/pull/5629) and [#5631](https://github.com/facebook/astryx/pull/5631) must land before substantive exact-head Actions CI can run; that CI must pass before landing. No merge or auto-merge was requested.

## Focused evidence
- Exact suites: publisher/workflow tests 46/46 pass; direct identity tests 47/48 pass, with the failure at `promotion-identity.test.mjs:90` because `mainSha` is newly returned.
- Mutation: changing `pull.merge_commit_sha !== mainSha` to `===` leaves 29/29 workflow tests green while suppressing the real merged candidate.
- Formatting: repository-configured Prettier fails on `promotion-identity.mjs` and `visual-promotion-workflow.test.mjs`; its exact rewrite is 47 diff lines.
- Other checks: actionlint passes both changed workflows; all 3 changed Node files pass `node --check`; `git diff --check` and `pnpm check:repo` pass.
- Publication/security: automatic and manual paths use trusted main code, validate PR/head/main/acceptance/CI identity, serialize candidates with `max-parallel: 1`, revalidate after enqueue, and publish only through the shared queue. Permissions are scoped to read-only resolution and actions/contents/status writes in the promotion job. No changed path adds a direct `gh-pages` writer or shell-expands untrusted PR data.
- Exact CI: one skipped Review signal run with both jobs skipped; 2 green check runs and 1 green Vercel commit status only.

## What changed before posting
Posted as drafted after one critic pass.

## Delivery
GitHub review: https://github.com/facebook/astryx/pull/5635#pullrequestreview-5050734762

## Successor stack safety
[#5636](https://github.com/facebook/astryx/pull/5636) is not code-review-safe to start while this parent has a red direct test and an unprotected automatic candidate resolver. It was not inspected, started, or touched.
