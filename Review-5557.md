# Review #5557 — Replace em dashes and a curly apostrophe in doc prose

**josephfarina** · OPEN · [view on GitHub](https://github.com/facebook/astryx/pull/5557)

**Head reviewed:** `77c969ce1d953ebeecfc84cbe7d0464a47ceddd7`  
**Versions:** Review Loop 1.4.0 · Component Audit Rubric 1.12  
**Lane:** fast · **Time:** 12 minutes · **Verdict:** approve with a non-blocking body nit

## Fast-lane evidence

- **One decision / 0 runtime lines:** apply the documented AI-slop typography rule to eight prose strings; exact inventory is seven `.doc.mjs` files and +8/-8.
- **No surface or mechanism change:** no public API, theme target/variable/token, behavior default/state, Effect/listener/observer, dependency, or architecture owner changed; the complete diff edits string literals only.
- **No intended visual component change:** all edits are natural-language `description` or `bestPractices` strings; no `.tsx`, CSS/StyleX, DOM, layout, paint, or rendering logic changed.
- **No review, conflict, subsystem, trust, or migration trigger:** there are no prior human reviews or inline comments; GitHub reports the PR mergeable; the head belongs to `facebook/astryx`; Step 0 found only the seven documentation paths.
- **One decisive check:** a generated comparison found no removed/replaced word and exactly one grammatical article (`the`) added; all other changes are punctuation/apostrophe or sentence-start capitalization. All seven modules dynamically import, and `git diff --check` passes.

No promotion trigger was found. The one critic pass found two presentation-only format errors; both were corrected without changing the evidence, lane, or verdict.

## Problem

Docsite, CLI, and template readers see eight prose strings containing typography the current Night Watch Doc Reviewer rubric identifies as AI-slop. The prose is otherwise technically accurate.

## Solution

**One documentation decision · 0 runtime lines of 16 changed lines.** Replace each em dash with the context-appropriate comma, period, colon, or semicolon and straighten one escaped curly apostrophe. Every technical claim, documentation key, identifier, and convention label remains unchanged.

The PR body records every location, but its opening says seven prose strings while its bullets and the exact diff contain eight.

## Architecture

The existing colocated `.doc.mjs` documentation objects remain the owner. Docsite, CLI help/docs, and template descriptions consume the strings; no behavior unit, tier, architecture owner, or composition seam changes.

## Impact

Docsite, CLI, and template readers get plain punctuation with the same technical guidance. Component users, theme authors, and application runtime behavior are unchanged.

## API

No API change and nothing new ossifies: no prop, export, accepted value, default, command argument, or return shape changed.

## Theme targets

No theme targets, variables, tokens, selectors, or style-driving values changed.

## Breaking

- **Behavior** — no; no condition, state, default, callback, or rendered component path changed.
- **API** — no; every object key, identifier, type, and convention label is unchanged.
- **Visual** — no component visual change; only prose punctuation changes in `.doc.mjs` strings.
- **Theme** — no; no target, token, variable, or override changed.

## Performance & resources

No effects, subscriptions, listeners, observers, layout reads, dependencies, or runtime lines. Bundle and runtime work are unchanged.

## Visual evidence

**Visual check: not applicable.** The complete seven-file diff changes only natural-language prose strings in `.doc.mjs`; no `.tsx`, styles, DOM, geometry, color, component state, or rendered component endpoint changed. Exact-head `pr-visual` also completed successfully, but the non-rendering path proof is the basis for N/A.

## Accessibility & i18n

No runtime visible or assistive-technology string, locale key, direction behavior, role, or ARIA output changed. The apostrophe edit follows the doc-prose rule and dynamically imports successfully in its single-quoted JS string.

## Judgement

**Goal:** met. The exact comparison found all eight changed prose strings retain their decoded words except one grammatical `the`, and every replacement matches the written prose rule.

**Disposition:** the body-count mismatch is non-blocking because the complete bullet inventory and exact diff disclose all eight strings. The proven correction is to change the opening `Seven` to `Eight`.

**Author can proceed:** yes. The code is ready; the body-count correction is a non-blocking nit. No user or builder harm, human-owned decision, or unresolved evidence was found.

**Verdict:** approve with a non-blocking body nit.

## The review, drafted; not posted

> Thanks, this is good. I checked all eight changed prose strings; every recast preserves the technical meaning. Tiny body nit: the opening says seven.
>
> [Full review](https://github.com/cixzhang/astryx/wiki/Review-5557)
>
> [Reviewed by Robohands]

## What changed before posting

Not posted. The one critic pass required the theme-target slot name and quoted review presentation to be corrected; it found no substantive contradiction and did not change the verdict.
