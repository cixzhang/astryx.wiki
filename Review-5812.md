# Review 5812

## PR

[#5812 — fix(ci): prevent no-op review signal cancellations](https://github.com/facebook/astryx/pull/5812) by `cixzhang`

## Head reviewed

`ecebd2d23e1c55873a45cab68f3ffdc7501e263a`

- Review Loop: **3.3.0**
- Component Audit Rubric: **1.15**
- PR state at final verification: draft, cleanly mergeable, exact head unchanged

## Problem

A commit update followed by a draft/ready lifecycle transition can enqueue two Review signal runs for the same commit. Workflow-level cancellation can mark the substantive run cancelled even when the lifecycle-only duplicate succeeds, making the review gate hard to trust.

## Solution reviewed

The change:

1. stops subscribing Review signal to `ready_for_review` and `converted_to_draft`;
2. serializes only the effect-bearing flag job with `cancel-in-progress: false`;
3. loads a dependency-free policy from the trusted base branch; and
4. compares the event head with the live PR head before planning, then rechecks the head before each mutation.

This fixes the reported lifecycle-only cancellation, but leaves two independent writers for the same required status without same-head ordering.

## Blocking finding

**Flagging and approval clearing can finish in the wrong order on the same head.**

The flag job alone owns the new concurrency group ([`review-signal.yml` lines 96–105](https://github.com/facebook/astryx/blob/ecebd2d23e1c55873a45cab68f3ffdc7501e263a/.github/workflows/review-signal.yml#L96-L105)). It snapshots review state and derives `codeGated` ([lines 445–487](https://github.com/facebook/astryx/blob/ecebd2d23e1c55873a45cab68f3ffdc7501e263a/.github/workflows/review-signal.yml#L445-L487)), then may publish `review-required: pending` later ([lines 582–613](https://github.com/facebook/astryx/blob/ecebd2d23e1c55873a45cab68f3ffdc7501e263a/.github/workflows/review-signal.yml#L582-L613)). Review clear runs outside that lock and independently publishes success after an entitled approval ([`review-clear.yml` lines 113–150](https://github.com/facebook/astryx/blob/ecebd2d23e1c55873a45cab68f3ffdc7501e263a/.github/workflows/review-clear.yml#L113-L150)).

A valid interleaving is therefore:

1. flagging reads the current head and snapshots no approval;
2. an entitled approval arrives;
3. Review clear writes `review-required: success` for that same head;
4. the older flag run passes its head-only guard and writes `pending` last.

`review-required` is a required branch-protection status ([Review gate lines 122–143](https://github.com/facebook/astryx/blob/ecebd2d23e1c55873a45cab68f3ffdc7501e263a/.github/REVIEW_GATE.md#L122-L143)). The final state can therefore be an approved but unmergeable PR, with no later event guaranteed to reconcile it.

### Deterministic probe

A barrier-controlled probe exercised the exact ordering without mutating GitHub:

1. start `mutateIfCurrentHead` for head **H**;
2. return **H** from its live-head read, then pause inside the mutation;
3. simulate Review clear writing `success` for **H**;
4. release the older flag mutation to write `pending`;
5. observe `applied: true` and final status `pending`.

The same probe suite also verified:

- `opened`, `synchronize`, and `reopened` remain effect-bearing;
- draft/ready and other lifecycle-only actions remain no-ops;
- an event head already superseded before planning is rejected;
- three repeated same-head attempts may all write, so correctness depends on idempotency and writer ordering; and
- mutants that re-enabled no-op actions, removed `synchronize`, removed the superseded-head guard, made flagging cancellable, or restored `ready_for_review` were all killed.

A second barrier placed after the live-head read showed the guard is a precheck rather than an atomic boundary: the head can move while a PR-level mutation is in flight. That is supporting evidence for requiring a final reconciliation/winner rule, not a separate review finding.

## Acceptance outcome

An entitled approval arriving while flagging is in flight must remain the final projected review state for that head. Add a focused test that pauses flagging after its review snapshot, lets Review clear publish success, resumes flagging, and proves the final `review-required` status remains success. Current-head changes must likewise not leave stale PR-level routing mutations behind.

## Other review dimensions

- **API:** no public package or component API change.
- **Theming/visual/a11y/i18n:** not applicable; only workflow policy and tests changed.
- **Trust:** preserved. The workflow still does not check out PR code; policy is loaded from the trusted base/default branch; scoped permissions are unchanged.
- **Resources:** superseded flag jobs are serialized rather than cancelled. The latency/resource cost was not measured and is not the blocking finding.

## Verification

Local focused verification at the exact head:

- **79 focused Vitest tests passed** across review-signal policy, spec-owner decision/reconciliation/workflow, and adjacent workflow concurrency coverage;
- `actionlint` passed for Review signal and Review clear;
- Node syntax checks passed;
- Prettier passed;
- `pnpm check:repo` passed;
- deterministic event matrix, repeated-attempt checks, negative controls, mutants, and both barrier interleavings ran as described above.

Exact-head CI was fully green at final verification: CI (`test`, `build`, `docsite-test`, `build-storybook`, `build-sandbox`, `theme-layers`, `fixture-contrast`), Lint, CLI Smoke Test, Internal Registry, Review signal, Spec owner gate, Meta CLA, Vercel, `review-required`, `spec-owner-approval`, and `visual-acceptance` passed. `pr-a11y`, `pr-rtl`, and Stable visual regression were correctly skipped for this non-rendering change.

## Judgement

**Semantic verdict: request changes.** The stated no-op cancellation is fixed, but the required status can still regress from success to pending after approval. The author can proceed from the objective acceptance outcome above; no design or API decision is needed.

## Review

Semantic verdict: request changes

An approved PR can still end with `review-required: pending`: flagging may snapshot reviews before an approval, Review clear then writes success, and the older flag run can overwrite it with pending on the same head. Because this status is required, maintainers are left with an approved but unmergeable PR and no later event guaranteed to repair it.

Please make approval the final projected state for this same-head interleaving, and add a focused test that pauses flagging after its review snapshot, lets Review clear succeed, then proves the final status remains success.

[Reviewed by Robohands]
