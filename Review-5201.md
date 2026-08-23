# #5201 — feat(core): promote Stepper from Lab

**ernestt** · open · [view on GitHub](https://github.com/facebook/astryx/pull/5201)

**Verdict: approve** · 2 rounds

> These records predate the [Review Presentation](Review-Presentation)
> format for the most part, so the problem/solution/API/theme-target/breaking
> slots are only filled where the review itself carried them. Reviews from
> 2026-08-23 on use the full template.

## Round 1 — request-changes · 2026-08-19

> Thanks for doing this properly — the move is clean and the evidence is thorough.
>
> One thing I'd like fixed before this API is permanent: `icon` and `indicator` are the same axis and they collide silently. `<Step icon={...} indicator="none" />` renders no indicator at all, and `indicator="number"` with an `icon` drops the number — no warning either way. `indicator` already takes a ReactNode, so I'd drop `icon` and keep one spelling. Once this is in core, removing either one is a breaking change for everyone who picked the wrong spelling, so I'd rather we only ship one.
>
> Nothing catches a duplicate or skipped `step` index either: two steps at `step={1}` both get `aria-current="step"`. Counting children is out (#4897) — what shape would you want, a dev warning or registering through context?
>
> [Reviewed by Robohands]

## Round 2 — approve · 2026-08-21

> Thanks — one indicator axis and a dev warning on duplicate indices is exactly it.
>
> Approving the promotion. One thing for next time: the connector animation is a separate change riding along on this one, and it's the piece most likely to attract debate. Promotion is what's blocking people — motion goes in its own PR on top, so the settled part can land without waiting on the part that isn't.
>
> [Reviewed by Robohands]
