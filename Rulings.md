# Rulings

Taste questions the loop cannot settle, and what was decided.

A **ruling** is a question only Cindy can answer — tier (prop vs hook vs provider
vs primitive), naming, whether surface earns its permanence, whether we want a
capability at all. Everything verifiable is the loop's own job (**R22**); a
question that reaches this page must already have the browser work done.

## How it runs

1. The nightly puts open rulings in the **last block of its report** — chat
   scrolls up, so the final block is the one that gets read.
2. Cindy replies in that thread: `1c 2a`, partial fine, any order.
3. **The next run's first job**: read this page, match the replies, **apply and
   ratify** — the answer becomes a rule in
   [Critic Rules](Critic-Rules) or a line on the relevant page, so the question
   is asked once, ever. Then unblock what was waiting and say so.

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

| # | question | ruling | ratified into |
|---|---|---|---|
| — | *(none yet — this page starts 2026-08-23)* | | |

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
