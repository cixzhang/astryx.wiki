# Review #5507 — Layer body type and xstyle tests

**Versions:** Review Loop 1.4.0 · Component Audit Rubric 1.11.1  
**Lane:** fast · **Time:** 7 minutes · **Verdict:** approve

## Goal and evidence

The test restores coverage for Layer's body typography baseline and consumer `xstyle` precedence. Three focused cases pass. Removing the baseline fails both ambient-body cases; reversing merge precedence fails the override case. Production code is unchanged, so the visual check is not applicable.

## Review as posted

> Thanks, this is good. Mutating either the body baseline or consumer `xstyle` precedence fails the matching test, so the coverage is real.
>
> [Reviewed by Robohands]

## Lane calibration

Fast was correct: one decision, zero runtime lines, no public/visual/architecture change, and one mutation matrix settled the goal.
