# Aged PRs — the cleanup decision table

The queue is **146 non-draft open PRs**; 68 were opened two or more weeks ago and
44 more than a month ago. Many are no longer relevant, and of the ones that are,
some no longer work. This page is the decision table for clearing that backlog
**once**, and then holding the line nightly.

Cindy, 2026-08-23: *"I think many of them aren't relevant anymore and even if
they were they might not work."*

The governing rule is unchanged: **we are goaled on good reviews, not on
throughput.** Closing a PR is a real cost to a real person. Every close is warm,
names the reason, and leaves the door open.

## The counts this table was built against

| bucket | n |
|---|---|
| team (eng/design), no changes-requested, idle ≥7d | **1** |
| changes-requested, idle ≥7d, any author | **12** |
| external, no changes-requested, opened ≥14d ago | **56** |

**Five of the twelve have the AUTHOR as the last speaker**, and **none of the
twelve has ever been nudged.** Both facts change what is owed — see below.

## Track 1 — team PRs, mergeable, idle a week

Authors in `.github/ENGOWNERS` or `.github/DESIGNOWNERS`. They can merge
themselves, so an open PR of theirs a week idle is abandoned rather than blocked.

**Close it, warmly, with the reopen instruction.** Say: reopen any time, and
merge main first — a week-old branch usually needs it. If they wanted to keep
working, draft is what draft is for.

Do NOT close a team PR that is idle but has an unanswered question on it, or
whose CI is red for a reason we caused.

## Track 2 — sitting on changes-requested

**Relevance first, silence second.** Cindy, 2026-08-23: *"We first check for
relevance. If relevant then merge main and do review loop process. Record
request-changes in the ledger for the nightly to pick up and we can have these
back on our standard loop."*

The point: a PR on changes-requested is not a nudge problem, it is a **stalled
review**. The close ladder is the last resort, not the first move — and running
the ladder before checking relevance can nudge someone about a change that no
longer applies.

**In order:**

1. **Is it still relevant?** Track 3's triage, same seven tests. Already fixed on
   main, superseded, or the ground moved → **close, and be liberal about it**
   (Cindy: *"If not relevant or superseded then close. We can be liberal about
   this."*). The changes-requested state is irrelevant — do not nudge someone
   about a change that no longer applies, and do not spend a review pass
   confirming what a two-minute check already showed.

   **Liberal means the bar is "does this still apply", not "can I prove it is
   worthless".** A PR whose bug no longer reproduces, whose file moved, or whose
   idea shipped another way is closed on that fact alone. No review, no ruling,
   no waiting. This is the cheap half of the backlog and it should move fast.

   It does NOT mean liberal about the *message*: every close still names the
   concrete reason — the commit, the superseding PR, the removed API — and still
   thanks them by name. Liberal about the decision, never about the courtesy. And
   the one thing that still stops a close: if we cannot name why it is
   irrelevant, it is relevant.
2. **Still relevant → merge main into it ourselves**, in a worktree. Do not ask
   the author to rebase; a stale branch is our latency, not their debt. A
   mechanical conflict we fix; a conflict needing their judgement is the one case
   we hand back.
3. **Run the review loop at the new head** — a fresh pass that SEES the old
   review (R1e). Findings the author already fixed, or that main fixed under
   them, are **deleted, not restated**. This is the step that was missing: half
   of these are probably resolved and nobody looked.
4. **Post the outcome.** Approve and merge it, or a new request-changes that
   reflects the current head.
5. **Record it in the ledger** — a `Ledger` section on this page: PR, date
   reviewed, head SHA, what is outstanding, who owes the next move. **The nightly
   reads the ledger and these rejoin the standard loop**, with the normal nudge
   ladder running from *that* review's date, not the old one.

**Two things that override all of it:**

- **If the author spoke last, WE are the silent party.** Answer them first. Never
  nudge, never close. Five of the twelve are in this state.
- **The nudge ladder only applies after a current review exists.** Silence is
  measured from a review that reflects today's head — nudging someone about a
  three-week-old review of a branch that has since diverged is asking them to
  respond to something that no longer describes their PR.

**So this cleanup's Track 2 is: triage 12 → close the irrelevant → refresh and
re-review the rest → ledger them.** Zero closes for silence on the first pass;
none of the twelve has ever been nudged, and the ladder needs a current review to
count from.

## Track 3 — the aged pass, opened ≥14 days ago

56 PRs. This is the one that needs judgement, so it gets a cheap triage before
any review effort. **In this order — stop at the first that matches:**

| # | test | action |
|---|---|---|
| 1 | **The problem is already fixed on main** — someone else landed it, or the code it patches is gone | **close**: "this landed as `<sha>`", credit the finding |
| 2 | **Superseded by another PR** | **close** naming it. If the superseder is still open and unreviewed, R6d applies — review the winner first |
| 3 | **The file it touches no longer exists**, or the API it extends was removed | **close**: the ground moved, with the commit that moved it |

**Rows 1–3 are the liberal rows.** Close on the fact, no review pass, no waiting
for a reply. They are cheap to test and they are most of the backlog. The bar is
*does this still apply* — not *can I prove it is worthless*.
| 4 | **Conflicts with main and needs the author's judgement to resolve** | nudge once; close after a week of silence |
| 5 | **Conflicts mechanically only** (lockfile, both sides appended) | fix it ourselves, then review — never bounce this back |
| 6 | **Still applies, still wanted** | review it properly. Age is not a verdict |
| 7 | **Still applies, and we do not want it** | that is a taste call → **Rulings**, not a unilateral close |

**Row 7 is the one to be honest about.** "This is old" is not a reason to reject
a change we would accept if it arrived today. If the only argument for closing is
age, it is not an argument.

**Row 1 is the most common and the cheapest to test**, so it goes first: apply
the diff to main and see whether it is a no-op, or check whether the symptom
still reproduces. A PR fixing a bug that no longer exists closes in two minutes
with no review at all.

## What every close says

Four things, short, in this order:

1. **Thanks, by name, for the specific thing they found or built.**
2. **Why it is closing** — the concrete reason, not "stale". A commit, a
   superseding PR, a week of silence after a nudge.
3. **Reopening is welcome any time** — and merge main first, since the branch
   has aged.
4. **[Discord](https://discord.com/invite/XnsUcFykEP)**, for anything they would
   rather ask a person (R12e).

If the change is one we still want, say so, and say we may carry it ourselves
with credit — then file it so the intent is not lost (R2g: file it in the same
turn, or do not promise it).

## Rate limit

**No more than 10 closes in a day, and never a batch with one boilerplate body.**
A contributor watching several of their PRs close at once inside a minute learns
the project is automated and hostile, whatever the words say. AKnassa alone has
five in the changes-requested bucket.

Spread them, and write each one to its own PR.

## After the cleanup

This runs **once**. Then the nightly holds the line with the same tests, on a
much smaller flow — the ladder in Track 2 and the triage in Track 3 are already
part of the sweep's standing instructions.

## Ledger

Aged PRs brought back onto the standard loop. The nightly reads this before
picking work: an entry whose author has responded is a re-review; an entry past
the ladder's window is a nudge or a close.

| PR | re-reviewed | head | outstanding | who moves next |
|---|---|---|---|---|
| *(empty — the cleanup has not run yet)* | | | | |
