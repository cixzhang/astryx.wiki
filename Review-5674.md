# Review 5674 — route remaining gh-pages writers through publisher

### PR
[#5674 ci: route remaining gh-pages writers through publisher](https://github.com/facebook/astryx/pull/5674) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`574ee795b0eff2aded1da1d5537583cd816d439a`](https://github.com/facebook/astryx/commit/574ee795b0eff2aded1da1d5537583cd816d439a) — every claim below was verified at this exact head. It is a one-commit change on current `main` parent `20cf2b575d162a2c825b1511922f049023dfb352`.

Replacement provenance: this commit has stable patch id `fdd2a560785be2d100d6d549d2b9d00973508887`, identical to the [approved #5633 head `051e991c0d8de7f9b17991d81ec27d076141c30b`](https://github.com/facebook/astryx/pull/5633#pullrequestreview-5050545236). Both commits change the same 10 paths and every resulting blob id is identical. Their parent trees differ on 293 unrelated paths and on zero reviewed paths.

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4

### LANE
LANE: full
WHY: this is an exact-head replacement revalidation of a privileged multi-workflow publication migration with prior review provenance, trusted API state, global serialization, destructive compaction, retention, and clean-runner CI behavior.

PRIOR REVIEW RECONCILIATION: [#5633 Round 3](https://github.com/cixzhang/astryx/wiki/Review-5633#round-3--051e991c) concluded `Semantic verdict: approve` at `051e991c`, with one non-blocking same-name byte-assertion note. This replacement is semantically identical, but this review reverses that verdict because the combined compaction→cleanup sequence and clean-runner CI expose blockers the earlier round did not exercise.

### PROBLEM
WHY 1: Preview, cleanup, compaction, and vibe-report writers mutate overlapping `gh-pages` state and need one reliable publication authority.
WHY 2: A stale identity, concurrent writer, lost subtree, failed compaction, or ineffective retention policy leaves maintainers with missing or stale evidence and an ever-growing branch.
WHY 3: Maintainers rely on every preview and report matching its eligible run while old bulk data is actually retired and shared publication remains recoverable.

USER-FACING PROBLEM: A maintainer inspecting repository previews or reports can receive stale content, failed maintenance, or retained screenshot bulk even though the workflows report a centralized reliability policy.
PROBLEM SEVERITY: broken task — exact CI proves the weekly compactor cannot create its commit in a clean runner, and the scheduled compaction/cleanup sequence prevents stale screenshot age from maturing.
NEW FEATURE CASE: not a product feature — this completes the repository-owned publication migration previously reviewed on [#5633](https://github.com/facebook/astryx/pull/5633).
EARLY STOP: clear — the need and prior design are established; this run revalidates the replacement and its integrated operating states.

VERDICT: clear

### SOLUTION
Every writer is meant to enter one durable queue, mutate only its owned subtree, retry from the latest `gh-pages` tip, and release both rollout authorities. Trusted workflow code resolves preview eligibility from GitHub state, while report publication keeps current local bytes authoritative and cleanup applies the retention policy. Whole-tree compaction should preserve current content, remove terminal migration state, and remain able to run in the clean hosted environment.

SOLUTION (4 runtime decisions · 10 files / +1,198 −572)
1. Resolve automatic preview identity/readiness through trusted API state, cross-check artifacts, and recheck before invoking publication.
2. Route automatic/manual previews and cleanup through isolated subtree writers with bounded retry.
3. Route vibe report and screenshot publication through the same publisher, preserving current-source precedence and unrelated old paths.
4. Acquire exclusive whole-tree publication for compaction, remove terminal migration state, and retain an active shared successor.

BURDEN: high — five workflows, one shared publisher, two queue roots, trusted API/artifact boundaries, full-history retention, whole-tree compaction, and 44 focused tests.
BURDEN MATCH: proportionate in ownership, but incomplete in operation — compaction cannot commit in a clean runner, and its root commit erases the history used as the retention clock.

VERDICT: BLOCKS — the two scheduled maintenance operations cannot jointly satisfy their production contract.

### ARCHITECTURE
OWNER: the shared `gh-pages` publisher owns publication order and mutations; trusted default-branch workflows own preview identity; one compaction-independent source must own screenshot age.
TIER 1: the shared run-id FIFO, temporary same-commit legacy projection, and Actions run liveness established by the preceding publisher stack.
TIER 2: none.
SEAMS: current/draft/closed/stale/wrong-repository preview state, API failure, forged/missing artifacts, same-name and remote-only report files, rejected pushes, 29/30/31-day retention, weekly root compaction, clean runner identity, terminal queue cleanup, and active successor preservation.
BEHAVIOR UNIT: pure utility/module plus workflow contract — exact functions were driven against isolated bare remotes and exact workflow scripts were executed with mocked API/artifact states.
COMPLEXITY BUDGET: one publication authority, one trusted preview identity source, one compaction-independent screenshot-age source, one owner per subtree, and hermetic tests that require neither developer credentials nor global Git config.
ACTUAL BURDEN: 10 files; +1,198 −572; 5 changed workflows; 1 publisher module; 2 queue roots; 44 focused tests. Screenshot age is inferred from path commit history that weekly parentless compaction rewrites, and compaction invokes `commit-tree` without the identity configuration every other writer uses.
BURDEN TREND: approved `051e991c` → replacement `574ee795` is flat — stable patch ids, changed paths, and all 10 final blobs are identical; the new parent changes 293 unrelated paths and zero reviewed paths.
RESET TRIGGER: not triggered — one model-level source conflict and one clean-runner wiring defect have direct contraction criteria inside the existing publisher.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| preview PR/head/repository/readiness | trusted Pull Requests API matched to `workflow_run`, then rechecked before the publish command | artifact PR/head/run cross-check | none |
| publication order | shared run-id FIFO with temporary same-commit legacy projection | run id/scope logs | no payload writer outside the publisher |
| report screenshot bytes | current report source | old remote paths fill source-absent paths | none |
| screenshot retention age | `git log` path timestamp | deletion plan | weekly parentless compaction replaces that timestamp — BLOCKS |
| compaction commit identity | expected bot identity | root commit author/committer | clean runner has no configured identity — BLOCKS |
| terminal migration state | compacted tree after removing the current turn and legacy root | one-commit history | active shared successor tickets preserved |

| seam | driven result |
|---|---|
| trusted current PR / associated-commit fallback | exact PR/head/ref/repository resolves and proceeds — pass |
| failed CI / draft / closed / stale head / stale ref / wrong repository | initial and final scripts reject or clean-skip as intended — pass |
| API failure | both trusted API stages fail closed; no ready output authorizes publication — pass |
| forged or missing artifact metadata | valid identity proceeds, missing metadata clean-skips, and wrong PR/head/run or invalid hash rejects — pass |
| final readiness order | artifact presence precedes final API recheck and the publish step consumes only `final-preview.ready` — pass at the workflow-step boundary |
| same-name report screenshot | current `local-new` wins over `remote-old`; `remote-only` survives — pass |
| rejected report/preview push and repeat publication | concurrent unrelated writes survive a fresh-tip retry; the second identical publication is a no-op — pass |
| retention without compaction | 31-day screenshot subtree deletes; exact-30-day and 29-day screenshots, report HTML, live preview, baseline, and concurrent write survive — pass |
| retention after scheduled compaction | a July 1 screenshot compacted August 28 survives August 29 cleanup because its path timestamp becomes August 28 — fail |
| compaction state/exclusivity with identity available | dual holders serialize, terminal legacy/current state clears, active successor and all unrelated subtrees survive a stale-lease retry, final history has one commit — pass |
| compaction on a clean runner | `git commit-tree` fails with `Author identity unknown` — fail in exact CI and a scrubbed local environment |
| workflow permissions | cleanup, compaction, and vibe screenshot jobs each retain `actions: read` plus required contents access — pass |
| writer census | all six migrated files contain zero executable direct `gh-pages` writers; payload pushes exist only in the shared publisher, with the approved legacy module limited to rollout queue metadata — pass |

VERDICT: BLOCKS — retention age and weekly compaction have incompatible authorities, and the compactor depends on undeclared ambient Git identity. Use one age source that survives compaction, configure compaction identity explicitly, and keep the new tests hermetic.

### IMPACT
The weekly compaction job fails before publishing on a clean runner. Even when an identity is supplied, every compaction makes all surviving screenshot paths appear newly written, so the daily cleanup can never age them past 30 days while weekly compaction continues. Exact-head CI also remains red because one new queue test invokes the real unauthenticated GitHub CLI instead of its fixture.
NEW FEATURE IMPACT: not a new feature — maintainers should receive reliable bounded `gh-pages` storage, but compaction and retention do not yet provide it.

VERDICT: BLOCKS — scheduled maintenance fails or defeats the policy it is meant to preserve.

### API
No installed-consumer or package API changes. Repository-only publisher commands add preview, cleanup, vibe report/screenshot, and compaction operations behind the established queue.

| | change | public? | class | doc’d? | verdict |
|---|---|---|---|---|---|
| `+` | repository publication commands and workflow outputs | no — CI/operator surface | existing shared publisher family | CLI usage and workflows/tests | note — runtime blockers are owned by architecture/behavior |

OSSIFICATION: installed consumers cannot depend on this surface, but repository automation does. The age source and clean-runner identity must be explicit before every remaining writer depends on them.

VERDICT: note — installed-consumer API is unchanged; runtime defects are owned by ARCHITECTURE and BREAKING.

### THEMING
No component CSS, token, theme target, variable, style contract, rendered element, or visual state changes; exact changed-file scans returned zero style hits.

VERDICT: clear

### BREAKING
BEHAVIOR: yes — the migrated weekly compaction job fails without ambient Git identity, and successful weekly compaction prevents the 30-day screenshot deletion condition from becoming true.
API: no installed-consumer API change.
VISUAL: no component/story render change; report files are publication payload and were verified by exact bytes.
THEME: no theme change.

VERDICT: BLOCKS — existing maintenance workflows no longer meet their claimed runtime behavior.

### PERFORMANCE & RESOURCES
EFFECTS: zero.
RENDER: no application render path change.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or package change.
CI/runtime cost: full-history cleanup is bounded by weekly compaction, but that compaction currently resets the very path age cleanup reads. Focused tests complete in about 96 seconds locally.

VERDICT: clear — no application-runtime regression; the retention defect is correctness/ownership, not measured performance.

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: all 10 changed paths are workflow YAML, shell/Node publication code, tests, or a repository tool. The exact diff has zero style/DOM/ARIA/i18n hits; payload correctness was checked by file bytes.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
No rendered component, interaction, role, accessible string, locale formatting, or direction-sensitive behavior changes; the structural scan returned zero render/a11y hits.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — maintenance operations do not jointly work |
| ARCHITECTURE | BLOCKS — retention clock is destroyed by its compactor; identity is ambient |
| IMPACT | BLOCKS — compaction fails and retained screenshots never age out |
| API | note — internal repository commands only; runtime blockers are carried elsewhere |
| THEMING | clear |
| BREAKING | BLOCKS — scheduled maintenance behavior fails |
| PERFORMANCE | clear |
| VISUAL | clear — not applicable |
| A11Y & I18N | clear — not applicable |

GOAL: partly met — trusted preview resolution, adversarial rejection, report precedence, subtree preservation, writer routing, permissions, retries, idempotency, dual-holder exclusivity, and terminal queue cleanup pass; clean-runner compaction and compaction-aware retention fail independently.
DISPOSITION: replacement provenance → resolved; trusted identity/readiness/artifact rejection → resolved; same-name current-source precedence → resolved in runtime but its checked-in byte assertion remains absent; direct-writer/permission/subtree/retry/idempotency invariants → resolved; clean-runner compaction identity → blocks now; compaction-preserved retention age → blocks now; non-hermetic terminal-state test → blocks exact CI now.
ADVICE: bounded outcome criteria — configure the compactor’s commit identity before `commit-tree`; store or derive screenshot age from a source the parentless compaction preserves; add a compact→cleanup regression and isolate queue liveness tests from developer GitHub credentials.
AUTHOR CAN PROCEED: yes — the failures and acceptance criteria are exact and require no new product/API/design decision.
WORST OUTCOME: “Even when an identity is supplied, every compaction makes all surviving screenshot paths appear newly written, so the daily cleanup can never age them past 30 days while weekly compaction continues.” → request changes.

JUDGEMENT NEEDED: none — these are reproducible repository-workflow defects.

request changes (self-authored fallback COMMENT; no merge or auto-merge)

1. Compaction has no clean-runner Git identity.
   → the scheduled job and exact CI fail before producing the one-commit tree · `.github/scripts/lib/gh-pages-publisher.mjs:2034-2042`

2. Compaction destroys cleanup’s retention clock.
   → old report screenshots become “new” every week and never cross the 30-day cutoff · `.github/scripts/lib/gh-pages-publisher.mjs:1654-1673`

3. The terminal-state test invokes the real GitHub CLI.
   → exact CI is red without a developer credential even though the fixture already supplies a fake client · `.github/scripts/lib/gh-pages-publisher.test.mjs:1196-1233`

### REVIEW
Semantic verdict: request changes

Thanks for preserving [#5633’s approved patch](https://github.com/facebook/astryx/pull/5633#pullrequestreview-5050545236) exactly. Two production boundaries still break:

- [Compaction](https://github.com/facebook/astryx/blob/574ee795b0eff2aded1da1d5537583cd816d439a/.github/scripts/lib/gh-pages-publisher.mjs#L2034-L2042) never configures Git identity, so the clean runner and exact CI fail at `commit-tree`.
- [Cleanup](https://github.com/facebook/astryx/blob/574ee795b0eff2aded1da1d5537583cd816d439a/.github/scripts/lib/gh-pages-publisher.mjs#L1654-L1673) dates screenshots from Git history, but weekly parentless compaction resets every surviving path’s timestamp. A July 1 screenshot still survived August 29 cleanup after August 28 compaction.

The terminal-state test also reaches the real unauthenticated `gh`, leaving exact CI red. Could we make age compaction-safe, configure commit identity, and keep the tests hermetic?

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None — both production findings cross the cleanup/compaction boundary, and the CI harness failure is named in the summary.

### EVIDENCE I DID NOT SPEND
- The exact replacement proof is unusually strong: same stable patch id, same 10 changed paths, same 10 resulting blobs, and zero parent-tree overlap on those paths.
- The immediate trusted resolver/recheck matrix passed current/fallback and rejected failed-CI, draft, closed, stale SHA/ref, wrong-repository, API-error, and forged/missing artifact cases.
- The earlier #5633 non-blocking note remains: the checked-in same-name fixture still does not assert `new bytes`; a remote-wins mutant passes that named test, while the independent byte probe proves current production order is correct.

### TIME
TIME total 26m
- setup/rules: 6m — fresh loop 1.9.1, official audit 1.14.4, main instructions, #5633 approved round, exact metadata/history, and trust preflight
- worktree/install: 1m — fresh detached exact-head worktree and lockfile-matched dependency clone/reconcile
- build/server: 0m — not applicable
- browser/a11y: 0m — non-rendering change
- focused tests: 4m — 44/44 focused tests, actionlint, syntax, Prettier, focused ESLint, diff-check, and `check:repo`
- code/history/probes: 8m — patch/tree/blob proof; API/artifact matrix; queue, report, preview, retention, compaction, retry/idempotency, and negative controls
- critique/wiki/delivery: 7m — presentation, critic pass, exact-head recheck, fallback COMMENT, record/index update, and readback
- CI wait: 5m overlapped — exact CI completed red while local evidence ran
- waste: 2m — the first writer scan matched a comment, and the first old-head fetch followed the later closed-PR ref rather than the approved commit

### WHAT I COULD NOT VERIFY
- A live `gh-pages` overlap or scheduled compaction was not dispatched because that would mutate the shared public branch; exact production functions and workflow scripts were driven against isolated bare remotes instead.

## Current CI and landing gate
At exact head `574ee795b0eff2aded1da1d5537583cd816d439a`, CLI Smoke Test, Internal Registry, Lint, Vercel, build, build-sandbox, build-storybook, check-components, check-scope, docsite-test, fixture-contrast, theme-layers, Meta CLA, and review-required are green. [CI run 33224257939](https://github.com/facebook/astryx/actions/runs/33224257939) is red: 1 of 628 test files failed, with 2 of 13,128 tests failing in the changed publisher suite. Visual/a11y/RTL jobs skipped by scope and `visual-acceptance` remains pending. Landing is not ready; no merge or auto-merge was requested or armed.

## Required invariant evidence
- **Replacement proof:** pass — stable patch id `fdd2a560785be2d100d6d549d2b9d00973508887`; identical 10-path set and resulting blobs versus approved #5633 head `051e991c`; old/new parents differ on 293 unrelated paths and zero reviewed paths.
- **Trusted preview identity/readiness:** pass at the workflow-step boundary — trusted API resolution and associated-commit fallback accept only one open, non-draft exact head/ref/repository; artifact PR/head/run are cross-checked; final API recheck directly gates publication.
- **Adversarial rejection:** pass — failed CI and draft clean-skip; closed, stale SHA/ref, wrong repository, API failure, invalid hash, and forged artifact PR/head/run fail closed.
- **Report screenshot precedence:** runtime pass — current same-name bytes win, remote-only bytes survive, rejected-push retry preserves a concurrent write, and repeat publication is a no-op. Checked-in negative control remains green without the byte assertion.
- **30-day retention:** fail in the scheduled interaction — standalone cleanup deletes 31-day screenshots and keeps the exact boundary, but weekly compaction resets path history so a 59-day screenshot survives the following cleanup.
- **Compaction migration state/exclusivity:** runtime logic passes with identity available — dual holders are atomic/exclusive; terminal legacy/current state clears; active successor and subtrees survive a stale-lease retry; history becomes one commit. Production clean-runner execution fails before that point because identity is unset.
- **Deploy-report migration:** pass — the old direct clone/push path is removed; report deployment invokes `gh-pages-publisher.mjs vibe-report` with shell-quoted inputs.
- **Permissions:** pass — cleanup, compaction, and vibe screenshot publisher jobs each retain `actions: read` and `contents: write`.
- **Writer census:** pass — zero executable direct writers in the six migrated files; repository production push calls are limited to the shared publisher and the approved legacy queue-metadata bridge.
- **Subtree/retry/idempotency:** pass — preview/report/current bytes and unrelated preview/report/baseline/visual/concurrent paths survive; rejected pushes re-clone; repeat preview/report/cleanup operations are no-ops.

## Focused evidence
- Checked-in Vitest: 2 files / 44 tests passed locally in 96.32s.
- Independent fixture matrix: trusted API and artifact state, dual-queue exclusion, preview/report subtree preservation, current-source precedence, 29/30/31-day cleanup, compaction retry/state cleanup, and repeat no-ops all driven; the combined compaction→retention case failed.
- Clean-environment negative control: the focused compaction test fails with `Author identity unknown`, matching exact CI.
- Test-harness negative control: reversing report staging to remote-wins still leaves the named checked-in test green (1 passed / 23 skipped), while the independent probe detects the wrong byte.
- Repository checks: actionlint passed 11 workflows; Node and shell syntax passed; Prettier, diff-check, focused TypeScript ESLint, and `check:repo` passed. Focused ESLint reported only the repository’s three expected ignored-file warnings for `.github` MJS files.
- Security/public-safety preflight: all changed workflow/script/test files were read before execution; no dependency, lockfile, package hook, executable-mode, styling, rendered/a11y, or private-residue delta exists.

## What changed before posting
Posted as drafted after one critic pass; the public self-authored request-changes COMMENT is 119 words.

## Delivery
GitHub review: https://github.com/facebook/astryx/pull/5674#pullrequestreview-5056134505

## Cleanup
No long-lived process was started. The dedicated exact-head worktree, wiki clone, temporary refs, and isolated probe data were removed after delivery; the parent claim was not released.
