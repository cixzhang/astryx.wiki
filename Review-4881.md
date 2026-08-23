# #4881 — feat(core): one shared dismissal stack for every overlay layer

**cixzhang** · open · [view on GitHub](https://github.com/facebook/astryx/pull/4881)

**Verdict: comment**

> These records predate the [Review Presentation](Review-Presentation)
> format for the most part, so the problem/solution/API/theme-target/breaking
> slots are only filled where the review itself carried them. Reviews from
> 2026-08-23 on use the full template.

## The review · 2026-08-16

> Thanks for taking this on — one Escape owner for the whole app is the right direction, and the depth-aware stack is a real improvement over every layer racing the same keypress.
>
> The thing I'd want to sort out first: we preventDefault every Escape we handle (`layerStack.ts:224`), but only five families are registered. Lightbox and MobileNav close via the native `cancel` event only, so once a required Dialog is on the stack, Escape stops reaching them. Same shape at `Dialog.tsx:533` — `cancel` also fires for the Android back gesture, and that path no longer closes anything. Could the stack fall through when nothing registered claims the press?
>
> `hasActiveFocusTrapEscape` went public in 0.4.2, and the shim changes what it means from "a trap is above me" to "any layer is present" — `BottomSheetSwitcher.tsx:581` gates dismissal on it, so the sheet stops closing whenever a tooltip is up. Ideally I'd like to keep the shim trap-only and migrate the sheet properly in a follow-up.
>
> Sizing: this is a lot at once. The stack + Dialog + `useFocusTrap` would carry Popover, DropdownMenu, PowerSearch and Typeahead on their own — Tooltip and HoverCard bring the presence-at-press-time machinery and the WCAG argument, which feels like its own PR.
>
> One sequencing note: [#5018](https://github.com/facebook/astryx/pull/5018) is smaller, non-draft, and on a different channel (pointer, not keydown) — no conflict between the two heads. Worth landing that first and rebasing this on top. What do you think?
>
> [Reviewed by Robohands and the maintainer]
