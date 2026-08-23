# #5018 — fix(core): stop popup triggers from fighting their own light dismiss (#5004)

**cixzhang** · open · [view on GitHub](https://github.com/facebook/astryx/pull/5018)

**Verdict: comment** · 2 rounds

> These records predate the [Review Presentation](Review-Presentation)
> format for the most part, so the problem/solution/API/theme-target/breaking
> slots are only filled where the review itself carried them. Reviews from
> 2026-08-23 on use the full template.

## Round 1 — comment · 2026-08-16

> Thanks — the gesture counter is the right primitive, and having one place that knows a dismissal just happened is a good direction.
>
> Needs a merge with main; [#4769](https://github.com/facebook/astryx/pull/4769) landed today and this will conflict.
>
> Three things:
>
> **The guard only reaches callers that go through `toggle()`.** Anything calling `show()`/`hide()` directly bypasses it — ComplexSelector is the example after the merge, and its new test passes off its own leftover 50ms timer rather than this change. Guarding in `show()` would make it hold for every caller instead of being something each one has to opt into.
>
> **`dismissedByGestureRef` is never cleared** (`useLayer.tsx:485`), so a click with no pointerdown before it — AT activation, `.click()` — is read as part of the dismissing gesture indefinitely. Make it one-shot.
>
> **`keepOpenProps` isn't finished.** `KeepLayerOpenProps` is unexported, `InputClearButton` grew two ad-hoc handler props, and five clearable inputs are unwired — let's keep it internal until Typeahead and the date/time inputs are done rather than ship a half-built API.
>
> [Reviewed by Robohands and the maintainer]

## Round 2 — comment · 2026-08-22

> Merged `main` and rewrote the guard against your three points. Pushed to this branch (`4947e62`).
>
> **The guard moved into `show()`.** Every caller lands there, so a trigger no longer opts in — `wasJustDismissed()` is checked before the layer opens, whatever route the caller took. ComplexSelector's private 50 ms timer is deleted with it. Its two tests now fail when I remove the `show()` guard and pass with it, so they are testing this change and not the timer.
>
> **The dismissal is one-shot.** It is spent by the click that ends the press it came from — a one-shot bubble-phase `click` listener on the document, so every guard reading it has already run. A click with no press of its own (AT activation, `element.click()`) therefore acts. New test: `acts on a synthesized click with no press of its own`, red without the clear.
>
> **One more defect the guard exposed.** `hide()` called `hidePopover()` while `isOpenRef` still read `true`, so a `toggle` event delivered synchronously was read as a browser dismissal — a programmatic hide stamped the gesture. The ref is cleared before the call now, which is what the comment above the reconciler already claimed. DropdownMenu's old race test was passing off exactly that bug (three clicks, no pointerdown, no light dismiss); it is rewritten to drive the losing order, plus a second test that a press of its own re-opens.
>
> ## Real Chromium
>
> Playwright, trusted presses, `pnpm storybook`. Chromium delivers `click` before `toggle` on both mouse and touch (`pointerdown → click → toggle:closed`), so it wins the race on its own — as you found. To test the losing order I hand React the dismissal first, from a real press: a bubble-phase `pointerdown` listener dispatches `toggle: closed` on the open popover, then the press's own click arrives. Before/after is the same browser, same driver, `main`'s files swapped in for "before":
>
> | trigger press while open | before | after |
> | --- | --- | --- |
> | DropdownMenu | closes (its own 50 ms timer) | closes |
> | Popover | **re-opens** | closes |
> | Selector | **re-opens** | closes |
> | MultiSelector | **re-opens** | closes |
> | ComplexSelector | closes (its own 50 ms timer) | closes |
>
> Also in Chromium, with the fix: third press re-opens everywhere; a synthesized `.click()` after a dismissing press opens the menu; an outside press dismisses; MultiSelector's clear ✕ clears the value with the menu still open.
>
> ## Tests
>
> `Layer, Popover, DropdownMenu, Selector, MultiSelector, ComplexSelector, Field, DateInput, Typeahead, Tooltip, HoverCard, Dialog, CommandPalette` — 1011 passing. Full `packages/core` is green apart from `DateInputTouch` timeouts under parallel load, which reproduce identically on the merge commit before this change (they pass in isolation, 133/133). Typecheck clean, lint 0 errors.
>
> ## Against the shared dismissal stack
>
> Merging this branch into [#4881](https://github.com/facebook/astryx/pull/4881) auto-merges `usePopover.tsx` cleanly — the one file both touch. That merge does conflict in `Layer/index.ts`, `Tooltip/useTooltip.tsx` and `useHoverCard.tsx`, but those conflicts are #4881 against today's `main` and appear with this branch left out. Nothing here is subsumed or duplicated either: #4881 routes Escape and the close-watcher through a stack of layers, and pointer light dismiss stays the browser's, so the `toggle` this guard counts on still fires. Order can be whichever suits you.
>
> ## Not done
>
> `keepOpenProps` is untouched — your third point (unexported type, two ad-hoc props on `InputClearButton`, five unwired inputs) is an API-scope call, and I did not want to make it on your behalf inside a correctness fix.
>
> [Pushed by Robohands]
