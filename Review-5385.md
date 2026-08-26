# Review 5385 — holding the typeahead search until the query is long enough

**[#5385](https://github.com/facebook/astryx/pull/5385)** · freddymeta · collaborator (not in `ENGOWNERS`/`DESIGNOWNERS`, but has write access and has merged his own PR — so approve-with-nits tone, no Discord clause)
**Head reviewed** `eb704474d77` — unmoved across all three gates
**Verdict** request-changes · one block, drafted not posted, with Cindy
**Prior review** none — `reviews` and `comments` both empty
**RFC** [#5384](https://github.com/facebook/astryx/issues/5384), filed alongside the branch

## Problem
Type one letter into a `Typeahead` over a remote directory and the menu opens
saying **No results found**, which is false — one character matched too much,
not too little. A screen-reader user hears it before finishing the first
syllable, and the source has been fetched once per keystroke. A `SearchSource`
can already refuse the query, which stops the request; it cannot stop the menu,
because `performSearch` calls `showLayer()` whenever `searchQuery.length > 0`
regardless of what came back (`BaseTypeahead.tsx:473-475`) and there is no
controlled `isOpen`, no imperative handle, and `onOpenChange` only reports.

## Solution — 2 decisions · 67 runtime lines of 267
1. `minQueryLength` gates the search, the menu open and the live-region
   announcement together (`:310` predicate, `:549-561` gate).
2. ArrowDown no longer falls back to bootstrap entries below the threshold
   (`:700`) — leave it out and the feature leaks through the keyboard, so this
   is nearer one decision than two.

Both trace to a stated problem; nothing piggybacked. The 200 non-runtime lines
are 32 of docs, 143 of tests with their own positive controls, a story and a
changeset. **The author asked in chat whether a bot should trim it. It should
not — this PR is the right size for its idea.**

## Impact
Nobody, until someone opts in: the default is `1` and `isBelowMinQueryLength(q, 1)`
is always false, verified in Chromium against warm main. Builders who opt in
stop showing a false empty state at one and two characters — and hit the stuck
loading indicator below, which is why that is the block: the only audience the
prop documents is the only audience that hits it. Below the threshold a screen
reader is told nothing at all, which is deliberate and is the open question the
RFC escalates rather than answers.

## API
```
+ BaseTypeahead.minQueryLength?: number = 1   (public, core barrel)
+ Typeahead.minQueryLength?: number           (public, forwards)
+ Tokenizer.minQueryLength?: number           (public, forwards)
```
No removals, no signature changes, no new exported types. Doc coverage is
uneven: `Typeahead.doc.mjs`'s `docsZh` and `docsDense` carry no props array at
all, and `Tokenizer.doc.mjs`'s zh entry is the English string.

## Theme targets
None added; none re-pointed.

## Ossification
**The class holds, with a landed member the PR under-sells.** PowerSearch
renders `<Tokenizer searchSource={…}>` (`PowerSearch.tsx:1034`), so
PowerSearch → Tokenizer → BaseTypeahead. `usePowerSearchSource` already refuses
a short query *in the source* — which is exactly the half-measure the problem
describes: the source returns `[]`, the layer opens anyway, the user gets the
empty panel. PowerSearch has the defect today and is one forwarded prop from
being fixed.

**But the precedent cited for the NAME is a different concept.**
`PowerSearchField.typeaheadMinQueryLength` is *"Minimum query length before this
field appears in typeahead"* (`PowerSearch/types.ts:333`) — a per-**field**
relevance filter on the contents of a list. `minQueryLength` is a per-**component**
gate on whether a search runs at all. Two names one token apart, two meanings,
one package; and the collision bites in the direction that matters, because
someone wanting this behaviour in PowerSearch sets the field-level one
everywhere and still gets the empty menu.

## Breaking
- **API** no — additive, optional, default reproduces today exactly.
- **Visual** no when unset (driven on two stories against warm main); when set,
  the menu holding shut is the feature and the stuck spinner is the block.
- **Theme** no.

Far side of the bound: `0` and `1` are no-ops by construction; at `3` both the
2→3 and 3→2 transitions were driven, and 3→2 is where the defect is.

## Performance
No new state, effects, subscriptions or listeners. One dep change — the keydown
`useCallback` swaps `query.length` for `query` (`:759`), so the handler's
identity churns on same-length edits too; it is spread onto one `<input>` and
nothing memoizes on it. Render count not measured.

## Judgement
```
1. [BLOCKS] the below-threshold branch resets results and hasSearched but not
   isLoading, so an in-flight performSearch fails its own generation check in
   `finally` (:492-493) and the loading flag is never cleared
   → on a remote source — the only case the prop documents — backspacing from
     three characters to two leaves a clock spinning in the field and a
     role="status" "Loading" in the a11y tree, until a third character is
     typed                                        · BaseTypeahead.tsx:553-559
   confirmed three ways: reading the guarded `finally`; two-sided in Chromium
   (today's path re-searches and clears, the gated path does not); and by
   mutation — adding setIsLoading(false) beside the existing resets clears it.
   PRE-EXISTING MECHANISM — clearing the field mid-search strands it on main
   too — but debounceMs defaults to 150, so this PR routes an everyday
   type-pause-backspace into it. Said in the comment, per R13.
2. [not blocking] the name collides with PowerSearchField.typeaheadMinQueryLength
3. [not blocking] the zh doc entry is in English · Tokenizer.doc.mjs:388
4. [not blocking] conflicts with main, 4 files
```
**Finding 1 carries the verdict, alone. The prop itself is fine and the review
says so.**

## What moved underneath the conflict
[#5237](https://github.com/facebook/astryx/pull/5237) added `menuWidth` into the
same props block · [#5400](https://github.com/facebook/astryx/pull/5400) added a
`case 'Tab':` to the same keydown switch he edits, the one hunk that wants
reading rather than accepting · [#5267](https://github.com/facebook/astryx/pull/5267)
swapped `mergeRefs` for `useMergedRefs` · [#5235](https://github.com/facebook/astryx/pull/5235)
rewrote the option list around `groupItems` · [#5435](https://github.com/facebook/astryx/pull/5435)
consumed every changeset in the v0.5.0 release.

## Visual evidence
Real Chromium at the PR head, `storybook dev` :6620, source resolving at 600 ms.
Frames on `assets/pr-5385` of `cixzhang/astryx`. Probe banked as
`probe-kit/typeahead-loading-strand.cjs`.

| | frame |
|---|---|
| today — backspace `"Appl"` → `"Ap"` mid-search, search re-runs and resolves | `ungated__backspace.png` |
| `minQueryLength={3}` — same keys, no menu, clock never stops | `gated__stranded.png` |
| control — three characters, spinner clears, menu opens | `gated__resolved.png` |

## The review as drafted (146 words)

> Thanks for the RFC first — the shape looks right.
>
> One thing to fix. Below the threshold nothing clears `isLoading`, so the
> in-flight search fails its own generation check in `finally`. Backspacing from
> three characters to two — on a remote source, the case the prop is for —
> leaves a clock spinning in the field, and `role="status"` "Loading" in the
> a11y tree, until a third character is typed. Main strands the same way when
> you clear the field mid-search; your branch adds a second route in.
>
> ```ts
> searchGenRef.current++;
> searchSource.cancel?.();
> setResults([]);
> setHasSearched(false);
> setIsLoading(false);
> ```
>
> *(before/after frames embedded)*
>
> Both at `"Ap"`, after backspacing from four characters mid-search.
>
> Needs a merge with main too — the keydown switch has moved under you.
>
> One naming note I've put to a maintainer rather than to you:
> `typeaheadMinQueryLength` on a PowerSearch field means "before this field
> appears in the list" — a different thing.
>
> Can you add that line and re-push?

Inlines: `BaseTypeahead.tsx:556` — *Might need `setIsLoading(false)` here too —
the in-flight search can no longer clear it.* · `Tokenizer.doc.mjs:388` —
*This one's still English in `docsZh`. BaseTypeahead's is translated.*

## The one question for the maintainer
**Does `minQueryLength` keep that name, given `typeaheadMinQueryLength` already
means something else one directory away?** Everything else is settled.

## What the gates changed
- **Gate 1 → 2.** 175 words against the 150 cap. The pre-existing half of the
  defect was established in the private brief and dropped from the comment
  (R13) — the author would have found main doing the same in ten seconds and
  read the review as an accusation. One anchor (`PowerSearch.tsx:1061`) read off
  `origin/main` instead of the PR head (R14e). Merge archaeology in the comment
  (R11). Praise in an inline on a request-changes.
- **Gate 2 → 3.** The comment passed — *"post it as written"* — and four
  hand-off claims failed: "doc'd EN + zh + dense on all three" is false for
  `Typeahead.doc.mjs`; the CI line named checks that do not exist on this head
  and called it green when the combined status is `pending` on `review-required`;
  an evidence claim broadened during the cut; and the naming clause compressed
  past usefulness with 17 words of headroom unspent. The i18n finding was found
  on this pass, having been called clean twice.
- **The pattern across both:** the confidence gate was being run on the words
  that ship and not on the private brief she reads first.

- **Gate 3 — clean.** *"VIOLATIONS: none. WOULD SHE HAVE POSTED IT: yes — as written."* Anchors re-opened at the head; head unmoved.

## What Cindy changed before posting
*(not yet posted — awaiting her read)*

---

## Re-review — 2026-08-25

**Versions:** Review Loop unversioned (pre-1.0) · Component Audit Rubric 1.10  
**Head:** `57cde40f` · **Verdict:** request changes

**Problem.** The prior loading-state strand is fixed, but `minQueryLength` still disables Tokenizer's independent `hasCreate` capability below the threshold.

**Evidence.** A 600 ms remote search clears loading immediately after backspace 3→2. With `hasCreate`, `QA` + Enter creates normally but silently does nothing with `minQueryLength={3}`.

**Review as posted:**

> Thanks for fixing the stranded loading state — I re-ran the 600ms remote search, backspaced 3→2, and loading now clears immediately and stays clear after settlement.
>
> One API interaction remains: with `hasCreate`, `QA` + Enter creates a token by default, but `minQueryLength={3}` makes Enter do nothing. `minQueryLength` is a search threshold, so it should not suppress the separate create capability.
>
> Current main also fixes this head’s visual-gate failure; the merge added unrelated DateInput formatting. Could you keep creation available below the threshold, add that Tokenizer combination test, refresh main, and drop the DateInput noise?
>
> [Reviewed by Robohands]
