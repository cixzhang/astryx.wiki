### PR
#5600 ci: add trusted visual acceptance recovery dispatch by cixzhang  (bucket: the maintainer herself)

### HEAD REVIEWED
b98a6f86f3b11eb9725f040155db6687c99b4d88   <- every claim below was verified at this commit
Re-verified at write time: `gh pr view 5600 --json headRefOid` → `b98a6f86…`, OPEN, not draft, MERGEABLE, updated 15:48:14Z. Head unmoved during the run (R14d).

### VERSIONS
LOOP VERSION: 1.6.0        (~/astryx/review-loop-version.md, read at gate 1)
AUDIT RUBRIC: 1.13         (facebook/astryx wiki Component-Audit-Rubric, "Current: 1.13", last changed 2026-08-26)

**STEP 0.** Head repo owner is `facebook` — trusted. `.github/workflows/` is touched, so the whole
diff was read before anything ran: no dependency, no lockfile, no `package.json` `scripts`, no husky
hook. Only the four files changed since the last reviewed head were re-read line by line; the other
six are byte-identical to `f0fc64a`, which round 4 read in full.

**R1f.** `ci:` is honest about the paths and still understates the blast radius: this decides which
pixels become the release baseline and owns a cross-workflow lock. Checked, and said because a rule
that only speaks when it fires fires too often.

**R19 — not low-risk.** Unchanged: a durable publication queue is a concept the repo did not have,
it has its own module, and a second workflow adopts it. R26-shaped; never merged unattended.

**R31c.** `origin/main` is `d80c7889649`, which is this head's own parent
(`git rev-parse b98a6f86^` → `d80c7889649`). `git log d80c7889649..origin/main -- .github/workflows/
.github/scripts/visual-gate/` is empty. Main has not moved under the diff.

### LANE
LANE: full
WHY: ~1,350 runtime lines, a cross-workflow lock on the release path, a subsystem under R26, and a
prior review still open — four separate fast-lane disqualifiers. Not a candidate at any point.

**PRIOR REVIEW (R1e / R31b).** Two reviews exist, both **ours**, both `COMMENTED` (neither blocks),
both by `cixzhang`. `pulls/5600/comments` is empty. The live one, at `f0fc64a`, 15:14:38Z:

> Supersedes my earlier review. Reviewed exact head `f0fc64ac8aaa1e05170efa83223d57335534939c`.
> Thanks — latest-completed vs newer-active holds, and success now really means that the entire
> trusted operation completed. One non-blocking nit: the automatic lane still inherits
> recovery-shaped failure wording.

**I am extending it, not contradicting it.** Its nit is unfixed at these bytes and is carried a third
time. One delivery drift worth one line: both posted reviews carry a `Full record:` wiki link, which
the brief reserves for `.github/ENGOWNERS`/`DESIGNOWNERS` teammates and explicitly withholds on
Cindy's own PRs. This round's REVIEW omits it.

Reconciliation of every earlier finding, re-checked at **these** bytes rather than carried over:

| earlier finding | status at b98a6f86 | evidence |
|---|---|---|
| r1 `jq -e` on a false result kills the step | fixed, stays fixed | `:150 :159 :160 :244 :251 :252 :345 :352` all `jq -r`; `jq -er` only inside branches where the key exists |
| r2 BLOCK — `group: visual-baseline` cancels a pending accepted publisher | fixed, stays fixed | `grep -n concurrency` over both publishers → nothing. 10 real-git lock tests green |
| r2 BLOCK — resolve-stage refusals post no `visual-acceptance` status | fixed, stays fixed | `project-status`, `if: always() && needs.resolve.outputs.head_sha != ''` (`:431`). Drove all its branches again through the production composition |
| r2 note — decision 5 recorded but not argued | fixed | `pr-comment.yml:28-32` |
| r2 accepted — fork-PR merged checkout refused | fixed | `allow-unsafe-pr-checkout: true` at `:278` |
| r2/r3 — a rerun is a new attempt, not a new run | explicit and unchanged | `resolveCIState`; untouched since `f0fc64a` |
| **r3/r4 nit — every failure description says "Recovery refused"** | **NOT fixed** | 14 occurrences, `promotion-identity.mjs:11-37`. Carried forward |
| **r4 nit — `pending — deferred` promises a retry nothing schedules** | **NOT fixed** | `:20`; repo-wide grep for anything dispatching this workflow outside test files → **zero hits** |
| r4 note — `recoveryComplete()` exported, tested, never called | unchanged | `:471` passes a *parameter* named `recoveryComplete`, not a call to the export. Two encodings, still string-pinned by `workflow-concurrency.test.mjs` |
| r2 accepted — `const REPO = 'facebook/astryx'` | unchanged | `promotion-identity.mjs:9` |
| r4 follow-up — aged-merge `--frozen-lockfile` unmeasured | unchanged | still unmeasured |

---

### PROBLEM

WHY 1: a post-merge promotion fails, and the only retry re-runs the historical workflow — the same
code that failed. Separately, a deferral could hide a publisher that actually broke.

WHY 2: the person who reviewed and signed those pixels cannot get them into the baseline, and — new
to this revision's problem — can be shown a yellow "waiting" dot for a run that already failed with
the lock still to answer for.

WHY 3: the release gate then calls their own approved change a regression, so the gate that exists to
stop unreviewed pixels shipping produces red nobody believes, and people learn to click past it.

USER-FACING PROBLEM: a maintainer accepted #5162's pixels; the promotion failed and that head still
carries `visual-acceptance failure :: Merged pixels did not promote to the visual baseline.` —
re-fetched live during this run, not carried from the earlier record. **Demonstrated, not asserted.**

PROBLEM SEVERITY: **broken task** — there is no path from a valid signed acceptance to the baseline.

Repro: `gh api repos/facebook/astryx/commits/66ef14d69ed5f32c469c78cb2e8395bfe23ec633/status`

VERDICT: clear

### SOLUTION

**Plain language.** When a merged PR's reviewed pixels fail to reach the baseline, a person can ask
the system to try again with nothing but a PR number. The system looks the PR up itself, refuses
anything that is not already a merge on main, rebuilds that exact merged commit separately,
re-photographs only the frames a human signed, and publishes only if every byte matches. Publishing
takes a numbered turn in a queue that lives in the repository rather than in the CI provider, so a
third arrival can never cancel a waiting one. **What is new this round:** when the run both waited
for a newer check *and* broke, breaking is what the merged commit is told about — waiting no longer
speaks over it.

```
SOLUTION  (9 decisions · ~1,350 runtime lines of 2,405 changed; the other ~1,055 are tests)
  1. main-only workflow_dispatch keyed on a PR number                     [the fix]
  2. resolve/promote split: trusted control code from main, the merged
     tree built in .visual-merged-source, fork merges opted in            [the fix]
  3. identity / pointer / record / CI checks in promotion-identity.mjs    [evidences 1-2]
  4. "latest CI" means the newest COMPLETED, non-cancelled attempt        [Risk para]
  5. a durable gh-pages FIFO queue replaces Actions concurrency for
     both baseline publishers                                             [the race problem]
  6. one always-running job projects the visual-acceptance status         [closes the red 1 opens]
  7. an active newer attempt DEFERS mutation and projects pending         [Risk para]
  8. success only after publication-or-idempotent-confirmation, gate
     dispatch, lock release, and job success                              [What, bullet 6]
  9. a terminal failure or cancellation outranks the deferral, composed
     once and consumed by both the operation result and the projection
                                                                      NEW [NO STATED PROBLEM]
```

Decision 9 is this revision's whole content and it is the one that traces to nothing written down.
STEP 7a run against the current body: the Why states the stranded acceptance and the publication
race, the Risk paragraph states the retry rule and the deferral, and bullet 6 states the success
conjunction — but the only sentence about projection says *"an active retry projects pending"*
(body line 15), which at this head is the clean case rather than the rule. That is an R1j finding,
and its remedy is a clause, not a redesign. **I did not construct the rationale for it** — the
argument below is mine as a reviewer, and the body does not make it.

**No split asked** (R29). Nine is far over the smell threshold and the reasoning is unchanged from
round 4: 1/2/3/6 are one decision wearing four hats, and 7/8/9 are successive corrections *inside*
mechanism 6 — each one arrived because the previous round found the projection could lie. R29's test
is "would the first PR alone be a state we would ship": a promoter that can publish but reports the
wrong colour is not a smaller step, it is a worse one. 9 in particular cannot be split from 6; it is
6 being made correct.

STEP 7d, early hypothesis: *everything I find will be a child of "the projection has three inputs and
only one composition site, so precedence is decided in YAML where nothing can test it."* **Refuted,
and this is the most useful result of the run** — the composition moved *into* the module
(`visual-acceptance-promote.yml:469-474`), the YAML now only forwards four env vars, and
`workflow-concurrency.test.mjs:273-283` pins the call shape as strings so drift fails a test. The
finding that survived is about the PR body, not the wiring.

BURDEN: **high** — unchanged: 862 lines of new module, a third job, a second checkout, a second
`pnpm install --frozen-lockfile`, and a cross-workflow durable lock on the release path. This
revision adds 16 runtime lines to that.
BURDEN MATCH: **proportionate** — a broken task plus a race that silently drops signed pixels earns
the machinery, and decision 9 is 16 lines against a status that could read pending over a failure.
R42's inflation test passes in the other direction: a live red on #5162 is the evidence, not rhetoric.

VERDICT: note — decision 9 has no stated problem; the body's one projection sentence now under-describes the code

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
BEHAVIOR UNIT: promotion-identity.mjs and baseline-publication-lock.mjs — pure entry
               points with focused tests; the workflows keep the lifecycle. No React,
               so R35's Effect threshold does not apply.
```

**The placement question this revision raises, and it answers it the right way.** Precedence between
"deferred" and "failed" is a rule, and a rule encoded in a YAML `if:` cannot be unit-tested. This head
moves the whole composition into `recoveryOperationResult` and passes the *same* `FAILURE_DESCRIPTION`
to both it and the projection (`:469-477`), so there is exactly one place where the two facts meet.
That is the shared-owner answer, not a bigger conditional.

| SEAM | DRIVEN RESULT |
|---|---|
| the production composition, 17 reachable env tuples | **works** — my own driver, transcribed from the YAML, not from the repo's tests (below) |
| the same 17 against `f0fc64a`'s module | **2 fail** — revert-and-remeasure; the two defer+terminal cases regress to `pending` |
| whole visual-gate suite at this head | **works** — 230 tests, 18 files, green (224 at `f0fc64a`; +6 are this revision's) |
| FIFO under contention, real git | **works** — unchanged bytes since `f0fc64a`, 10 lock tests re-run green |
| YAML↔module drift | **pinned** — `workflow-concurrency.test.mjs:273-283` asserts the exact `recoveryOperationResult({…})` call shape inside the projection call |
| the queue inside real GitHub Actions | **not driven** — real git, not two concurrent Actions runs |
| a fork-PR merged checkout | **not driven** — the input is real in `checkout@v7`; I did not run a fork promotion |
| a real end-to-end deferral | **not driven** — no live merged head with an in-flight retry to dispatch against |

Does the implementation live with its owner and survive every seam? **Yes.** `createCommitStatus` on
this path exists in exactly two places, both inside this workflow and both intentional: the pending
marker at `:210` and the projection at `:480` inside `project-status`, a job with `always()` and no
dependency on promote succeeding.

VERDICT: clear

### IMPACT

**Someone whose promotion both deferred and broke.** New, and the point of the revision. Their merged
head now reads the failure — `failure :: Baseline publication finished, but lock release failed.` —
where the previous revision showed `pending :: Visual promotion deferred: a newer CI retry is still
active.` Driven both ways; the old module really does produce the yellow dot for that tuple.

**Someone whose CI was re-run and nothing else went wrong.** Unchanged: `pending — Visual promotion
deferred: a newer CI retry is still active`, and it **stays there**. Nothing re-dispatches this
workflow — its triggers are `pull_request_target closed` (already fired) and `workflow_dispatch`
(`:9-17`), and a repo-wide grep for the filename returns only test files. The yellow dot is terminal
until a person notices it and dispatches the retry by hand.

**Someone merging normally with no acceptance recorded.** Silent, still — no status written. Confirmed
through the production composition, not from the test names.

**Whoever does the independent visual-governance review this PR asks for.** They read a body that says
*"an active retry projects pending"* and a head that says *"unless something failed"*. The code is
more conservative than the sentence, so the risk is a stale mental model rather than a bad merge — but
it is the sentence they will sign off on.

**What landing this newly exposes.** Nothing on the baseline. Main already leaves the deferred case
unpublished and unmarked; this makes it visible.

VERDICT: note — the deferred state is still presented as temporary and is terminal; the body's projection sentence is now narrower than the code

### API

No published package API change — ten files, all under `.github/`; no barrel, export, prop or type.

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `~` | `recoveryOperationResult({jobResult, recoveryComplete, mutationDeferred = false, failureDescription = null})` — two optional params added, both defaulted | no — internal module, imported only by this workflow | `promotionStatusProjection` takes the same two | in-code comment at `:104-105` | ok |
| `~` | `recoveryOperationResult` return: `'success' \| 'deferred' \| 'failure'` (was `'success' \| 'cancelled' \| 'failure'`) | no — internal | — | — | ok, see below |
| `+` | `workflow_dispatch.inputs.pr_number` (required) | no — operator surface | `visual-baseline.yml` already dispatches by hand | in-workflow `description:` | ok (unchanged from round 4) |

OSSIFICATION: low, and lower than round 4's. Both new parameters are optional with defaults, so no
call site is enrolled; the only call site is `:469-474` in this same PR. A workflow input is not
published surface.

One consequence of the return-type change, enumerated rather than reasoned about: I drove every
combination of `jobResult × recoveryComplete × mutationDeferred × failureDescription` and
`recoveryOperationResult` can now produce only `deferred`, `failure`, `success` — **never
`cancelled`**. So `promotionStatusProjection`'s `promotionResult === 'cancelled'` clause (`:106`) is
unreachable in production, and the repo's own `'deferred plus cancelled job'` case pins a value the
composition cannot emit. Harmless defensive code and a test that cannot fail for the right reason;
not raised on the PR.

VERDICT: clear

### THEMING

n/a — CI only. Colour grep over all ten changed files returns exactly one hit and it is `#5123` inside
a comment at `visual-baseline.yml:19`, not a value:

```
grep -nE "#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|boxShadow|light-dark\(|stylex\.|xstyle" <10 files>  → 1 (a PR number in prose)
```

No new theme targets.

VERDICT: clear

### BREAKING

Consumers who can be broken: not npm — every author merging into main, plus the release gate that
reads the baseline.

| axis | answer |
|---|---|
| API | no — nothing published changes |
| Visual | no — no rendered code, CSS, story or DOM touched |
| Theme | no — no target, token or override touched |

**Behaviour — five changes since main. Four were argued in round 4 and are unchanged bytes. The fifth
is this revision:**

5. **A terminal failure or cancellation now outranks a deferral in the projected status.** Intended;
   **not stated in the body.** Strictly more truthful than the previous revision, and strictly more
   conservative: the only states it can move are `pending → failure`, never the reverse.

States walked at this head, through the production composition: no acceptance recorded · acceptance
current · superseded · latest-CI mismatch · record missing · identity mismatch · resolve-stage defer ·
resolve step crash · promote-stage defer at re-resolve · promote-stage defer inside the publish step ·
**defer + lock-release failure** · **defer + cancellation** · push rejected 5× · published + gate
dispatch failed · published + lock release failed · cancelled after push · job green but the
completion gate never fired · invalid PR number.

**Far side of the bound (R14f).** The bound here is the precedence itself, and the only way to see
what a precedence does is to run the inputs on both sides of it. I reverted the module to `f0fc64a`
and re-ran the identical 17 tuples: 15 unchanged, and exactly the two defer+terminal cases flip from
`failure` to `pending`. Testing this at the default (no defer) can never reveal it, which is the whole
of R14f.

VERDICT: note — one intended behaviour change that the body does not state

### PERFORMANCE & RESOURCES

EFFECTS: **zero.** No React in this diff — no `useEffect`, no listener, no observer, no render cost,
nothing entering a shipped bundle. R18's mandatory Effect gate does not fire.

RENDER: no reachable change.
LISTENERS/OBSERVERS: none added by this revision.
LAYOUT: none.
BUNDLE: none — nothing under `.github/` ships.

Cost added by **this revision**: 16 runtime lines of pure branching inside a job that already runs.
Nothing new is cloned, polled or awaited. The costs priced in round 4 are unchanged and unrepeated
here: the measured 31s serialized publish window (run `33054515447`), and the arithmetic ~150-clone
ceiling for a 75-minute contended wait. Both accepted then; the library pays, in runner minutes, only
under real contention — and that acceptance is hers, not mine, which is why it is recorded rather than
waved through.

**Not measured, said rather than implied:** the `project-status` job's own wall time, and whether an
aged merge's lockfile still resolves under today's pnpm.

VERDICT: note — this revision adds no measurable cost; two costs from earlier revisions remain recorded and unmeasured

### VISUAL EVIDENCE

```text
VISUAL CHECK: not applicable
WHY: no rendering path changed. The four files changed since the last reviewed head are one
     module, two test files and two lines of workflow YAML — all under .github/. No package
     source, no CSS, no story, no .doc.mjs, no DOM. The colour grep over all ten changed
     files returns one hit and it is a PR number in prose; the aria/role/string grep returns
     0. The decision comes from the changed paths, not from the `ci:` label.
```

No frames, and the reason is the first acceptable one: nothing rendered changes.

VERDICT: clear

### REMEDY SEARCH

```text
REMEDY SEARCH: not triggered — no proven visual defect
```

### A11Y & I18N

n/a — `grep -nE "aria-|role=|useTranslator|t\('@astryx"` over all ten changed files returns **0**. The
strings this diff adds are commit-status descriptions and workflow log lines read by a maintainer, not
catalog surface. The wording finding lives in exactly those strings and is filed in IMPACT and BREAKING
rather than here, because its audience is a maintainer reading a status.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | note — decision 9 has no stated problem |
| ARCHITECTURE | clear |
| IMPACT | note — deferral still terminal; body narrower than code |
| API | clear |
| THEMING | clear |
| BREAKING | note — one intended behaviour change the body does not state |
| PERFORMANCE | note — nothing new; two earlier costs recorded, unmeasured |
| VISUAL | clear |
| A11Y & I18N | clear |

**Read against the bodies, not the labels (R34d).** Three things only this level sees. First,
ARCHITECTURE's `clear` is load-bearing, not empty: it is where the revision's real merit sits — the
precedence moved out of YAML into one testable composition site, which is why the 7d hypothesis was
refuted. Second, SOLUTION's note and BREAKING's note are **the same finding** seen from two sides
(a decision with no stated problem = a behaviour change the body does not state), so they are one
entry below, not two — counting them twice would inflate the review. Third, the notes do not compound:
one reaches a governance reviewer reading the body, one reaches a maintainer reading a status, one
reaches the runner budget.

Applied to every `clear` and `note`: is there a sentence in a body a user would call a bug? The
strongest is IMPACT's *"the yellow dot is terminal until a person notices it"*. It ends with a person
who has a working, documented one-input remedy, a linked run, and a baseline outcome identical to
main's for that case. Nobody is stuck and nothing is silent. That is a note, and it is the highest
thing in the review.

**How the one substantive claim was confirmed a second, independent way (R16g).** The claim is that
this revision fixes a real hole rather than restating one. Method 1 was reading `:104-113` and
composing the 17 reachable env tuples through the production call. Method 2 was revert-and-remeasure:
`f0fc64a`'s module, same driver, same 17 tuples — 15 identical, and exactly `DEFER + lock-release
failure` and `DEFER + cancellation` move from `failure` back to `pending`. The number moved, in the
predicted place, and nowhere else.

Repro: `node /tmp/probe5600b/compose-matrix.mjs` · `node /tmp/probe5600b/compose-matrix-OLD.mjs`
(the second reads `f0fc64a`'s module from `/tmp/probe5600b/old/`).
Suite: `npx pnpm@11.10.0 vitest run .github/scripts/visual-gate` → 230 passed, 18 files.

**GOAL:** `met`. The stated goal of this revision is that a late retry must never turn a failed or
cancelled publisher into a pending status. Driven: every tuple where the job fails or is cancelled now
projects `failure` with the specific description the failing step wrote, and `pending` is reachable
only when `mutationDeferred` is true, the job is `success` or `skipped`, and no failure description
exists. The motivating older goals also still hold at these bytes — `concurrency` is gone from both
publishers, and #5162's stranded acceptance is still live and still reachable by the dispatch.

**DISPOSITION:**

- **decision 9 has no stated problem, and the body's projection sentence is now narrower than the
  code** → *blocks now: no.* **Nit in the approving comment.** Remedy is the cheap one R29 names:
  write the problem down, one clause in the Why, not a split. Confirmed two ways: grepped the current
  body for `pending|defer|outrank|preced|terminal` — line 15 says only *"an active retry projects
  pending"* — and read the diff's own comment at `:104-105`, which states the rule the body does not.
- **the failure and deferral descriptions are written in the recovery lane's vocabulary** → *blocks
  now: no.* **Nit, third round.** 14 `Recovery refused:` strings reach the automatic closed-PR lane;
  `pending — deferred` promises a later attempt nothing schedules. Checked whether this revision moved
  toward lane-neutral wording: it did not — `'Visual promotion failed; inspect the linked workflow
  run.'` already existed at `f0fc64a` and the new branch reuses it.
- **a deferred promotion is terminal until a human dispatches** → *accepted*, unchanged. Main leaves
  the identical case unpublished and unmarked, so this is an improvement, not a regression; the
  expensive fix is a resume trigger and that is a separate decision.
- **`promotionStatusProjection`'s `'cancelled'` branch is unreachable through the production
  composition** → *accepted, not raised.* Proven by exhaustive enumeration. Defensive, harmless.
- **`recoveryComplete()` exported, tested, never called** → *accepted*, unchanged; the YAML clauses
  are string-pinned.
- **the ~150-clone polling ceiling under contention** → *accepted, and I say who pays*: the library,
  in runner minutes, only under real contention. Not a user cost. Recorded so the next person meets a
  choice rather than a surprise; the accept is hers.
- **a transient `gh-pages` clone failure in `resolve` writes red on a merged head** → *accepted.*
  Fail-closed is the right direction for a gate. Driven this round: it projects
  `failure :: Visual promotion failed; inspect the linked workflow run.`
- **`const REPO = 'facebook/astryx'`** · **corrupt `holder.json` has no self-heal** → *accepted*,
  unchanged from earlier rounds.
- **aged-merge `--frozen-lockfile` unmeasured** → *follow-up in the PR body*: one clause naming the
  risk, or the first real aged recovery finds it.
- **#5520 also edits `visual-baseline.yml`** → one sentence, not a finding: whichever lands second
  needs a merge.
- **both prior posts carry a `Full record:` wiki link the brief reserves for teammate reviews** →
  *not raised on the PR* — it is our delivery drift, not hers. Omitted from this round's REVIEW.

**ADVICE:** bounded outcome criteria, no implementation prescribed. For the body: the Why should say
what the projection does when a run both defers and fails, because that is now a rule and not an
exception. For the wording: a status written on a plain merge should not describe a recovery, and a
status that says "deferred" should say what ends the deferral. The lane is already resolved and
already in the failing step's environment as `RECOVERY` (`:135`); the descriptions at
`promotion-identity.mjs:11-37` are the only thing hardcoding "Recovery". I did not build either change
and am not prescribing a shape.

**AUTHOR CAN PROCEED:** `yes`. Both findings are optional and each has a one-line acceptance
criterion. Nothing is withheld — no new owner, no public concept, no system boundary, no uncovered
design, and no measured cost that is mine to accept.

**WORST OUTCOME:** *"their merged head goes `pending — Visual promotion deferred: a newer CI retry is
still active` and stays there"* (IMPACT) → **approve with nits.** The person is not stuck: the status
is linked to the run, true when written, identical in outcome to main, and the one-input recovery this
PR ships is the working remedy. What is wrong is that the word promises a process nobody scheduled.
Compatible with approve.

**JUDGEMENT NEEDED:** none — no new public concept, no design choice. The one decision this revision
makes (terminal outcomes outrank deferral) is a correctness call against the existing contract, and
driving it both ways settles it; it does not need taste.

**MERGE: hold.** R26 — a new cross-workflow lock on the release path is never merged unattended, one
CI job is still in progress on this head (no failures so far), and the author has explicitly asked
visual-governance ownership to merge it after independent review. **I would take it as it stands.**

```
approve

1. [not blocking] the projection now gives a terminal failure precedence over a deferral, and
   the Why still says only "an active retry projects pending"
   → the person doing the independent visual-governance review this PR asks for signs off on a
     projection rule one clause narrower than the code they are approving
                        · PR body, "What", bullet 6 · .github/scripts/visual-gate/lib/promotion-identity.mjs:104

2. [not blocking] the failure and deferral descriptions are written for someone who dispatched a
   recovery, and the automatic closed-PR lane reaches both — unchanged for a third round
   → a maintainer whose merged PR had a stale acceptance reads "Recovery refused" on a run nobody
     dispatched; one whose CI was re-run reads "deferred", which promises a later attempt that
     nothing schedules
                        · .github/scripts/visual-gate/lib/promotion-identity.mjs:18, :20
```

### REVIEW

> Thanks, this holds — a defer can't hide a failed publisher now. The Why still says an active retry projects pending, which is only the clean case. Wording nit unchanged.

(29 words, counted. No Discord clause and no `Full review` link — her own PR. No code block and no
closing question: those are request-changes devices and this is an approve. `[Reviewed by Robohands]`
is appended at post time and is deliberately absent above. **Nothing was posted; this run is
read-only.**)

### INLINE
- `.github/scripts/visual-gate/lib/promotion-identity.mjs:20` — Deferred until when? Still nothing re-runs promotion after that retry finishes.
  - anchored line, opened and pasted: `    'Visual promotion deferred: a newer CI retry is still active.',`
- `.github/scripts/visual-gate/lib/promotion-identity.mjs:18` — Hmm, still "Recovery refused" — the plain closed-PR merge reads this one too.
  - anchored line, opened and pasted: `    'Recovery refused: acceptance is not from the latest completed CI attempt.',`

### EVIDENCE I DID NOT SPEND
- `recoveryOperationResult` can no longer return `'cancelled'`, so the projection's `'cancelled'`
  clause is unreachable in production and the repo's `'deferred plus cancelled job'` case pins a value
  the composition cannot emit. Harmless; it would keep passing if the composition drifted.
- The brief's premise that "tests compose exactly as project-status does" is true of one test
  (`composes a clean skipped job and defer into pending`). The failure-precedence `it.each` hands
  `promotionResult` in directly, and the truth-table test stops at `recoveryOperationResult` without
  feeding the projection. Between the two the seam is covered and my own driver walks it end to end —
  but no single repo test does.
- The `enqueue` step (`:219`) has no `if:`, so a promote-stage deferral is discovered while the queue
  ticket is already held; the `always()` release step (`:406-418`) is what frees it, and its failure
  is exactly the tuple this revision stops from reading `pending`.

### TIME
```
TIME  total 24m
  setup       0m   worktree already at the exact head, clean, node_modules present
                   (warm main reused: n/a — no build or Storybook needed)
  reading    11m   loop version, brief and critic in full (nine chunked reads), PR body,
                   both prior posted reviews, the wiki record of round 4, f0fc64a→head and
                   main→head diffs, the whole promotion workflow, the module
  measuring   8m   230-test suite · my own 17-tuple production-composition driver · the same
                   driver against f0fc64a's module (revert-and-remeasure) · exhaustive
                   enumeration of recoveryOperationResult's range · live #5162 status ·
                   CI/check-runs at the exact head · body grep · resume-trigger grep ·
                   theming/a11y greps · reconciliation greps for every round-4 "fixed"
  writing     5m   draft, critic pass 1, rewrite, critic pass 2
  waste       0m   nothing I would not do again — except that chunking the two kit files
                   into nine reads (the read tool caps at 2000 lines and elides the middle)
                   cost ~3m of the reading line. Rounds 2, 3 and 4 each recorded this same
                   waste; the fix is still not in the kit, so it is no longer this run's
                   waste to claim — it is a standing kit defect.
```

### WHAT I COULD NOT VERIFY
- The queue inside real GitHub Actions. Unchanged bytes since round 4, which drove it against real git
  with real pushes — but not against two concurrent Actions runs.
- A real end-to-end deferral, and a fork PR's merged checkout. Every branch was driven in isolation
  through the production composition; no live merged head with an in-flight retry existed to dispatch
  against, and I did not run a fork promotion.
- CI at this head is not finished — one job still in progress, none failed. The merge hold stands
  independently of it.

---

## Critic passes (this session; reviewer, critic and evidence all performed here, nothing delegated)

### PASS 1 — on the first draft
```
## #5600
VERDICT CHECK: correct — the maintainer herself, high risk, nothing blocks → approve-with-nits
LENGTH: 43 words → FAIL (cap 30). Inlines 10 and 12 → ok.
VIOLATIONS:
  R2  — 43-word summary. The offending clause is the evidence chain: "I reverted the
        failure-first ordering to check it, and the old one really did project pending over a
        failed lock release." That is JUDGEMENT's confirmation copied into the comment. R2:
        "evidence chains for a finding already accepted" is a cut-every-time item, and the
        rewrite deletes rather than compresses.
  R2j — "I reverted the failure-first ordering" restates her own change back to her before
        saying anything new. She knows what she built.
  R12d— "the ordering" is a definite-article noun phrase naming nothing to anyone who has not
        just read the diff.
  R16e— two findings listed, neither marked, and the summary led with the older one — so the
        author cannot tell which finding this round is actually about.
WOULD SHE HAVE POSTED IT: no — over the cap, and it opens with her own diff read back to her.
REWRITE: applied — deleted the revert narration (it belongs in JUDGEMENT, where it now is),
         led on the new finding, demoted the third-round nit to three words plus its inlines,
         and marked both findings [not blocking] in JUDGEMENT.
```

### PASS 2 — on the rewrite
```
## #5600
VERDICT CHECK: correct — approve. No slot says BLOCKS; no slot says [Needs human judgement];
               no touched slot says "not looked at"; WORST OUTCOME is compatible with approve.
LENGTH: 29 words → ok (cap 30). Inlines 10 and 12 words → ok (cap 15).
VIOLATIONS: none found.
  R0  head repo owner is facebook; nothing untrusted was run · R1 frame set before code, bucket
  and risk stated · R1b order of consequence held — the level-2 question (is precedence the
  right place for this rule) was asked and answered before any level-4 note · R1e/R31b both
  prior reviews found, quoted verbatim, and explicitly extended; every earlier finding
  reconciled at THESE bytes, not carried · R1f commit type checked against the diff and called
  honest · R1g-surface no shipped surface; both new params optional and defaulted; the one
  internal duplicate encoding is named and shown test-pinned · R1h/R1i no visible or builder
  regression — the only status movement is pending→failure, which is toward the truth ·
  R1j the unargued decision is stated as a question about the body, and the rationale for it is
  NOT constructed on the author's behalf · R2 both caps met, and the cut deleted rather than
  compressed · R2b plain register, no hedge-only clauses · R2h inlines carry problem plus
  location, hedged, with no consequence chain repeated at the line · R2j nothing of her solution
  restated back to her · R2k the comment gives no advice, which is the approve rule · R2m the
  comment reports nits and does not say "nothing needed" · R3g both findings tested against
  "does this mean the change does not do what its title claims" — neither does · R3i checked
  whether main already does it before calling anything wrong · R3k/STEP 5b no placement or
  naming finding was derived; the one placement question was answered by the diff itself ·
  R4 problem before ask · R5 stated at the class (what the statuses and the body claim), cited
  by instances · R7b the drift risk (two encodings of the completion rule) named and shown
  pinned · R11 the #5520 conflict is one sentence · R12/R12b thanks first, every finding names
  who hits it and in what state · R12c no rubric ids, no aphorism, no scorecard language ·
  R12d every noun identifiable: "the Why" is the body's own heading, "defer"/"publisher" are the
  PR's own words · R13 the pre-existing shellcheck warning is not charged to this diff ·
  R14/R14e both anchors opened at this head and their text pasted · R14d head re-fetched at
  write time and unmoved · R14f the bound was driven from BOTH sides by reverting the module ·
  R14g "breaking" is scoped to real consumers (authors merging, the release gate — not npm) ·
  R14h nothing asserted that was not run: #5162's status, CI state, the resume-trigger absence
  and the body text were each fetched this run · R15/R15e/R38/R39 the visual obligation decision
  is made from changed paths with the greps shown; no visual claim to frame · R16 every slot
  present with a verdict line · R16b API enumerated with exact signatures, including the changed
  return union · R16d BREAKING's non-"no" answer reaches JUDGEMENT as finding 1 · R16e both
  findings marked [not blocking] and the verdict is approve, consistent with no BLOCKS ·
  R16f-repro every number carries its reproduction, including both driver paths · R16g the one
  substantive claim confirmed by a second, different method (revert-and-remeasure), and the
  clause saying how is in JUDGEMENT · R18/R18g zero Effects in one line; this revision's cost
  stated as nothing new; the earlier accepted costs recorded with who pays, and the acceptance
  left with her · R19 the risk class stated, not implied · R20 time recorded with waste named
  honestly · R26 merge held with a real recommendation rather than a shrug · R29/7d the two
  findings do NOT share a parent (one is the body, one is the strings), so no reframing is owed;
  7d's early hypothesis was recorded and its refutation reported as the run's best result ·
  R31/R2d the public REVIEW block carries no internal reference, path, or control state ·
  R32 the class was enumerated (every reachable env tuple × both module versions), not the case ·
  R34a filed against the lines that cause the reading, not the ones that describe it ·
  R34b severity judged by the worst outcome each enables — a stale mental model and a misleading
  word, neither of which strands anyone · R34c nothing marked driven that rests on a source read ·
  R36 versions recorded at gate 1 and unchanged through both passes · R40 LANE full with four
  named disqualifiers · R41 three whys, each moving closer to the person · R42 severity and
  burden matched · R43 remedy search not triggered.
  One thing deliberately NOT raised, checked against "inventing a finding to look rigorous":
  the unreachable 'cancelled' branch. It has no reachable consequence, so its → line cannot be
  written, so it is not a finding — it is in EVIDENCE I DID NOT SPEND, which is where it belongs.
WOULD SHE HAVE POSTED IT: yes.
REWRITE: not needed.
```

## PATTERN
Across this PR's rounds the recurring failure is the same one, and it recurred here: **the first
draft's summary carries JUDGEMENT's evidence chain into the comment**, which is what blows R2 every
time — rounds 2, 3 and 4 each failed length on their first pass for the same reason. The second is
narrower and newer: a revision whose entire content is a *correction* invites the review to describe
the correction back to the author (R2j), because there is nothing else new to say. The single change
to the reviewer brief that would prevent the most of both: **write the REVIEW block last and from the
DISPOSITION list only — never from the JUDGEMENT prose** — since the confirmation of a finding and the
statement of it have different jobs, and copying one into the other is what produces both violations
at once.
