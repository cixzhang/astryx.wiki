# Review 5255 — Banner: the collapse axis moves onto one `collapsible` prop

**[#5255](https://github.com/facebook/astryx/pull/5255)** · freddymeta · contributor
**Head reviewed** `505fe3e7ab55`
**Verdict** request-changes, **round two** — **not posted**

## Problem
Banner infers its disclosure from its content: any `children` get a chevron and
are hidden until it is pressed. A banner that wants to show the three fields that
failed validation cannot — the detail is behind a tap — and `defaultIsExpanded`
is the only knob, with no controlled mode.

## Solution
The whole axis becomes one prop, `collapsible?: boolean | CollapsibleConfig`,
following the `SideNav.collapsible` shape, backed by the shared `useCollapsible`
hook rather than Banner's own state. `collapsible={false}` renders content with no
toggle, no `aria-expanded`/`aria-controls`. `defaultIsExpanded` is removed, with a
codemod (`banner-collapsible-content`) for the rename.

## Impact
Everyone on the next release, but the default is unchanged — a banner that never
mentioned `defaultIsExpanded` behaves exactly as it did. The breaking part is the
prop removal.

## API
```
+ Banner.collapsible?: boolean | CollapsibleConfig = true   (public, core barrel)
- Banner.defaultIsExpanded?: boolean                         (REMOVED — breaking)
  CollapsibleConfig                                          (re-used from useCollapsible,
                                                              not a Banner vocabulary)
```

## Theme targets
None new.

## Ossification
`collapsible` is the third member of an existing class — `SideNav.collapsible`,
`Collapsible` itself — rather than a new axis, and re-using `CollapsibleConfig`
avoids a third spelling of the same three fields. The shape is right; that is not
what round two is about.

## Breaking
- **API** — yes, deliberately: `defaultIsExpanded` is removed. The claim is that
  removal makes every leftover a type error.
- **Visual** — no for existing code (the PR's before/after PNGs are byte-identical
  for the default and starts-open cases).
- **Theme** — no.

## Round 1 — 2026-08-20, Cindy's own, posted
> This is the better pattern but I think we should avoid breakage. Could we:
>
> * keep an internal default for collapsible
> * allow users to pass collapsible={false} or collapsible={<config>} in order to customize it?

The branch answers it: the default is internal and unchanged, and both the boolean
and the config form are accepted. **That round is addressed.**

## Round 2 — judgement
**request changes**, on a finding round one did not raise ([R1e](Critic-Rules):
say so, and say the earlier ask is met).

```
1. The migration story rests on a compile error that does not fire for a spread
   → the changeset says a leftover `defaultIsExpanded` inside a props object is
     "a type error, so the compiler finds them". A JSX spread gets no
     excess-property check, so `<Banner {...args} />` carrying the removed prop
     compiles clean and silently loses its behaviour — the exact sites the
     codemod deliberately skips   · .changeset/banner-collapsible-content.md
2. `collapsible={null}` throws; main does not
   → a call site that reaches the prop with null gets a crash where it previously
     rendered   · Banner.tsx
```

The ask is small in both cases: either the codemod covers the props-object sites
it currently leaves to the compiler, or the changeset stops promising the compiler
will catch them and tells people to grep. And null wants the same guard the
boolean branch has.

## Not posted
Round two is drafted and held. The PR is a breaking change on a contributor's
branch that has already been through one round with the maintainer; the second
comment goes out with, or after, hers.
