# Rulings

Taste questions the loop cannot settle, and what was decided.

A **ruling** is a question only Cindy can answer — tier (prop vs hook vs provider
vs primitive), naming, whether surface earns its permanence, whether we want a
capability at all. Everything verifiable is the loop's own job (**R22**); a
question that reaches this page must already have the browser work done.

## How it runs

**Both runs ask, both runs apply.** Cindy, 2026-08-23: *"You can ask me twice a
day but keep rulings running in case I can't get to them."*

1. Every run puts open rulings in the **last block of its report** — chat scrolls
   up, so the final block is the one that gets read.
2. Cindy replies in that thread: `1c 2a`, partial fine, any order. **Replying is
   never expected.** A run that asks and gets no answer is normal, not a stall.
3. **Every run's first job**: read this page, match any replies since the last
   run, **apply and ratify** — the answer becomes a rule in
   [Critic Rules](Critic-Rules) or a line on the relevant page, so the question is
   asked once, ever. Then unblock what was waiting and say so.

**The queue never blocks the work.** An unanswered ruling holds *that* PR, not
the run — everything else proceeds. Twelve unanswered questions means twelve
parked PRs and a normal night otherwise.

**Ask at most 3 new per run and carry the rest.** Two runs a day is two chances
to be seen, not double the questions. The cap is per run because it is a limit on
what a person can absorb in one sitting, and the escalation clock below is in
*days*, not runs, for the same reason.

**Escalation is by age in DAYS, not by how many times it was shown.** 2 days →
mark stale · **3 days → the loop takes its own recommendation, applies it, and
records that it did.** Being shown six times in three days is not six chances
ignored; it is one question that aged out, and the loop resolves it rather than
asking a seventh time.

**One entry per QUESTION, not per PR.** "Which tier does this belong in" arriving
from a review, the gap loop and the nightly audit is one entry with three blocked
things — that is what earns it her attention.

**Escalation is by age, not repetition.** 2 nights → stale · **3 nights → the
loop takes its own recommendation, applies it, and records that it did.** The
same question is never asked a fourth time.

Every entry names a recommendation. An entry without one is not ready to ask.

## Open

*None.*

## Decided

| # | question | ruling | the general rule behind it | now decided without asking | still needs asking |
|---|---|---|---|---|---|
| — | *(none yet — this page starts 2026-08-23)* | | | | |

## What each ruling bought

**A ruling that only settles one PR was half wasted.** Cindy: *"We should strive
to keep a ledger of those decisions to inform and harden rules so the loop can
handle more automatically over time."*

So every ratified ruling records **what it now lets the loop decide alone**. That
is the number that matters: not how many questions were answered, but how many
future questions stopped existing.

When ratifying, ask three things and write the answers into the row:

1. **What is the general rule behind this answer?** Not "5290 uses offsets" but
   "one concept gets one spelling; a second spelling needs the first to have
   landed." A ruling phrased about a PR teaches nothing.
2. **What class of question does it now close?** Name it, so the next run can
   match against it instead of asking. This is the hardening.
3. **What would still need asking?** The edge the rule does not reach — so the
   loop knows the boundary and does not over-apply a ruling into ground it never
   covered. **Over-application is the failure mode here**: a rule stretched past
   its evidence is worse than the question it replaced.

**The health metric: rulings asked per 10 PRs should fall over time.** It was
measured at **~1.9 per 10** on 2026-08-23 (feat 62%, fix 0%) with 4 distinct
questions behind 5 instances. If that number is flat after a month of rulings,
the answers are being recorded but not generalised — the ledger has rows and the
critic has no new rules.

## Rulings already made in-session

These predate the page and are recorded so they are not re-litigated. All are in
[Critic Rules](Critic-Rules).

| question | ruling | rule |
|---|---|---|
| Is a direct `el.style` ref write a defect to be replaced with StyleX? | No — it may be deliberate for render count. Ask why before proposing the layer. | R7c |
| May styling key off an ARIA attribute? | **Never.** ARIA is an accessibility contract. Key off theme-exposed state; if it is not exposed, expose it. | R7c |
| Does a new prop always lose to a mechanism change? | No — R1g-surface is a high bar, not a ban. `hasRowHighlight` was fine. | R7c |
| Where do competing PRs get resolved? | One review for the set; hold all judgements until the last is reviewed, then post together, winner first. | R6d |
| What does the loop owe a feature PR? | Settle everything verifiable, hand over the shapes and one question. | R22 |
