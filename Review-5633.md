# Review 5633 — route remaining gh-pages writers through publisher

### PR
[#5633 ci: route remaining gh-pages writers through publisher](https://github.com/facebook/astryx/pull/5633) by cixzhang (bucket: the maintainer)

### HEAD REVIEWED
[`33bbe50edd5cd3b665440b43cad3ba63a143b0ab`](https://github.com/facebook/astryx/commit/33bbe50edd5cd3b665440b43cad3ba63a143b0ab) — every claim below was verified at this exact head. Its sole parent is approved [#5631](https://github.com/facebook/astryx/pull/5631) head `29dafeba0e6cef644c36bd9e99725baa09259dfe`, whose sole parent is approved [#5629](https://github.com/facebook/astryx/pull/5629) head `88195bb8e6765f7fd10fd5abf7521e09d157bc42`.

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.14.4

### LANE
LANE: full
WHY: this is a privileged multi-workflow migration in a stacked publication subsystem. Trust boundaries, global concurrency, retention, retries, terminal cleanup, and five workflow call sites exclude the fast lane.

### PROBLEM
WHY 1: Preview, cleanup, compaction, and vibe screenshot publishers still mutate overlapping parts of `gh-pages` outside one durable authority.
WHY 2: An overlap can fail a publication, strand queue ownership, target the wrong preview path, or leave retained data unmanaged.
WHY 3: Maintainers rely on every published preview, report, baseline, and acceptance artifact remaining available and attributable to the run that produced it.

USER-FACING PROBLEM: A maintainer running or inspecting overlapping repository workflows can receive no preview, stale retained data, or a publication blocked behind ownership that should have been released.
PROBLEM SEVERITY: broken task — multiple migrated workflows fail outright or cannot serialize under the state the shared publisher is designed to handle.
NEW FEATURE CASE: not a product feature — this extends the repository-owned publisher approved in [#5629](https://github.com/facebook/astryx/pull/5629) and [#5631](https://github.com/facebook/astryx/pull/5631) to the remaining writer class.
EARLY STOP: clear — the approved parents establish the need; this round judges whether the incremental migration preserves their contract.

VERDICT: clear

### SOLUTION
Every migrated job is meant to enter the same durable publication queue, update only the subtree it owns, retry from the latest branch tip, and release both rollout authorities when it finishes. Preview identity must come from the trusted workflow run rather than from the artifact being published. Cleanup must keep its existing path and age policies while compaction owns the whole tree exclusively.

SOLUTION (4 runtime decisions · 481 added publisher lines in a 728-addition / 434-deletion diff)
1. Publish automatic and manual PR previews through one `pr/<number>` subtree writer.
2. Reconcile stale previews, stale root artifacts, duplicate template assets, and report screenshot retention through the shared queue.
3. Publish vibe screenshot subtrees through the same queue.
4. Compact the whole branch under the same exclusive authority and remove its own queue state in the compacted commit.

BURDEN: high — 9 changed files, 5 workflow call sites, 4 new publication operations, shared queue/liveness/security contracts, and 5 new focused tests.
BURDEN MATCH: proportionate in intent — these are the remaining overlapping writers — but incomplete caller contracts and one remaining direct writer leave the centralization goal unmet.

VERDICT: BLOCKS — preview execution, trusted identity, liveness permissions, retention, direct-writer exclusivity, and compaction terminal cleanup are not all preserved.

### ARCHITECTURE
OWNER: the shared `gh-pages` publisher owns every current publication turn and each command owns only its declared subtree; trusted workflows own PR identity.
TIER 1: the global run-id FIFO, dual-queue rollout bridge, and GitHub Actions run liveness approved in [#5629](https://github.com/facebook/astryx/pull/5629) and [#5631](https://github.com/facebook/astryx/pull/5631).
TIER 2: none.
SEAMS: automatic fork preview, manual redeploy, closed-preview cleanup, 30-day report retention, vibe report/screenshot coexistence, direct/manual writers, whole-tree compaction, rejected push retry, no-op rerun, and terminal release.
BEHAVIOR UNIT: pure utility/module — publishers and queue operations are executable against isolated bare remotes; workflow contracts are repository text.
COMPLEXITY BUDGET: one current publication authority, one trusted PR identity source, one owner per mutable subtree, no direct writer outside the queue, atomic claim/release across both rollout roots, and one focused regression per migrated contract.
ACTUAL BURDEN: 9 files; 728 additions / 434 deletions; 481 added publisher lines; 5 workflow call sites; 2 queue roots; 4 publisher integration tests plus 1 workflow-routing test. Three callers omit the liveness permission, two callers omit trusted code checkout, auto-preview omits its ready guard, compaction clears one queue root, and one vibe report writer remains outside the queue.
BURDEN TREND: approved parent `29dafeba` → `33bbe50e` grows only for four stated migrations, but caller-specific wiring and cleanup exceptions add multiple unenforced representations of the parent contract.
RESET TRIGGER: triggered — this second successor still encodes the shared publisher contract separately at each caller, and the resulting permission, identity, checkout, release, and direct-writer gaps require one contract-driven migration boundary rather than more local guards.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| current publication order | shared run-id FIFO plus temporary same-commit legacy projection | run id/scope in logs | `deploy-report.ts` still writes `gh-pages` directly — BLOCKS |
| workflow liveness | GitHub Actions run state | immutable run id in both queue tickets | three migrated jobs cannot read it — BLOCKS |
| automatic preview identity | workflow-run head repository/branch resolved through the Pull Requests API | artifact identity cross-check | `pr-meta.json` currently chooses the destination and artifact hash — BLOCKS |
| cleanup retention policy | open-PR API plus path history | deletion list replayed on each fresh tip | depth-1 history cannot identify an old screenshot subtree — BLOCKS |
| compaction terminal ownership | both queue roots cleared in the compacted tree | compact commit contains no current holder/ticket | only the shared root is cleared — BLOCKS |

| seam | driven result |
|---|---|
| PR preview subtree | replacement preserves report, baseline, visual evidence, and concurrent unrelated writes; a second identical publish is a no-op — pass |
| manual redeploy | resolves the requested PR’s current head/run before artifact download — identity pass; publisher script is absent because no trusted checkout occurs — fail |
| automatic fork preview | artifact inputs remain static and scoped to `pr/<number>`, but the job neither resolves trusted PR identity nor cross-checks artifact PR/head/run — fail |
| cleanup subtree | closed preview and legacy hash deletion preserve live previews, immutable visual evidence, and concurrent unrelated writes; a second cleanup is a no-op — pass |
| 30-day report retention | a screenshot committed 58 days before the current tip survives because the depth-1 clone exposes no old path commit — fail |
| vibe screenshot subtree | screenshot replacement preserves report HTML, previews, baselines, and concurrent unrelated writes; a second identical publish is a no-op — pass |
| vibe report coexistence | `internal/vibe-tests/src/deploy-report.ts` still clones and directly pushes the same `reports/<id>` scope — fail |
| whole-tree compaction | force-with-lease retry preserves a concurrent file and all preview/report/baseline paths in a one-commit result — pass |
| compaction terminal cleanup | the compacted result removes the shared ticket/holder but retains the matching legacy ticket/holder — fail |
| queued overlap | parent 32-test queue matrix plus current 37-test suite cover both current orders, simultaneous claim, retry, atomic ordinary release, and stale holder cleanup — runtime pass when caller permissions exist |
| workflow caller contract | executable census finds missing trusted checkout on 2 preview jobs, missing ready guard on automatic preview, and missing `actions: read` on cleanup/compact/vibe — fail |

VERDICT: BLOCKS — publication order, identity, retention, and terminal state have more than one effective source or an unenforced caller contract. Contraction requires every writer to enter one publisher API, every queued caller to receive its required permissions and trusted code, preview paths to derive from trusted run identity, and both rollout roots to be cleared atomically.

### IMPACT
Automatic and manual previews invoke a script absent from their workspaces, so their publish steps fail before writing. Under overlap, cleanup, compaction, and vibe screenshots cannot query the current holder; successful compaction leaves legacy ownership behind; the direct vibe report deployer remains unsynchronized. A fork-produced metadata artifact can still select the preview destination without the repository’s established trusted identity cross-check, and old screenshots do not age out under the intended 30-day rule.
NEW FEATURE IMPACT: not a new product feature — maintainers should gain reliable, isolated publication across the remaining writers, but these reachable paths do not yet receive it.

VERDICT: BLOCKS — the defining migration outcome is absent in several ordinary and adversarial states.

### API
No installed-consumer or package API changes. The repository-owned CLI adds `pr-preview`, `cleanup-previews`, `vibe-screenshots`, and `compact` commands; their path inputs reject invalid PR numbers and traversal.

| | change | public? | class | doc’d? | verdict |
|---|---|---|---|---|---|
| `+` | four repository publication commands | no — CI/operator surface | existing shared publisher command family | usage string + workflows/tests | note — caller contract is incomplete |

OSSIFICATION: this is internal repository infrastructure, but its command-to-scope map and required caller capabilities become the shared contract for every later migration. The architecture findings must be fixed before more writers depend on it.

VERDICT: note — validation is sound; the blocking identity/permission/ownership gaps belong to ARCHITECTURE.

### THEMING
No CSS, token, theme target, rendered element, or style contract changes.

VERDICT: clear

### BREAKING
BEHAVIOR: yes — both preview jobs cannot locate the publisher; automatic preview no longer skips absent artifacts; three jobs cannot resolve queued blockers; 30-day screenshot retention is ineffective; compaction publishes a stale legacy owner.
API: no installed-consumer API change.
VISUAL: no rendered UI change; only publication availability and repository state change.
THEME: no theme change.

VERDICT: BLOCKS — existing preview, cleanup, compaction, and vibe publication behavior regresses or remains outside the promised shared authority.

### PERFORMANCE & RESOURCES
EFFECTS: zero.
RENDER: no application render path changes.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or package change.
CI/runtime cost: queue waiting adds GitHub run-status reads and shallow branch clones by design; retries are bounded. The migrated writers passed local rejected-push retry and no-op/idempotency probes.

VERDICT: clear

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: the exact diff changes workflow YAML, shell/Node publication scripts, and tests. It changes no UI, CSS, DOM, story, or rendered component path.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
No rendered element, interaction, role, accessible string, locale formatting, or direction-sensitive behavior changes.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — migration contract incomplete |
| ARCHITECTURE | BLOCKS — identity/order/retention/terminal sources remain split |
| IMPACT | BLOCKS — reachable jobs fail or remain unsafe |
| API | note — internal commands only |
| THEMING | clear |
| BREAKING | BLOCKS — publication behavior regresses |
| PERFORMANCE | clear |
| VISUAL | clear — not applicable |
| A11Y & I18N | clear — not applicable |

GOAL: not met — 37/37 focused tests pass, but independent exact-head probes reproduce missing workflow code/guards/permissions, retained legacy compaction ownership, ineffective 30-day retention, and a direct writer outside the queue.
DISPOSITION: preview checkout/guard failure → blocks now; missing liveness permissions and compaction dual-root cleanup → blocks now; direct vibe report writer → blocks now; automatic preview trusted identity gap → blocks now; 30-day retention failure → blocks now.
ADVICE: proven existing pattern + bounded outcome criteria — mirror `pr-comment.yml`’s trusted workflow-run/API identity resolution and artifact cross-check; preserve the parent’s `actions: read` caller contract; route every writer through the shared queue; clear both queue roots in the compacted tree; prove retention with history older than the cutoff.
AUTHOR CAN PROCEED: yes — the acceptance criteria are explicit and do not require a new human-owned design choice.
WORST OUTCOME: “both preview jobs fail before publication, while overlapping or terminal writers can remain outside one enforceable owner” → request changes.

JUDGEMENT NEEDED: none — these are reproducible correctness and security-boundary defects against the approved parent contract.

request changes (self-authored fallback COMMENT; no merge or auto-merge)

1. Preview execution and identity are not bound to trusted default-branch code and run identity
   → maintainers get failed previews, while a fork artifact remains authoritative for another PR’s destination · `.github/workflows/deploy-preview.yml:44-131`, `.github/workflows/redeploy-preview.yml:104-112`

2. Shared publication authority is not exclusive or terminal
   → overlaps fail without liveness permission, compaction leaves a legacy owner, and manual vibe report publication bypasses the queue · `.github/workflows/cleanup-previews.yml:58-70`, `.github/scripts/lib/gh-pages-publisher.mjs:1903-1968`, `internal/vibe-tests/src/deploy-report.ts:157-249`

3. The 30-day screenshot policy cannot observe old path history
   → report screenshots remain indefinitely while cleanup reports success for its other deletions · `.github/scripts/lib/gh-pages-publisher.mjs:1651-1666`

### REVIEW
Semantic verdict: request changes

Thanks for moving these writers behind one publisher. Three boundaries still break it:

- [`deploy-preview.yml:123`](https://github.com/facebook/astryx/blob/33bbe50edd5cd3b665440b43cad3ba63a143b0ab/.github/workflows/deploy-preview.yml#L123-L131) and [`redeploy-preview.yml:104`](https://github.com/facebook/astryx/blob/33bbe50edd5cd3b665440b43cad3ba63a143b0ab/.github/workflows/redeploy-preview.yml#L104-L112) call a publisher they never check out, so every deploy fails; automatic preview also lost its artifact-ready guard.
- The publisher contract remains per-caller: cleanup, compaction, and vibe lack `actions: read`; [compaction](https://github.com/facebook/astryx/blob/33bbe50edd5cd3b665440b43cad3ba63a143b0ab/.github/scripts/lib/gh-pages-publisher.mjs#L1903-L1968) clears only one queue; [`deploy-report.ts`](https://github.com/facebook/astryx/blob/33bbe50edd5cd3b665440b43cad3ba63a143b0ab/internal/vibe-tests/src/deploy-report.ts#L157-L249) still pushes outside it.
- Automatic preview trusts `pr-meta.json` for PR/path identity instead of cross-checking the run like `pr-comment.yml`. [Cleanup’s retention check](https://github.com/facebook/astryx/blob/33bbe50edd5cd3b665440b43cad3ba63a143b0ab/.github/scripts/lib/gh-pages-publisher.mjs#L1651-L1666) also leaves a 58-day-old screenshot past its 30-day policy.

Could we restore trusted checkout/guards, give every caller the same contract, bind preview identity to the run/API, and route every write and cleanup through that authority?

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None — the three findings cross workflow/module boundaries and belong in the summary.

### EVIDENCE I DID NOT SPEND
- Preview, cleanup, vibe screenshots, and compaction each preserved their owned/unowned paths through an injected rejected push; repeated preview/vibe publication was a no-op and repeated cleanup deleted zero items.
- The repository-wide writer census found no direct writer in the five migrated workflow files, but did find the reachable `report:deploy` package command ending in `git push origin gh-pages` for the overlapping vibe report subtree.
- No dependency, lockfile, package hook, rendered path, private residue, or unrelated `main` change appears in the exact delta.

### TIME
TIME total 18m
- setup/rules: 4m — loop 1.9.1, official audit 1.14.4, public kit, parent approval rounds, exact metadata, and untrusted-code preflight
- worktree/install: 1m — dedicated detached checkout and lockfile-matched dependency clone/reconcile
- build/server: 0m — not applicable
- browser/a11y: 0m — non-rendering change
- focused tests: 3m — 37/37 focused tests, actionlint, syntax, diff-check, and `check:repo`
- code/history/probes: 5m — caller/permission/writer census plus isolated retry, idempotency, subtree, retention, and compaction probes
- critique/wiki/delivery: 5m — presentation, two critic passes, exact-head recheck, fallback COMMENT, record/index updates, and readback
- CI wait: 0m — no substantive Actions run exists at this stacked head
- waste: 2m — one shell variable shadowed the command path and the first writer census matched JavaScript `.push()` calls

### WHAT I COULD NOT VERIFY
- A live GitHub Actions overlap was not dispatched because that would mutate shared `gh-pages`; production publisher code and schemas were driven against isolated bare remotes instead.
- Full repository CI has not run for this stacked exact head.

## Current CI and landing gate
At exact head `33bbe50edd5cd3b665440b43cad3ba63a143b0ab`, Meta CLA, Vercel Preview Comments, and Vercel are green; GitHub reports zero Actions workflow runs for the head. That absence is separate from the code verdict. Landing remains gated in order: [#5629](https://github.com/facebook/astryx/pull/5629) lands and [#5631](https://github.com/facebook/astryx/pull/5631) receives substantive exact-head CI and lands; then this exact head must receive substantive GitHub Actions CI before landing.

## Required invariant evidence
- **Owned-subtree preservation:** pass in isolated bare remotes for automatic/manual preview’s shared implementation, cleanup, vibe screenshots, and whole-tree compaction; concurrent unrelated commits survived each injected push rejection.
- **Fork PR identity and isolation:** fail for automatic preview — destination PR/hash come from `pr-meta.json` with only syntax validation; unlike `pr-comment.yml`, no trusted workflow-run/API resolution or artifact identity cross-check exists. Manual redeploy resolves the current PR head/run correctly.
- **Retention semantics:** fail — live previews, visual evidence, report HTML, and unrelated roots are preserved, and closed/legacy previews are removed; a 58-day-old report screenshot survives because the publisher’s depth-1 clone cannot resolve its old path commit.
- **Exclusive compaction under shared authority:** fail — queue acquisition and force-with-lease retry are sound, but compaction publishes its legacy ticket/holder and `deploy-report.ts` still writes the same branch outside the authority.
- **Zero direct writers in migrated scope:** fail — workflow files no longer push directly, but `internal/vibe-tests/src/deploy-report.ts` remains reachable through `report:deploy` and directly pushes `gh-pages`.
- **Permissions/security:** fail — cleanup, compaction, and vibe screenshot jobs omit `actions: read`; both preview jobs omit trusted publisher checkout; automatic preview omits the established trusted identity cross-check.
- **Concurrency/retry/idempotency/terminal cleanup:** mixed — parent queue matrix and exact-head writer probes pass ordering, retry, unrelated-write preservation, and repeat no-ops; compaction terminal cleanup fails for the legacy root.
- **Stack assumptions:** pass — `33bbe50e` has sole parent `29dafeba`, which has sole parent `88195bb8`; current `main` has not changed any reviewed file since the approved bottom parent.

## Focused evidence
- Checked-in Vitest: 2 files / 37 tests passed in 64.65s.
- Writer matrix: preview, cleanup, vibe screenshots, and compaction each retried after an injected rejected push and preserved unrelated content; preview/vibe second publish returned `published: false`; second cleanup returned `deleted: 0`.
- Compaction cleanup probe: one-commit tree and content preservation passed; shared ticket/holder were absent, legacy ticket/holder remained present.
- Retention probe: closed preview and legacy hash directory were removed; live preview and report HTML survived; the 58-day-old screenshot remained.
- Workflow contract probe: trusted checkout false for both preview jobs; automatic artifact-ready guard false; `actions: read` false for cleanup, compaction, and vibe screenshots.
- Repository checks: actionlint passed 11 relevant workflows; Node syntax passed both publisher entrypoints; shell syntax passed the wrapper; `git diff --check` and `pnpm check:repo` passed.
- Security preflight: all nine changed workflow/script/test files were read before execution; no dependency, lockfile, package-hook, or off-registry change exists.

## What changed before posting
Posted as drafted after two critic passes; the public fallback comment is 118 words.

## Delivery
GitHub review: https://github.com/facebook/astryx/pull/5633#pullrequestreview-5050154867

## Cleanup
No long-lived process was started. The dedicated code/wiki worktrees and scratch probes are removed at run completion.
