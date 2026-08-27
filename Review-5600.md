# Review #5600 — trusted visual acceptance recovery dispatch

### PR
#5600 ci: add trusted visual acceptance recovery dispatch by cixzhang  (bucket: the maintainer herself)

### HEAD REVIEWED
c16e6d03d1274bd61cca7650ab09d96dd27368c2

### VERSIONS
LOOP VERSION: 1.5.0
AUDIT RUBRIC: 1.13

STEP 0 — head repo owner is `facebook`; trusted. `.github/workflows/` is touched, so
all ten files were read before anything ran: no dependency, lockfile, `scripts` or
husky change. Two executable modules; both shell out with array args, no shell.

R1f — `ci:` is honest about the paths (ten files, all under `.github/`, nothing
shipped) and understates the blast radius: this decides which pixels become the
release baseline, and it now also owns a cross-workflow lock.

R19 — not low-risk. R26-shaped: a durable publication queue is a concept the repo
did not have, it has its own module, and a second workflow already adopts it.
Never merged unattended. There is no ruling to hand over — the design question
(Actions concurrency vs a durable queue) is answered in the body with a reason
Actions concurrency cannot serve, and `cleanup-previews.yml:41` and
`release-gate.yml:251` already write that rule against the repo itself.

LANE: full.

PRIOR REVIEW (R1e / R31b) — `pulls/5600/reviews` and `pulls/5600/comments` are both
empty. Nothing was ever posted, so there is no colleague to extend or contradict.
Our own two unposted rounds reconciled against these bytes:

| prior finding | status at c16e6d0 | evidence |
|---|---|---|
| r1: `jq -e` on a false result kills the step | fixed, stays fixed | `:148`/`:157` read `jq -r '.ok'` / `jq -r '.found'` |
| r1: latest-CI rule unstated | fixed, stays fixed | body's Risk paragraph; and now `promotion-identity.mjs:189-191` |
| **r2 BLOCK: `group: visual-baseline` cancels a pending accepted promotion** | **FIXED** | `grep -n concurrency` over both publishers returns nothing. Replaced by a git-backed FIFO on `gh-pages`. Driven against real git: 10 lock tests pass, including "queues two real runs without cancelling or overtaking the older one" and "keeps mutual exclusion when a lower-id run enqueues after the holder" |
| **r2 BLOCK: resolve-stage refusals post no `visual-acceptance` status** | **FIXED** | new `project-status` job, `:354-356`, `if: always() && needs.resolve.outputs.head_sha != ''`, `statuses: write`. Driven the projection: validation failure → `failure` + description; no acceptance → `null` (main's silence preserved); promote failure with no description → generic fallback. The test asserts no `createCommitStatus` exists anywhere before that job |
| r2 note: decision 5 recorded but not argued | fixed | `pr-comment.yml:28-32` states the boundary; the Why states the race as its own problem |
| r2 accepted: fork-PR checkout refusal | **fixed, not merely accepted** | `allow-unsafe-pr-checkout: true` at `:240`. It is a real `actions/checkout@v7` input — read the action's own `action.yml` at `v7`, line 101 |
| r2 accepted: `const REPO = 'facebook/astryx'` hardcoded | unchanged | `promotion-identity.mjs:9`. Still only the upstream repo runs this |
| r2 follow-up: aged-merge install unmeasured | unchanged | still unmeasured |

R31c — `git log 8bb01b1f095..origin/main -- .github/workflows/ .github/scripts/visual-gate/`
is empty. Main has not moved under this diff. The head is rebased past #5604, and
#5604's own test (`defers broad trusted scopes before downloading or capturing
Storybook`) is untouched by this diff; what this PR replaces is the older
`uses the same head identity for post-merge promotion`, which asserted the group
that is deliberately gone.

---

### PROBLEM

WHY 1: a post-merge promotion fails, and the only retry re-runs the historical
workflow — the same code that failed. Separately, the two baseline publishers used
different concurrency groups and could race.
WHY 2: the person who reviewed and signed those pixels cannot get them into the
baseline; the acceptance record is immutable and stranded.
WHY 3: the next release gate then calls their own approved change a regression, so
the gate that exists to stop unreviewed pixels shipping starts producing red nobody
believes.

USER-FACING PROBLEM: a maintainer accepted #5162's pixels; the promotion failed and
that head still carries `visual-acceptance failure — Merged pixels did not promote
to the visual baseline`, re-checked live at this head's time. The acceptance is
intact and valid today. Demonstrated, not asserted.
PROBLEM SEVERITY: broken task — no path from a valid signed acceptance to the baseline.

Repro: `gh api repos/facebook/astryx/commits/66ef14d69ed5f32c469c78cb2e8395bfe23ec633/status`

VERDICT: clear

### SOLUTION

**Plain language.** When a merged PR's reviewed pixels fail to reach the baseline, a
person can ask the system to try again using nothing but a PR number. The system
looks the PR up itself, refuses anything that is not a merge already on main,
rebuilds that exact merged commit in a folder of its own, re-photographs only the
frames a human signed, and publishes only if every byte matches. Publishing takes a
numbered turn in a queue that lives in the repository rather than in the CI
provider, so a third arrival can never cancel a waiting one, and whatever the
outcome a separate job always writes the answer onto the merged commit.

```
SOLUTION  (6 decisions · ~1,006 runtime lines of 1,786; the other 780 are tests)
  1. main-only workflow_dispatch keyed on a PR number                    [the fix]
  2. resolve + promote split: control code from main, the merged tree
     built in .visual-merged-source, fork merges opted in explicitly     [the fix]
  3. identity / pointer / record / CI checks in promotion-identity.mjs   [evidences 1-2]
  4. the latest-CI rule is "newest COMPLETED CI run"                     [stated, Risk para]
  5. a durable gh-pages FIFO queue replaces Actions concurrency for
     both baseline publishers                                            [the race problem]
  6. one always-running job projects the visual-acceptance status        [closes the red 1 opens]
```

No split is asked for. 1, 2, 3 and 6 are one decision wearing four hats — the
dispatch surface, the trusted/merged checkout split, the module that makes the split
testable, and the status that closes the loop the dispatch opens; none ships alone.
5 now traces to a problem the body states in its own paragraph, which is what round
2 asked for. 4 is a one-line rule, recorded.

STEP 7d, early hypothesis: *everything I find will be a child of "the queue is new
code on the release path".* Answered below: the queue is the best-evidenced thing in
the diff, and the hypothesis was refuted. The one finding that survived is in the
wording of a failure, not in the queue.

R1j audit (STEP 7a, run): every runtime decision now traces to a stated problem —
the Why states both the stranded-acceptance problem and the publication race, and
the pr-comment.yml comment states the cancellation boundary. No unargued change left.

BURDEN: medium-high — a 429-line lock module, a third job, a second checkout and a
second `pnpm install --frozen-lockfile`.
BURDEN MATCH: proportionate — a broken task plus a race that silently drops signed
pixels earns this machinery.

VERDICT: clear

### ARCHITECTURE

```
OWNER:         the visual acceptance gate — visual-acceptance.yml records,
               visual-acceptance-promote.yml publishes, visual-baseline.yml
               promotes by hand
TIER 1:        gh-pages publication, shared with deploy.yml, cleanup-previews.yml,
               compact-gh-pages.yml, release-gate.yml
TIER 2:        none
SEAMS:         pull_request_target closed · workflow_dispatch · the gh-pages branch ·
               the visual-acceptance commit status · the publication queue
BEHAVIOR UNIT: baseline-publication-lock.mjs and promotion-identity.mjs — two real
               extractions, pure entry points, focused tests, workflows keep the
               lifecycle. No React, so R35's Effect threshold does not apply.
```

| SEAM | DRIVEN RESULT |
|---|---|
| FIFO under contention, real git | **works** — two-run and late-lower-id harnesses both pass against a real bare remote; no cancellation, no overtaking |
| abandoned ticket / 404 run | **works** — driven; the waiter prunes and proceeds |
| corrupt holder | **fails closed** — driven; refuses rather than stealing the turn |
| stray non-ticket JSON | **works** — driven; removed, then the turn is claimed |
| promote against sandbox fixtures | **works** — 62 tests green at this head, including duplicate dispatch |
| recovery identity, live #5162 | **works** — the accepted pointer `33041576630/2` is that head's only `CI` run and it is completed |
| the status projection | **works** — driven all four branches directly |
| the queue inside real GitHub Actions | **not driven** — real git, not a real Actions run |
| a fork-PR merged checkout | **not driven** — the input exists in checkout@v7's schema; I did not run a fork promotion |

Does the implementation live with its owner? **Yes, and this is the change.** The
only `createCommitStatus` now sits in `project-status`, a job with `always()` and no
dependency on promote succeeding — so the two ways round 2 found for the report to
disappear (a skipped promote, a cancelled promote) no longer exist. The queue's turn
is taken by a git compare-and-swap: `claim` writes `holder.json` and pushes, and a
losing push re-clones and re-reads, so two runs cannot both hold it.

The one publisher path I looked for and did not find: nothing writes
`visual-gate/baseline` except these two workflows. `pr-comment.yml` reads the
baseline (`--baseline`) and pushes only its evidence path; `release-gate.yml` and
`ci.yml` read it. So "serializes with every baseline publisher" is true as written.

VERDICT: clear

### IMPACT

**Someone merging a PR with accepted pixels.** A promotion that does not happen now
says so on their merged commit on every path but a human cancelling the run, and a
stranded acceptance has a one-input retry that runs today's code. That is the whole
point of the change and it lands.

**Fork contributors.** The automatic lane can now check out the merged commit, so
their promotions stop failing at checkout — the gap round 2 recorded as accepted is
closed rather than carried.

**Anyone promoting a baseline by hand.** Manual promotion now takes a numbered turn
behind any acceptance promotion with an older run id, and its cap moved from 20 to 90
minutes. Nothing is cancelled any more; the cost is waiting.

**What landing this newly exposes.** On a plain merge — nobody dispatched anything —
a stale or mismatched acceptance now marks the merged head
`Recovery refused: acceptance is not from the latest completed CI attempt`. Main said
`Merged pixels did not promote to the visual baseline`. The red is still there and
still linked to the run, so nothing is hidden; the sentence just describes an event
that did not happen.

VERDICT: note — the automatic lane inherits recovery-shaped wording

### API

No published package API change — ten files, all under `.github/`; no barrel, export,
prop or type.

```
+ workflow_dispatch.inputs.pr_number : string, required   (operator surface, not shipped)
```

Ossification: low. A workflow input is not published surface. Every other identity —
head, merge, run, attempt, record path, baseline key — is server-resolved, and the
number is validated at `:71` and again at `promotion-identity.mjs:95`. The body's
claim that human input supplies none of them holds; I checked each one.

VERDICT: clear

### THEMING

n/a — CI only. The colour grep over all ten changed files returns one hit and it is
`#5123` inside a comment in `visual-baseline.yml:19`, not a value. No new theme targets.

VERDICT: clear

### BREAKING

Consumers who can be broken: not npm — every author merging into main, plus the
release gate that reads the baseline.

| axis | answer |
|---|---|
| API | no — nothing published changes |
| Visual | no — no rendered code, CSS or story touched |
| Theme | no — no target, token or override touched |

**Behaviour: three changes, two intended and argued, one not.**

1. **Post-merge promotion leaves the head-branch cancellation group.** Intended and
   argued in `pr-comment.yml:28-32`. I checked the case the argument turns on and the
   case it does not cover. A genuinely newer CI *run* that is still in progress no
   longer blocks promotion — main's `[.workflow_runs[]|select(.name=="CI")][0]` then
   `LATEST_STATUS != completed` refused it; `find(name==='CI' && status==='completed')`
   accepts the accepted attempt. Safe, because the merged commit is recaptured and the
   canonical pixels must equal the immutable accepted hashes before any write. A
   *rerun* is not that case: it is a new attempt on the same run id — verified live,
   #5162's head has exactly one `CI` entry, id `33041576630`, attempt 2 — so main and
   this head both refuse while it is in flight. The body's sentence is about runs and
   is true of runs.
2. **Manual baseline promotion is serialized and its cap moves 20 → 90 minutes.**
   Intended; the waiting is the price of never cancelling.
3. **The automatic lane's failure description changes to recovery wording.** Not
   intended, not stated. This is the finding.

States walked: no acceptance recorded · acceptance current · superseded · record
missing · record identity mismatch · stale CI attempt · repeat dispatch · unmerged PR
· non-main base · merge not an ancestor of main · fork head · queue empty · queue
contended · holder abandoned · holder corrupt.

Far side of the bound (R14f): the wait timeout is 75 minutes inside a 90-minute job,
and it is reached after capture, so a timed-out waiter still fails inside its own job
and still releases its ticket via the `always()` step.

VERDICT: note — one unintended behaviour change, in text

### PERFORMANCE & RESOURCES

No React: no effects, listeners, observers or render cost, and nothing ships in a
bundle.

Measured, from the last real accepted promotion on main (run `33054515447`): the job
was 7m04s end to end and `Verify and promote the baseline` was **31s** of it. That
31s window is the only part the queue serializes, because `enqueue` runs before the
build and `wait` runs after capture — so N concurrent promotions still build in
parallel and only take turns to push. Against round 2's measured burst (three
accepted promotions starting inside 41 seconds) that is about 8-9 minutes wall clock
for all three — arithmetic from those two measured numbers, not a third measurement,
and labelled as such.

Added and **not** measured, said rather than implied: the new `project-status` job's
own wall time (a checkout plus one API call on `ubuntu-slim`), the per-command
`gh-pages` clone cost of `enqueue`/`wait`/`release`, and the case recovery exists for
— whether an aged merge's lockfile still resolves under today's pnpm.

Repro: `gh api repos/facebook/astryx/actions/runs/33054515447/jobs --jq '.jobs[]|.steps[]|"\(.number) \(.name) \(.started_at)->\(.completed_at)"'`

VERDICT: note — the serialized window is 31s measured; the new job's wall time is not measured

### VISUAL EVIDENCE

```text
VISUAL CHECK: not applicable
WHY: no rendering path changed. Ten changed files, all under `.github/` — two workflows'
     bodies, one workflow comment, one grep line, two modules, four test files. No package
     source, no CSS, no story, no `.doc.mjs`, no DOM. The colour grep returns one comment
     and the ARIA/string grep returns 0.
```

No frames, and the reason is the first acceptable one: nothing rendered changes. The
decision comes from the changed paths, not from the `ci:` label.

VERDICT: clear

### A11Y & I18N

n/a — `grep -nE "aria-|role=|useTranslator|t\('@astryx"` over all ten changed files
returns 0. The strings this diff adds are workflow log lines, `refuse()` messages and
commit-status descriptions read by maintainers in a CI log — not catalog surface.
That is exactly where the one finding lives, and it is filed in IMPACT rather than
here because its audience is the maintainer reading a status, not an AT user.

VERDICT: clear

### JUDGEMENT

```
PROBLEM        clear
SOLUTION       clear
ARCHITECTURE   clear
IMPACT         note — the automatic lane inherits recovery-shaped wording
API            clear
THEMING        clear
BREAKING       note — one unintended behaviour change, in text
PERFORMANCE    note — 31s serialized window measured; new job's wall time not measured
VISUAL         clear
A11Y & I18N    clear
```

Read against the bodies. Two things only this level can see, and both were checked:
ARCHITECTURE's body is where round 2's two blocks actually died — the `createCommitStatus`
sweep and the compare-and-swap read — so the `clear` there is carrying the weight of
the whole review, not describing an absence. And the three notes do not compound: the
wording note and the unmeasured-job note touch different audiences and neither makes
the other worse.

Applied to every `clear` and `note`: is there a sentence in the body a user would call
a bug? The strongest candidate is IMPACT's wording paragraph, and it ends "the red is
still there and still linked to the run" — nobody is stuck, nothing is silent.

STEP 7d, late: the findings do not share a parent, because there is only one. The early
hypothesis was refuted, which is the honest result: the new lock is the best-evidenced
code in the diff.

**GOAL:** `met`, and I am precise about who drove what. Race: driven by me at this
head — the Actions group is gone from both publishers, and two real-git harnesses
prove a newer run neither cancels nor overtakes an older one. Recovery: round 2 drove
`resolvePullRequestIdentity` and `assertLatestCompletedCI` live against #5162 and got
`33041576630/2`; this round I did not re-run that probe, I re-verified the two facts
it rests on — that head's only `CI` entry is id `33041576630`, attempt 2, completed,
and the head still carries the red — plus the 34 identity unit tests at this head. So
the lane reaches promotion for the motivating case, on round 2's driven run and this
round's re-verified inputs.

**DISPOSITION:**
- automatic-lane failures say "Recovery refused" → **blocks now: no. Optional nit in
  the approving comment**, with the fix named. Driven: the real CLI on a plain-merge
  fixture (`--missing-ok true`) prints
  `"description":"Recovery refused: the acceptance record identity did not match."`
  Repro: a temp `pages/visual-gate/acceptances/42/<head>/current.json` pointing at
  `900/1/acceptance.json` whose record says `pr: 43`, then
  `node .github/scripts/visual-gate/lib/promotion-identity.mjs resolve-acceptance
  --pages <tmp> --pr 42 --head <head> --missing-ok true` — `--missing-ok true` is the
  automatic lane's own flag, set at `visual-acceptance-promote.yml:142`.
- post-merge promotion leaves the head-branch cancellation group (BREAKING 1) →
  **not raised, and here is why**: it is the PR's stated purpose, argued in
  `pr-comment.yml:28-32`, and the safety it trades on is the recapture plus canonical
  equality, which I checked rather than took — a rerun still refuses on both main and
  this head, and only a genuinely newer in-flight *run* is newly allowed through.
- round 2's lock block → **withdrawn**, fixed and driven
- round 2's status block → **withdrawn**, fixed and driven
- round 2's fork-checkout note → **withdrawn**, fixed; the input is real
- manual promotion can now wait up to 75 minutes instead of failing at 20 →
  **accepted, and it is the author's own stated tradeoff**: a queue that never cancels
  costs waiting. The library pays runner minutes; no user waits on it.
- corrupt `holder.json` has no self-heal and no written recovery step →
  **accepted**: only this code writes that file, git commits it whole, and the test
  pins fail-closed. Worth one line in the workflow comment if it ever bites; not
  raised on the PR.
- `const REPO = 'facebook/astryx'` at `promotion-identity.mjs:9` → **accepted**,
  unchanged from round 2. Only the upstream repo runs this.
- aged-merge `--frozen-lockfile` unmeasured → **follow-up in the PR body**: one clause
  naming the risk, or the first real aged recovery finds it.
- #5520 also edits `visual-baseline.yml` → **one sentence, not a finding**: whichever
  lands second needs a merge.

**ADVICE:** proven remedy, cited from the diff rather than invented — the lane is
already resolved and already in the failing step's environment as `RECOVERY` at
`visual-acceptance-promote.yml:133`, where it currently only picks `MISSING_OK`. The
descriptions in `promotion-identity.mjs:11` are the only thing that hardcodes
"Recovery refused". I did not build the change.

**AUTHOR CAN PROCEED:** yes — the note is optional and the acceptance criterion is one
line: a plain merged PR whose acceptance is stale gets a status that does not say a
recovery was refused. Nothing is being withheld: no new owner, public concept, system
boundary, uncovered design or accepted measured cost.

**WORST OUTCOME:** *"a stale or mismatched acceptance now marks the merged head
`Recovery refused: acceptance is not from the latest completed CI attempt`"* (IMPACT)
→ approve with a nit. The status is red, linked and accurate about the outcome; only
its noun is wrong.

**JUDGEMENT NEEDED:** none — no new public concept, and the one design question this
PR settles is answered in its own body by a mechanism the repo already documents
twice.

MERGE: hold — R26: a new cross-workflow lock on the release path is never merged
unattended, CI on this head is still `in_progress` with `visual-acceptance pending`,
and the author has asked for visual-governance ownership to merge it. I would take it
as it stands.

```
approve

1. [not blocking] every entry in FAILURE_DESCRIPTIONS starts "Recovery refused:",
   and the automatic closed-PR lane reaches the same descriptions
   → a maintainer whose merged PR had a stale acceptance reads
     "Recovery refused" on a run nobody dispatched, and goes looking for
     a recovery that never happened
                        · .github/scripts/visual-gate/lib/promotion-identity.mjs:11
```

### REVIEW

> Thanks — the durable queue and the status projection both look right. One nit: on a plain merge the failure status now reads "Recovery refused", for a recovery nobody ran.

(29 words, counted. No Discord clause — internal author. No full-review link — her own
PR. No code block and no closing question — this is an approve, and those are
request-changes devices. `[Reviewed by Robohands]` is appended at post time and is
deliberately not in the block above.)

### INLINE
- .github/scripts/visual-gate/lib/promotion-identity.mjs:11 — Every one says "Recovery refused", but these fire on plain merges too.
- .github/workflows/visual-acceptance-promote.yml:133 — RECOVERY is already here if the wording wants to know the lane.

### EVIDENCE I DID NOT SPEND
- The lock's unit tests label tickets `normal` / `recovery` / `manual`, but production
  `ticketValue()` writes no such field — the ordering is pure run id. The tests are
  right; their names promise a distinction the code does not make.
- `release-gate.yml`'s gh-pages prune now excludes `publication-queue`, so the queue
  cannot be swept away by the twenty-run retention. Went looking for that hole; it is
  already closed.
- `assertLatestCompletedCI` reads `workflow_runs` without pagination and trusts the
  API's newest-first order. Same on main, and one CI run per head makes it moot today.

### TIME
```
TIME  total 19m
  setup        0m   worktree already at the exact head; node_modules present
                    (warm main reused: n/a — no build or Storybook needed)
  reading      7m   loop version, brief, critic (five chunked reads), the diff, both
                    modules, both publishers, main's version, rounds 1 and 2
  measuring    5m   62 tests · live #5162 run/attempt and status · checkout@v7
                    action.yml · driven CLI refusal text · driven status projection ·
                    baseline-writer, drift, theming and a11y greps
  writing      5m   draft, critic pass 1, rewrite, critic pass 2
  waste        2m   chunked the critic in five reads because the tool caps at 2000
                    lines and then elides the middle — round 2 recorded this same
                    waste and its fix (chunk from the start) was not carried over;
                    and re-derived main's latest-CI rule before checking that round 2
                    had already characterised it
```

### WHAT I COULD NOT VERIFY
- The queue inside real GitHub Actions. The compare-and-swap was driven against real
  git with real pushes; it was not driven against two concurrent Actions runs.
- That a fork PR's merged checkout now succeeds. `allow-unsafe-pr-checkout` is a real
  `actions/checkout@v7` input and the resolver's ancestry proof is sound, but I did
  not run a fork promotion.
- Not recorded in the wiki this run: R17 wants a `Review-5600` page; this run is
  read-only by instruction, so nothing was pushed.
