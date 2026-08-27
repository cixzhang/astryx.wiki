# Review #5600 @ f0fc64a — CLEAR

### PR
#5600 ci: add trusted visual acceptance recovery dispatch by cixzhang  (bucket: the maintainer herself)

### HEAD REVIEWED
f0fc64ac8aaa1e05170efa83223d57335534939c   <- every claim below was verified at this commit
Re-verified at write time: `gh pr view 5600 --json headRefOid` → `f0fc64ac…`, OPEN, not draft, MERGEABLE.

### VERSIONS
LOOP VERSION: 1.6.0
AUDIT RUBRIC: 1.13

STEP 0 — head repo owner is `facebook`; trusted. `.github/workflows/` is touched, so all
ten changed files were read before anything ran: no dependency, no lockfile, no
`package.json` `scripts` change, no husky hook. Two executable modules; both shell out
through `execFileSync`/`spawnSync` with array args, never a shell string.

R1f — `ci:` is honest about the paths (ten files, all under `.github/`, nothing shipped)
and understates the blast radius: this decides which pixels become the release baseline,
and it owns a cross-workflow lock.

R19 — **not low-risk.** R26-shaped: a durable publication queue is a concept the repo did
not have, it has its own module, and a second workflow already adopts it. Never merged
unattended.

LANE: full.
WHY: two named blockers, ~1,220 runtime lines, a cross-workflow lock on the release path.

**R31c** — `git log d80c7889649..origin/main -- .github/workflows/ .github/scripts/visual-gate/`
is empty. Main has not moved under this diff; `origin/main` is still `d80c7889649`, which
is this head's parent. Confirms the brief's premise rather than assuming it.

**PRIOR REVIEW (R1e / R31b).** One review exists on this PR — **ours**, `COMMENTED`
(not blocking), by `cixzhang` at `2026-08-27T13:54:46Z`, on head `c16e6d03`:

> Reviewed exact head `c16e6d03d1274bd61cca7650ab09d96dd27368c2`.
> Thanks — the durable queue and the status projection both look right. One non-blocking
> nit: on a plain merge the failure status now reads "Recovery refused", for a recovery
> nobody ran.

`pulls/5600/comments` is empty. **I am extending it, not contradicting it.** Its nit is
unfixed at this head and I am carrying it forward with a second instance. The earlier
`d75c64f` CLEAR is not fetchable from `origin` (`couldn't find remote ref d75c64f`), so it
is reconciled from the wiki record rather than from bytes — said plainly rather than
implied.

Reconciliation of every earlier finding, at these bytes:

| earlier finding | status at f0fc64a | evidence |
|---|---|---|
| r1 `jq -e` on a false result kills the step | fixed, stays fixed | `:150`/`:159`/`:160` read `jq -r`; `jq -er` only inside branches where the key exists |
| **r2 BLOCK — `group: visual-baseline` cancels a pending accepted publisher** | **fixed** | `grep -n concurrency` over both publishers returns nothing. 10 real-git lock tests pass, including "queues two real runs without cancelling or overtaking the older one" |
| **r2 BLOCK — resolve-stage refusals post no `visual-acceptance` status** | **fixed** | `project-status` job, `if: always() && needs.resolve.outputs.head_sha != ''`. I drove all six projection branches directly |
| r2 note — decision 5 recorded but not argued | fixed | `pr-comment.yml:28-32`; the Why states the race as its own problem |
| r2 accepted — fork-PR merged checkout refused | **fixed, not merely accepted** | `allow-unsafe-pr-checkout: true` at `:278`. Re-verified against `actions/checkout@v7`'s own `action.yml`, line 101 — a real input |
| r2/r3 — a **rerun** is a new attempt on the same run id, not a new run | **now explicit** | `resolveCIState` `:245-264`. Driven: 27 cases below |
| r3 nit — every failure description says "Recovery refused" | **NOT fixed** | 14 occurrences at `promotion-identity.mjs:11-37`. Carried forward as this round's one finding |
| r2 accepted — `const REPO = 'facebook/astryx'` hardcoded | unchanged | `promotion-identity.mjs:9`. Only the upstream repo runs this |
| r2 follow-up — aged-merge `--frozen-lockfile` unmeasured | unchanged | still unmeasured |

---

### PROBLEM

WHY 1: a post-merge promotion fails, and the only retry re-runs the historical workflow —
the same code that failed. Separately, the two baseline publishers used different
concurrency groups and could cancel each other.

WHY 2: the person who reviewed and signed those pixels cannot get them into the baseline.
The acceptance record is immutable and stranded, and there is nothing they can do about it.

WHY 3: the next release gate then calls their own approved change a regression — so the
gate that exists to stop unreviewed pixels shipping starts producing red nobody believes,
and people learn to click past it.

USER-FACING PROBLEM: a maintainer accepted #5162's pixels; the promotion failed and that
head still carries `visual-acceptance failure — Merged pixels did not promote to the
visual baseline`, re-checked live at this head's time. The acceptance is intact and valid
today. **Demonstrated, not asserted.**

PROBLEM SEVERITY: **broken task** — there is no path from a valid signed acceptance to the
baseline.

Repro: `gh api repos/facebook/astryx/commits/66ef14d69ed5f32c469c78cb2e8395bfe23ec633/status`
→ `visual-acceptance=failure :: Merged pixels did not promote to the visual baseline.`

VERDICT: clear

### SOLUTION

**Plain language.** When a merged PR's reviewed pixels fail to reach the baseline, a person
can ask the system to try again using nothing but a PR number. The system looks the PR up
itself, refuses anything that is not already a merge on main, rebuilds that exact merged
commit in a folder of its own, re-photographs only the frames a human signed, and
publishes only if every byte matches. If a fresh check of that code is still running, it
waits rather than overwriting the answer. Publishing takes a numbered turn in a queue that
lives in the repository rather than in the CI provider, so a third arrival can never cancel
a waiting one — and the run only calls itself finished once the pixels are actually in,
the next gate has been asked to re-run, and the turn has been handed back.

```
SOLUTION  (8 decisions · ~1,220 runtime lines of 2,193; the other ~970 are tests)
  1. main-only workflow_dispatch keyed on a PR number                    [the fix]
  2. resolve/promote split: trusted control code from main, the merged
     tree built in .visual-merged-source, fork merges opted in           [the fix]
  3. identity / pointer / record / CI checks in promotion-identity.mjs   [evidences 1-2]
  4. "latest CI" means the newest COMPLETED, non-cancelled attempt       [Risk para]
  5. a durable gh-pages FIFO queue replaces Actions concurrency for
     both baseline publishers                                            [the race problem]
  6. one always-running job projects the visual-acceptance status        [closes the red 1 opens]
  7. an active newer attempt DEFERS mutation and projects pending    NEW [Risk para]
  8. success only after publication-or-idempotent-confirmation, gate
     dispatch, lock release, and job success                         NEW [What, bullet 6]
```

Every decision traces to a problem the body states (STEP 7a run: the Why states the
stranded acceptance and the publication race; the Risk paragraph states the retry rule and
the deferral; `pr-comment.yml:28-32` states the cancellation boundary). **No R1j finding
left** — 7 and 8, the two new ones, are each named in the body's own words.

**No split asked, and here is why** (R29). Eight is well over the smell threshold, but
1/2/3/6 are one decision wearing four hats — the dispatch surface, the trusted/merged
checkout split, the module that makes the split testable, and the status that closes the
loop the dispatch opens. 7 and 8 are corrections to 4 and 6 inside the same mechanism.
The test R29 sets is *"ask what the second PR would contain and whether the first one
alone is a state we would ship"*: every cut here ships half a gate — a promoter that can
publish but not report, or one that reports success it did not earn. It is not a smaller
step, it is a worse one.

STEP 7d, early hypothesis: *everything I find will be a child of "the completion gate is
YAML, and YAML `if:` cannot be unit-tested."* **Refuted** — `workflow-concurrency.test.mjs:277-305`
pins each clause of that `if:` as a string, so drift fails a test. The finding that
survived is elsewhere and is about wording, not wiring.

BURDEN: **high** — 832 runtime lines of new module, a third job, a second checkout, a
second `pnpm install --frozen-lockfile`, and a cross-workflow durable lock on the release
path.
BURDEN MATCH: **proportionate** — a broken task plus a race that silently drops signed
pixels earns this machinery. R42's inflation test passes in the other direction: the
severity is not being talked up to justify the burden; a live red on #5162 is the evidence.

VERDICT: clear

### ARCHITECTURE

```
OWNER:         the visual acceptance gate — visual-acceptance.yml records,
               visual-acceptance-promote.yml publishes, visual-baseline.yml
               promotes by hand
TIER 1:        gh-pages publication, shared with deploy.yml, cleanup-previews.yml,
               compact-gh-pages.yml, release-gate.yml, ci.yml
TIER 2:        none
SEAMS:         pull_request_target closed · workflow_dispatch · the gh-pages branch ·
               the visual-acceptance commit status · the publication queue
BEHAVIOR UNIT: baseline-publication-lock.mjs and promotion-identity.mjs — two real
               extractions with pure entry points and focused tests; the workflows
               keep the lifecycle. No React, so R35's Effect threshold does not apply.
```

| SEAM | DRIVEN RESULT |
|---|---|
| CI-attempt resolution, 27 adversarial cases | **works** — my own driver, independent of the repo's tests (matrix below) |
| completion gate, 8×10 truth table | **works** — my own driver; `success` only on the full conjunction |
| FIFO under contention, real git | **works** — two-run and late-lower-id harnesses pass against a real bare remote |
| abandoned ticket / 404 run | **works** — driven; the waiter prunes and proceeds |
| corrupt holder | **fails closed** — driven; refuses rather than stealing the turn |
| stray non-ticket JSON | **works** — driven; removed, then the turn is claimed |
| historical attempt expansion, live API | **works** — `runs/33041576630/attempts/1` returns `name:"CI"`, `run_attempt`, `status`, `conclusion`, so `identity()` accepts it |
| recovery identity, live #5162 | **works** — resolves to `33041576630/2`, `newerActive: null` |
| whole visual-gate suite at this head | **works** — 224 tests, 18 files, green |
| the queue inside real GitHub Actions | **not driven** — real git, not two concurrent Actions runs |
| a fork-PR merged checkout | **not driven** — the input is real in `checkout@v7`; I did not run a fork promotion |
| a real end-to-end deferral | **not driven** — no live head with an in-flight retry to dispatch against |

Does the implementation live with its owner? **Yes.** `createCommitStatus` on the promotion
path now exists in exactly two places, both inside this workflow and both intentional: the
pending marker at `:210` (new this revision — main had none) and the projection at `:478`
inside `project-status`, a job with `always()` and no dependency on promote succeeding. The
queue's turn is a git compare-and-swap: `claim` writes `holder.json` and pushes; a rejected
push re-clones and re-reads (`baseline-publication-lock.mjs:157-191`), so two runs cannot
both hold it.

The publisher I looked for and did not find: nothing writes `visual-gate/baseline` except
these two workflows. `pr-comment.yml`, `release-gate.yml` and `ci.yml` all pass
`--baseline` and read. So "serializes with every baseline publisher" is true as written.

VERDICT: clear

### IMPACT

**Someone merging a PR with accepted pixels.** A promotion that does not happen now says so
on their merged commit, linked to the run, on every path except a human cancelling. A
stranded acceptance has a one-input retry that runs today's code. That is the point of the
change and it lands.

**Someone whose CI was re-run around merge time.** New: their merged head goes
`pending — Visual promotion deferred: a newer CI retry is still active` and **stays there.**
Nothing re-dispatches this workflow — its only triggers are `pull_request_target closed`
(already fired) and `workflow_dispatch` (`visual-acceptance-promote.yml:9-17`), and a
repo-wide grep for the filename returns only test files. So the yellow dot is terminal
until a person notices it and dispatches the retry by hand.

**What landing this newly exposes.** Nothing, on the baseline: main already left that case
unpublished, and silently — main's promoter refuses at `LATEST_STATUS != completed` and
exits before its single `createCommitStatus`, so today there is no marker at all. This diff
does not make the outcome worse; it makes it visible, and then labels it as though it were
temporary.

**Fork contributors.** The automatic lane can now check out the merged commit, so their
promotions stop failing at checkout.

**Anyone promoting a baseline by hand.** Manual promotion now takes a numbered turn behind
any acceptance promotion with an older run id, and its cap moved 20 → 90 minutes. Nothing
is cancelled any more; the cost is waiting.

VERDICT: note — the deferred state is presented as temporary and is terminal

### API

No published package API change — ten files, all under `.github/`; no barrel, export, prop
or type.

```
+ workflow_dispatch.inputs.pr_number : string, required   (operator surface, not shipped)
```

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `+` | `workflow_dispatch.inputs.pr_number` (required) | no — operator surface | `visual-baseline.yml` already dispatches by hand | in-workflow `description:` | ok |

Ossification: low. A workflow input is not published surface. Every other identity — head,
merge, run, attempt, record path, baseline key — is server-resolved; the number is
validated at `:73` and again at `promotion-identity.mjs:128`. The body's claim that human
input supplies none of them holds; I checked each one.

Internal surface worth one line: `recoveryComplete()` (`promotion-identity.mjs:58-68`) is
exported and unit-tested but **never called at runtime** — the workflow re-states the same
rule as a YAML `if:` at `:422-426`. That is two encodings of one rule (R7b), and it is
mitigated rather than clean: `workflow-concurrency.test.mjs:299-300` asserts the exact
clause strings, so drift fails a test. Not raised on the PR.

VERDICT: clear

### THEMING

n/a — CI only. The colour grep over all ten changed files returns exactly one hit and it is
`#5123` inside a comment at `visual-baseline.yml:19`, not a value:

```
grep -nE "#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|boxShadow|light-dark\(|stylex\.|xstyle" <10 files>  → 1 (a PR number in prose)
```

No new theme targets.

VERDICT: clear

### BREAKING

Consumers who can be broken: not npm — every author merging into main, plus the release
gate that reads the baseline.

| axis | answer |
|---|---|
| API | no — nothing published changes |
| Visual | no — no rendered code, CSS, story or DOM touched |
| Theme | no — no target, token or override touched |

**Behaviour — four changes since main, three intended and argued, one not.**

1. **Post-merge promotion leaves the head-branch cancellation group.** Intended, argued at
   `pr-comment.yml:28-32`. The case the argument turns on: a genuinely newer CI *run* that
   is still in progress no longer blocks promotion outright — it **defers** it, which is
   strictly more conservative than main's hard refusal, because a deferral does not consume
   the acceptance. Safe on the other side too: the merged commit is recaptured and its
   canonical pixels must equal the immutable accepted hashes before any write.
2. **A rerun is now distinguished from a new run.** Main read
   `[.workflow_runs[]|select(.name=="CI")][0]` and refused whenever `status != completed`.
   This head expands attempt history and treats a **cancelled** retry as no new evidence
   (`resolveCIState:245-247`) while an **active** retry defers and a **completed** retry
   supersedes. Driven, 27 cases.
3. **Manual baseline promotion is serialized; its cap moves 20 → 90 minutes.** Intended;
   the waiting is the price of never cancelling.
4. **The automatic closed-PR lane inherits recovery wording, and the deferred status reads
   as temporary.** Not intended, not stated. This is the finding.

States walked: no acceptance recorded · acceptance current · superseded · record missing ·
record identity mismatch · stale CI attempt · **active retry (same run)** · **active retry
(different run)** · **cancelled retry** · repeat dispatch · unmerged PR · non-main base ·
merge not an ancestor of main · fork head · queue empty · queue contended · holder abandoned ·
holder corrupt · publication no-op · gate-dispatch failure · lock-release failure ·
cancellation after push.

**Far side of the bound (R14f).** The wait timeout is 75 minutes inside a 90-minute job and
is reached *after* capture, so a timed-out waiter still fails inside its own job and still
releases its ticket via the `always()` step. Drove the ordering rather than the clock:
`compare = id - id || attempt - attempt`, so an **older** run still in progress
(`90/1 in_progress` against accepted `100/2`) correctly does **not** defer — I tested that
direction specifically, because the natural test only pushes past the bound upward.

VERDICT: note — one unintended behaviour change, in what two statuses say

### PERFORMANCE & RESOURCES

**Effects: zero.** No React in this diff — no `useEffect`, no listener, no observer, no
render cost, and nothing enters a shipped bundle. R18's mandatory Effect gate does not fire.

Measured, from the last real accepted promotion on main (run `33054515447`): the job was
7m04s end to end and `Verify and promote the baseline` was **31s** of it. That 31s window
is the only part the queue serializes, because `enqueue` runs before the build and `wait`
runs after capture — so N concurrent promotions still build in parallel and only take turns
to push.

Repro: `gh api repos/facebook/astryx/actions/runs/33054515447/jobs --jq '.jobs[]|.steps[]|"\(.number) \(.name) \(.started_at)->\(.completed_at)"'`

New cost added by *this revision* and priced: the `wait`/`release` commands each do one
shallow sparse `gh-pages` clone, and `waitForTurn` polls every 30s
(`baseline-publication-lock.mjs:390`) — so a contended waiter clones once per 30s for up to
75 minutes, ~150 clones worst case. Nobody perceives this; **the library pays it in runner
minutes**, and it only occurs under real contention. Saying it rather than implying it,
per R18g; whether we accept that ceiling is not mine to decide, and I would accept it.

**Not measured, said rather than implied:** the new `project-status` job's own wall time,
the pending-marker step's added API call, and the case recovery exists for — whether an
aged merge's lockfile still resolves under today's pnpm.

VERDICT: note — the 31s serialized window is measured; the polling ceiling is arithmetic, and the new job's wall time is unmeasured

### VISUAL EVIDENCE

```text
VISUAL CHECK: not applicable
WHY: no rendering path changed. Ten changed files, all under `.github/` — two workflow
     bodies, one workflow comment, one grep line in release-gate.yml, two modules and
     four test files. No package source, no CSS, no story, no `.doc.mjs`, no DOM.
     The colour grep returns one hit and it is a PR number in prose; the ARIA/role/
     string grep returns 0. The decision comes from the changed paths, not from the
     `ci:` label.
```

No frames, and the reason is the first acceptable one: nothing rendered changes.

VERDICT: clear

### REMEDY SEARCH

```text
REMEDY SEARCH: not triggered — no proven visual defect
```

### A11Y & I18N

n/a — `grep -nE "aria-|role=|useTranslator|t\('@astryx"` over all ten changed files returns
**0**. The strings this diff adds are workflow log lines, `refuse()` messages and
commit-status descriptions read by a maintainer in a CI log — not catalog surface. The one
finding lives in exactly those strings and is filed in IMPACT and BREAKING rather than here,
because its audience is the maintainer reading a status, not an AT user.

VERDICT: clear

### JUDGEMENT

```
PROBLEM        clear
SOLUTION       clear
ARCHITECTURE   clear
IMPACT         note — the deferred state is presented as temporary and is terminal
API            clear
THEMING        clear
BREAKING       note — one unintended behaviour change, in what two statuses say
PERFORMANCE    note — 31s serialized window measured; polling ceiling arithmetic; new job unmeasured
VISUAL         clear
A11Y & I18N    clear
```

**Read against the bodies, not the labels (R34d).** Two things only this level sees, both
checked. First, ARCHITECTURE's `clear` is carrying the whole review: it is where both of
round 2's blocks actually died — the `createCommitStatus` sweep and the compare-and-swap
read — so it is a positive finding, not an absence. Second, the three notes do **not**
compound: the wording note reaches a maintainer reading a status, the performance note
reaches the runner budget, and neither makes the other worse.

Applied to every `clear` and `note`: is there a sentence in a body a user would call a bug?
The strongest candidate is IMPACT's *"stays there"* paragraph. It ends with a person who
has a working, documented one-input remedy and a linked run telling them the state — nobody
is stuck, nothing is silent, and the baseline outcome is identical to main's. That is a
note, and it is the highest thing in the review.

**The two named blockers, and how each was confirmed a second, independent way (R16g).**

**1. `latestCompleted` vs `newerActive` — CLOSED.** Read `resolveCIState`
(`promotion-identity.mjs:219-278`) and `expandCIHistory` (`:293-328`), then drove **27
cases** through my own harness rather than the repo's tests. Every one behaves, and every
uncertain one fails closed:

| case | result |
|---|---|
| same run, attempt 3 `in_progress` / `queued` | latestCompleted `100/2`, **defers** |
| same run, attempt 3 completed success / failure | **refuses** — superseded |
| same run, attempt 3 **cancelled** | latestCompleted `100/2`, **proceeds** — no new evidence |
| same run, attempts 3+4 cancelled | latestCompleted `100/2`, **proceeds** |
| same run, attempt 3 cancelled + attempt 4 in progress | latestCompleted `100/2`, **defers** |
| different run 200/1 in progress | **defers** |
| different run 200/1 completed | **refuses** |
| different run 200/1 cancelled | **proceeds** |
| different run 200/2 in progress over 200/1 completed | **refuses** (the completed attempt superseded) |
| different run 200/2 in progress over 200/1 cancelled | **defers** |
| **older** run 90/1 in progress or completed | **proceeds** — an older run is not newer evidence |
| list order reversed, duplicate ids either order | identical answers — order-independent |
| non-CI runs, malformed entries | ignored |
| empty list · no non-cancelled completed attempt · `completed/skipped` | **refuses** (fail-closed) |
| response not an array | **refuses** `actions-response-invalid` |
| accepted attempt older or newer than the resolved latest | **refuses** |

Repro: `node /tmp/probe5600/ci-matrix.mjs` (banked below). Third confirmation on the live
API: `runs/33041576630/attempts/1` really does carry `name:"CI"`, `run_attempt`, `status`
and `conclusion`, so the historical-expansion path feeds `identity()` valid records — that
was an assumption worth running rather than asserting.

**2. `recovery_complete` — CLOSED.** The gate is
`always() && steps.promote.outputs.publication_confirmed == 'true' && steps.gate.outcome == 'success' && steps.release.outcome == 'success'`
(`visual-acceptance-promote.yml:422-426`), and `recoveryOperationResult` additionally
requires `jobResult === 'success'`. Drove the full 8×10 truth table: `success` is projected
**only** on the complete conjunction. Every partial produces the right thing —

- published + gate + release + job all ok → `success: Accepted pixels promoted to the visual baseline.`
- published, gate dispatch failed → `failure: Baseline published, but the fresh release gate dispatch failed.`
- published, lock release failed → `failure: Baseline publication finished, but lock release failed.`
- push failed 5× → `failure: Merged pixels did not promote to the visual baseline.`
- cancelled after push → `failure` (conservative; a re-dispatch is idempotent)
- deferred at either stage → `pending`, never `success`

The four inputs are also each genuinely earned: `publication_confirmed` is written only on a
successful push **or** a true no-op after `visual-acceptance.mjs promote` has verified
canonical hashes and the baseline preimage (`:369-377`); `promote` writes the manifest inside
`visual-gate/baseline`, so `git add visual-gate/baseline` cannot miss it; the gate step
converts a dispatch error into a step failure via `core.setFailed`; and the release step
exits 1 on a lock-release failure. Second method: I also checked the *leak* direction — a
deferral discovered **after** `wait` still runs the `always()` release step, which removes
both the ticket and the holder (`baseline-publication-lock.mjs:221-244`), so the lock is not
stranded on the one path where it is actually held.

Repro: `node /tmp/probe5600/complete-matrix.mjs`.

**GOAL:** `met`. The race: the Actions group is gone from both publishers
(`grep -n concurrency` → nothing) and two real-git harnesses prove a newer run neither
cancels nor overtakes an older one. The recovery: driven live against #5162 at this head —
`expandCIHistory` + `resolveCIState` resolve to `latestCompleted 33041576630/2`,
`newerActive: null`, matching the acceptance pointer on `gh-pages`
(`current.json` → `run 33041576630, attempt 2`), so the lane reaches promotion for the
motivating case. 224 tests green in the visual-gate suite at this head.

**DISPOSITION:**

- **statuses are written in the recovery lane's vocabulary; a plain merger reads them**
  → *blocks now: no.* **Nit in the approving comment**, both instances named. Two occurrences:
  all 14 `Recovery refused:` descriptions reach the automatic closed-PR lane, and
  `pending — Visual promotion deferred` promises a later attempt that nothing schedules.
  Confirmed both ways: read the descriptions, then grepped the repo for anything that
  dispatches this workflow — only test files match.
- **a deferred promotion is terminal until a human dispatches** → *blocks now: no.* Folded
  into the nit above as its sharper instance, because the cheap fix is one clause in the
  description; the expensive fix (a resume trigger) is a separate decision. **Accepted for
  this PR** on the evidence that main leaves the identical case unpublished and unmarked, so
  this is an improvement, not a regression — and it is the author's own change to weigh.
- **`recoveryComplete()` is exported, tested, and never called** → *accepted.* The YAML
  clauses are string-pinned by `workflow-concurrency.test.mjs:299-300`, so the two encodings
  cannot drift silently.
- **the polling ceiling (~150 clones over a 75-minute contended wait)** → *accepted, and I
  say who pays*: the library, in runner minutes, only under real contention. Not a user cost.
  I would accept it; recording it so the next person meets a choice rather than a surprise.
- **a transient `gh-pages` clone failure in `resolve` now writes red on a merged head** →
  *accepted.* It is the price of decision 6, and fail-closed is the right direction for a gate.
- **corrupt `holder.json` has no self-heal** → *accepted*, unchanged from round 2: only this
  code writes that file, git commits it whole, and the test pins fail-closed.
- **`const REPO = 'facebook/astryx'`** → *accepted*, unchanged from round 2.
- **aged-merge `--frozen-lockfile` unmeasured** → *follow-up in the PR body*: one clause
  naming the risk, or the first real aged recovery finds it.
- **#5520 also edits `visual-baseline.yml`** → one sentence, not a finding: whichever lands
  second needs a merge.
- **`actionlint` SC2010 at `release-gate.yml:287`** → *not raised*. Pre-existing `ls | grep`;
  this diff only adds `publication-queue` to the existing exclusion (R13). Otherwise
  `actionlint` reports only the repo's known `2-core-ubuntu-arm` runner-label warnings, and
  no new finding in either changed publisher.

**ADVICE:** proven, cited from the diff rather than invented. The lane is already resolved
and already in the failing step's environment as `RECOVERY`
(`visual-acceptance-promote.yml:135`), where it currently only chooses `MISSING_OK`; the
descriptions at `promotion-identity.mjs:11-37` are the only thing that hardcodes "Recovery".
I did not build the change, and I am not prescribing the shape.

**AUTHOR CAN PROCEED:** `yes`. The finding is optional and the acceptance criterion is one
line: a status written on a plain merge should not describe a recovery, and a status that
says "deferred" should say what ends the deferral. Nothing is withheld — no new owner, no
public concept, no system boundary, no uncovered design, no accepted measured cost that is
mine to accept.

**WORST OUTCOME:** *"their merged head goes `pending — Visual promotion deferred: a newer CI
retry is still active` and stays there"* (IMPACT) → **approve with a nit.** The person is not
stuck: the status is linked to the run, the description is true at the moment it is written,
the baseline outcome is identical to main's for that case, and the one-input recovery
dispatch this PR ships is the working remedy. What is wrong is that the word promises a
process nobody scheduled.

**JUDGEMENT NEEDED:** none — no new public concept; the one design question this PR settles
(Actions concurrency vs a durable queue) is answered in its own body with a reason Actions
concurrency cannot serve, and `cleanup-previews.yml:41` and `release-gate.yml:251` already
write that rule against the repo itself.

**MERGE: hold.** R26 — a new cross-workflow lock on the release path is never merged
unattended, CI on this head is still `in_progress`, and the author has explicitly asked
visual-governance ownership to merge it. **I would take it as it stands.**

```
approve

1. [not blocking] the failure and deferral descriptions are written for someone who
   dispatched a recovery, and the automatic closed-PR lane reaches both
   → a maintainer whose merged PR had a stale acceptance reads "Recovery refused" on a
     run nobody dispatched; and one whose CI was re-run reads "deferred", which promises
     a later attempt that nothing schedules
                        · .github/scripts/visual-gate/lib/promotion-identity.mjs:18, :20
```

### REVIEW

> Thanks — latest-completed vs newer-active holds, and success now really means published. Same nit as last round, and `pending — deferred` has it too: it promises a retry nothing re-runs.

(28 words, counted. No Discord clause — internal author. No full-review link — her own PR.
No code block and no closing question: those are request-changes devices and this is an
approve. `[Reviewed by Robohands]` is appended at post time and is deliberately absent above.)

### INLINE
- `.github/scripts/visual-gate/lib/promotion-identity.mjs:20` — Deferred until when? Nothing seems to re-run promotion once that retry finishes.
  - anchored line, pasted: `'Visual promotion deferred: a newer CI retry is still active.',`
- `.github/scripts/visual-gate/lib/promotion-identity.mjs:18` — Still "Recovery refused" — the plain closed-PR merge reaches this one too.
  - anchored line, pasted: `'Recovery refused: acceptance is not from the latest completed CI attempt.',`

### EVIDENCE I DID NOT SPEND
- `active-ci-retry` lives inside a map called `FAILURE_DESCRIPTIONS` although it is a
  deferral, not a failure. Harmless — nothing `refuse()`s with that code, and I checked
  every code against every key: the only asymmetry is `infrastructure-failure`, which
  `promotionFailure()` covers with its own fallback.
- `resolveCIState` and `loadCIHistory` read `workflow_runs` at `per_page=100` with no
  pagination. Same on main, and one CI run per head makes it moot today.
- `checkoutPages` honours an `ASTRYX_BASELINE_QUEUE_URL` env override in production code —
  it is the seam the real-git tests use. Unset in every workflow; nothing to raise.
- A CI run that completes with conclusion `skipped` would be treated as new evidence and
  refuse the acceptance forever. Fail-closed and I could not find a way to reach it.

### TIME
```
TIME  total 21m
  setup       0m   worktree already at the exact head, clean, node_modules present
                   (warm main reused: n/a — no build or Storybook needed)
  reading     7m   loop version, brief, critic (five chunked reads), PR body, the wiki
                   record of round 3, the full diff, both modules, both publishers,
                   main's version, the c16e6d0→head diff
  measuring   7m   224-test suite · my 27-case CI matrix · my 8×10 completion matrix ·
                   live #5162 status, CI runs, attempts endpoint and gh-pages pointer ·
                   actionlint · checkout@v7 action.yml · refusal-code drift ·
                   theming/a11y/baseline-writer greps
  writing     6m   draft, critic pass 1, rewrite, critic pass 2
  waste       1m   ran `node --test` on vitest files before checking the runner; and
                   chunked the critic in five reads again because the read tool caps at
                   2000 lines and elides the middle — rounds 2 and 3 both recorded this
                   same waste and the fix (chunk from the first read) is still not in
                   the kit
```

### WHAT I COULD NOT VERIFY
- The queue inside real GitHub Actions. The compare-and-swap was driven against real git
  with real pushes; not against two concurrent Actions runs.
- That a fork PR's merged checkout now succeeds. `allow-unsafe-pr-checkout` is a real
  `actions/checkout@v7` input (its `action.yml:101`) and the ancestry proof is sound, but I
  did not run a fork promotion.
- A real end-to-end deferral. Every branch was driven in isolation; no live merged head with
  an in-flight retry existed to dispatch against.
- The `d75c64f` CLEAR. That ref is not fetchable from `origin`, so it is reconciled from the
  wiki record rather than from bytes.
- R17: this run is read-only by instruction, so the `Review-5600` page was **not** updated.

---

## Critic passes (this session, both roles performed here)

### PASS 1 — on the first draft
```
## #5600
VERDICT CHECK: correct — the maintainer herself, high risk, nothing blocks → approve-with-nit
LENGTH: 26 words → ok (cap 30); inlines 10 and 10 → ok (cap 15)
VIOLATIONS:
  R2h — inline voice is flat, no hedge: "Nothing re-runs promotion after the retry completes."
        Her register hedges ("Hmm", "Might need", "Probably can").
  R1e — the draft gestures at the prior round ("Still the last round's nit") but the private
        presentation had not yet QUOTED the posted COMMENTED review. The gate withholds the
        draft until it does.
  minor — the summary named the two instances without saying they are one shape, so the
        author reads two unrelated nits.
WOULD SHE HAVE POSTED IT: no — the R1e gate is mechanical and had not been satisfied.
REWRITE: applied — quoted the prior review verbatim in PRIOR REVIEW, hedged inline 1,
         and joined the two instances with "has it too".
```

### PASS 2 — on the rewrite
```
## #5600
VERDICT CHECK: correct
LENGTH: 28 words → ok; inlines 12 and 11 → ok
VIOLATIONS: none found.
  R1  frame set before reading code; bucket and risk stated · R1e prior review quoted and
  explicitly extended · R1f commit type checked against the diff and called honest ·
  R1g-surface no shipped surface; the one internal duplicate encoding is named and shown
  to be test-pinned · R1h/R1i no visible or builder regression · R2 both caps met ·
  R2h problem + location, hedged, no consequence chain repeated at the line ·
  R2j nothing of her solution restated back to her · R2k no hedged advice — the comment
  gives none, which is the approve rule · R3g checked every nit against "does this mean the
  change does not do what its title claims" — neither does · R4 problem before ask ·
  R5 stated as the class (the statuses' audience), cited by two instances · R11 the #5520
  conflict is one sentence · R12/R12b thanks first, user consequence named · R12c no rubric
  ids, no aphorism · R12d every noun identifiable · R13 the pre-existing shellcheck warning
  is named as pre-existing and not raised · R14/R14e both anchors opened and their text
  pasted · R14d head re-fetched at write time and unmoved · R15/R15e/R38/R39 no visual claim
  to frame; the obligation decision is made from changed paths with the greps shown ·
  R16 every slot present with a verdict line · R16b API enumerated with a signature ·
  R16d BREAKING's non-"no" answers all reach JUDGEMENT · R16e the verdict is approve and no
  finding is marked BLOCKS · R16f-repro every number carries its reproduction · R16g both
  "closed" calls confirmed a second, independent way · R18/R18g zero Effects stated in one
  line; measured what was measured, named what was not, and left the acceptance where it
  belongs · R19 the risk class is stated, not implied · R26 merge held, with a recommendation
  rather than a shrug · R29/7d the findings share a parent and are written at that level ·
  R31/R2d the public REVIEW block carries no internal reference or control state ·
  R32 the class was enumerated (attempt states × run identity × ordering), not the case ·
  R34a filed against the descriptions that cause the reading, not the docs that describe it ·
  R34c nothing marked "checked by me" rests on a source read where behaviour decides ·
  R36 versions recorded at gate 1 · R40 LANE full with its reason · R41 three whys ·
  R42 severity and burden match · R43 remedy search not triggered.
WOULD SHE HAVE POSTED IT: yes.
REWRITE: not needed.
```
