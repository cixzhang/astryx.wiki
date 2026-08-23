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

## Step 1 — close the one abandoned team PR

Authors in `.github/ENGOWNERS` or `.github/DESIGNOWNERS` can merge themselves, so
an open PR of theirs sitting idle a week is abandoned rather than blocked. There
is exactly **one**: [#4812](https://github.com/facebook/astryx/pull/4812)
(josephfarina, 15d old, 11d idle).

Close it warmly: reopen any time, merge main first. If they wanted to keep
working, draft is what draft is for.

Not a batch, not a policy sweep — one PR. The team keeps its own queue clean.

## Step 2 — the relevance sweep, over EVERY aged PR

**Relevance is the first question for all of them, whatever their review state.**
It does not matter whether a PR is sitting on changes-requested, was never
reviewed, or has an author waiting on us — if the change no longer applies, none
of that is worth spending a minute on.

Scope: every non-draft PR opened ≥14 days ago. **68 PRs.**

**Be liberal.** Cindy: *"If not relevant or superseded then close. We can be
liberal about this."* The bar is **does this still apply**, not *can I prove it
is worthless*. A PR whose bug no longer reproduces, whose file moved, or whose
idea shipped another way closes on that fact alone — no review, no ruling, no
waiting for a reply.

The one thing that stops a close: **if you cannot name why it is irrelevant, it
is relevant.**

Tests, cheapest first — stop at the first that matches:

| # | test | action |
|---|---|---|
| 1 | **Already fixed on main** — someone else landed it, or the code it patches is gone | **close**, and **link the PR that fixed it** |
| 2 | **Superseded by another PR** | **close**, linking it. If the superseder is open and unreviewed, R6d applies — review the winner first |
| 3 | **The file it touches no longer exists**, or the API it extends was removed | **close**, linking the PR that moved the ground |
| 4 | **Still applies** | → Step 3 |

**Always link the PR that made it irrelevant** — never "this has since been
fixed" on its own. The author gets to see the change that overtook theirs, check
it actually covers their case, and say so if it does not. A close without that
link is unfalsifiable and reads as a brush-off.

Find it, do not guess it: `git log --oneline -S'<a distinctive token from their
diff>' origin/main`, `git log --follow` on the file, or the issue's own timeline.
**If you cannot find the PR, you have not established row 1** — fall through to
Step 3 rather than closing on a hunch.

Cheapest test of all, and worth doing before any archaeology: apply their diff to
main and see whether it is a no-op, or check whether the symptom still
reproduces.

## Step 3 — what survives the sweep

Whatever is left still applies. **From here every surviving PR is treated the
same, whatever its review state** — the state changes what the review has to
account for, not what the process is.

**We refresh it, we do not ask them to.** Merge main into the branch in a
worktree ourselves — a stale branch is our latency, not their debt. A mechanical
conflict (lockfile, both sides appended) we fix; a conflict needing the author's
judgement is the one case that goes back to them.

**Then run the review loop at the new head, and post the outcome.** That is the
whole of it. Two things the pass has to carry:

- **If there is an earlier review, this one sees it** (R1e). Findings the author
  fixed, or that main fixed under them, are **deleted, not restated** — half of
  the changes-requested set is probably resolved and nobody looked.
- **If the author spoke last, answer them.** Their question is part of the
  review, not a separate errand. **5 of the 12 on changes-requested are here**,
  and until we reply the silence is ours — that PR cannot be nudged or closed on
  any timer.

Never reviewed, or reviewed three weeks ago — same pass, same standard. **Age is
not a verdict.**

The one branch: **still applies and we do not want it** is a taste call →
**[Rulings](Rulings)**, not a unilateral close. If the only argument for closing
is age, it is not an argument.

### Nothing aged merges unattended

**An approve on a two-week-old PR does not arm auto-merge.** R21 says arm it when
only CI is left; **this cleanup suspends that.** Cindy: *"Merging really old PRs
is risky so please track the decisions in a table for review."*

Why aged is different from the daily flow:

- The diff was written against a main that has moved, sometimes by hundreds of
  commits. Green CI proves it *builds* against today's main, not that its
  assumptions still hold.
- The merge we would land is not the diff anyone reviewed — we merged main into
  it ourselves in Step 3, so the resolved tree is new code that has never been
  read by its author.
- Volume. One bad merge in a normal night is visible; one inside a batch of
  fifteen is not.

So: **review it, post the verdict, record the row, and stop.** Cindy merges from
the table. An approve here means "I would merge this", not "merge it".

**Two exceptions, both narrow**: a docs-only diff with no code, and a PR whose
merged tree is byte-identical to a rebase (nothing to resolve). Say which applies
in the row, or it waits.

### The decision table

**Every aged PR gets a row, including the ones closed in Step 2** — a close is a
decision too, and the closes are the ones with no author left to catch a mistake.

| PR | author | age | decision | why, in one line | evidence | landed? |
|---|---|---|---|---|---|---|

- **decision** — `close: fixed` · `close: superseded` · `close: gone` ·
  `approve — awaiting merge` · `changes requested` · `ruling` · `answered author`
- **why** — one line, the same sentence posted on the PR. If the row and the
  comment disagree, one of them is wrong.
- **evidence** — the link that makes it checkable: the fixing PR, the superseding
  PR, the commit that removed the file, or the review.
- **landed?** — merge SHA once Cindy merges, so the table closes out.

Sort the table by decision, not by number: all the closes together, all the
awaiting-merge together. She is scanning for the ones to act on, not reading it
end to end.

**Then ledger it.** Every surviving PR also goes in the Ledger below: PR, date
re-reviewed, head SHA, what is outstanding, who owes the next move. **The nightly
reads the ledger and these rejoin the standard loop** — with the nudge ladder
running from *that* review's date, not the old one. The decision table is for
this cleanup and closes out; the Ledger is ongoing.

**Nothing closes for silence on this pass.** None of the twelve on
changes-requested has ever been nudged, and the ladder needs a current review to
count from. Nudging someone about a three-week-old review of a branch that has
since diverged is asking them to answer something that no longer describes their
PR.

The standing ladder, once a current review exists: under 2 days nothing · 2+ days
**one nudge, ever** · 7+ days after that nudge with no author activity, close.
Author activity means a commit, a comment or a review reply — CI runs, bot
comments and base-branch churn are not responses.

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

## Decisions

One row per aged PR, closes included. Sorted by decision. Cindy merges the
`approve — awaiting merge` rows; nothing aged merges unattended.

| PR | author | age | decision | why | evidence | landed? |
|---|---|---|---|---|---|---|
| *(empty — the cleanup has not run yet)* | | | | | | |

## Ledger

Aged PRs brought back onto the standard loop. The nightly reads this before
picking work: an entry whose author has responded is a re-review; an entry past
the ladder's window is a nudge or a close.

| PR | re-reviewed | head | outstanding | who moves next |
|---|---|---|---|---|
| *(empty — the cleanup has not run yet)* | | | | |
