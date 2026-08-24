# Pre-release debt

**11 items, 4 of which block a version bump.** Everything here was promised out
loud — in a merged PR's comment, a review page, or a [ruling](Rulings) — and
nothing here is inferred. If we could not find where it was promised, it is not
on this page.

**Where the tree is right now** (2026-08-24): `@astryxdesign/core` is **0.4.7**,
with **15 pending changesets** — 14 touching core, 2 touching cli, one of them
both — and **every one is `patch`**. `transforms/next/index.mjs` exports `[]`:
no codemod is staged. **A release cut today is 0.4.8.**

---

## MUST — shipping without it means shipping something we would have to break

| item | what we owe | why it must precede a release | decided | who moves next | status |
|---|---|---|---|---|---|
| **`MultiSelector.formatTriggerCount`** — [#4032](https://github.com/facebook/astryx/pull/4032), merged 2026-08-24 | Converge the name with the rest of the family, and decide whether the count belongs in i18n at all rather than in a callback | The prop is **merged but unreleased**, so the rename is free today. Publish it and it is a public prop: the same change becomes `[breaking]` plus a codemod. Four spellings for one idea — `NumberInput.formatValue`, `Slider.formatValue`, `ProgressBar.formatValueLabel`, `MultiSelector.formatTriggerCount` (and `CircularProgress.formatValueLabel` in lab) | [#4032 comment](https://github.com/facebook/astryx/pull/4032#issuecomment-5389520875) — *"the name and shape should line up with the rest of the family before the next release… We'll land the naming change with a codemod if it moves"* | **Cindy** — naming tier | open |
| **Markdown source positions** — [#5290](https://github.com/facebook/astryx/pull/5290), merged 2026-08-23 | Settle [ruling 1](Rulings) before the cut: `range` (character offsets) as landed, `position` (lines), or offsets derived from a line span | `parseMarkdown(source, {sourceRanges: true})` and `BlockNode.range` are **unreleased public API sitting under an open ruling**. Options **b** and **c** rewrite the shape. [#5366](https://github.com/facebook/astryx/pull/5366) already reshaped `SourceRange` from a tuple to an object *after* merge — it is still moving | [Rulings §1](Rulings) · changeset `markdown-source-ranges.md` (patch) | **Cindy** — ruling 1 | open |
| **The dismissal stack** — [#4881](https://github.com/facebook/astryx/pull/4881), open | [Ruling 6](Rulings): is it in this release, and does it land as **one piece**? If incremental, the six layers still owning their own Escape must be tracked now — BottomSheet, BottomSheetSwitcher, CommandPalette, ContextMenu, DropdownMenuSubMenu, PowerSearchEditPopover | A stacked layer inside an unstacked one **is** the double-dismiss the stack exists to fix. Separately, the shim changes what published `hasActiveFocusTrapEscape` means (public since 0.4.2, from *"a trap is above me"* to *"any layer is present"*) and the changeset declares `[fix]` / `patch` — the category decides the bump | [Rulings §6](Rulings) · [Review 4881](Review-4881) · [#4881 review](https://github.com/facebook/astryx/pull/4881#issuecomment-5308393636) — *"keep the shim trap-only and migrate the sheet properly in a follow-up"* | **Cindy** — ruling 6 | open, review clean at round 2 |
| **Banner `collapsible`** — [#5255](https://github.com/facebook/astryx/pull/5255), open | Round two, drafted and held: either the `banner-collapsible-content` codemod covers the props-object sites it currently skips, or the changeset stops promising the compiler finds them. Plus a guard for `collapsible={null}`, which throws | This is **the** breaking change of the release it lands in — its changeset declares `minor` for core and cli. Its own migration story rests on a compile error that a JSX spread never raises, so `<Banner {...args} />` carrying the removed `defaultIsExpanded` compiles clean and silently loses its behaviour | [Review 5255](Review-5255) · [#5255 comment](https://github.com/facebook/astryx/pull/5255#issuecomment-5377779670) — *"we're cutting 0.5.0 Monday and that's the release we're landing breaking changes in, so I'm holding this"* | **freddymeta** (fixes) · **Cindy** (round two goes out with or after hers) | held for the cut |

## SHOULD — we want these, but a release without them is honest

| item | what we owe | why it is should, not must | decided | who moves next | status |
|---|---|---|---|---|---|
| **The `mergeRefs` stack** — [#5267](https://github.com/facebook/astryx/pull/5267) · [#5269](https://github.com/facebook/astryx/pull/5269) | Land the core migration and then arm the lint rule, **with a person watching the first CI cycle** | `useMergedRefs` ships in this release ([#5266](https://github.com/facebook/astryx/pull/5266), `stable-text-refs`, patch) and is additive — nothing breaks if the callsites migrate later. The care is the landing: `mergeRefs(` appears in **52 files** on main, so every open branch touching one goes red at once | [#5269 comment](https://github.com/facebook/astryx/pull/5269#issuecomment-5389478392) — approved, deliberately not auto-merged | **a teammate to land it**, not a bot | approved, unarmed |
| **Layer body-type test coverage** — [#5066](https://github.com/facebook/astryx/pull/5066) | The follow-up PR we said we would open: the two-ambient-size parameterization and the `xstyle`-precedence case. Main has only the single-case assertion | Test coverage only; no public surface, nothing to migrate | [#5066 comment](https://github.com/facebook/astryx/pull/5066#issuecomment-5304445720) — *"Opening a follow-up with them rather than leaving that claim standing"* (2026-08-15) | **us** | not opened |
| **`InputClearButton`** — from [#5350](https://github.com/facebook/astryx/pull/5350) | An issue: the merged fix defers focus out of the tap in `TouchDateField`, but the shared clear button does the same thing for every input that has one | A bug that is no worse than it was yesterday, in a component the merged fix does not claim | [Review 5350](Review-5350) § Open follow-up | **us** | not filed |
| **CLI extension guard** — from [#4839](https://github.com/facebook/astryx/pull/4839) | An issue: the silent fall-through to the image branch lost its home when the PR closed | Real, and measured to reach nobody today (150 `/template-assets/` references, zero multi-dot, zero `.m4v`) | [Review 4839](Review-4839) § Open follow-up · [Review loop 2026-08-23](Review-Loop-2026-08-23) | **us** | not filed |
| **Grouped-table plugin ordering** — [#5317](https://github.com/facebook/astryx/pull/5317) | The follow-up named in the posted review: `grouped`'s `transformColumns` only guards the columns present when it runs, and `grouped` is not in `PLUGIN_ORDER` | Strictly better than main, which crashes in both orders | [Review 5317](Review-5317) — posted: *"the ordering one is worth a follow-up"* | **ernestt** / us | posted, not filed |
| **Selection is not theme-reachable** — [#5310](https://github.com/facebook/astryx/pull/5310) | Expose the selected state so a theme can key off it; `themeProps('table-row')` publishes nothing today | Recorded as real and explicitly **not blocking** at review time | [Review 5310](Review-5310) § Judgement | **us** | open |
| **The edge/bleed naming family** — [rulings 3 and 4](Rulings) | One answer for both: `isEdgeAligned` ([#4590](https://github.com/facebook/astryx/pull/4590)) and `isFullBleed` ([#3938](https://github.com/facebook/astryx/pull/3938)) — per-component prop, or the container mechanism we already have | Neither PR is merged, so nothing ships and no release is wrong without it. It becomes a MUST the moment either lands | [Rulings §3, §4](Rulings) | **Cindy** | open |

---

## Codemods owed

The difference between a patch and a breaking change.

| item | codemod owed? |
|---|---|
| `MultiSelector.formatTriggerCount` rename | **Not if it happens before the cut** — the prop is unreleased, so there is nobody to migrate. After the cut: yes, plus a `[breaking]` changeset |
| Markdown `range` → any other spelling | **Not if ruling 1 is settled before the cut.** After it publishes: yes |
| Banner `defaultIsExpanded` → `collapsible` | **Yes, and it exists but is incomplete** — `banner-collapsible-content` is staged on the branch and deliberately skips props-object sites |
| `hasActiveFocusTrapEscape` meaning change ([#4881](https://github.com/facebook/astryx/pull/4881)) | **No codemod can carry it** — the name is unchanged and the meaning is not. This is a changeset-category decision, not a migration |

## What the version actually is

**Today's cut is 0.4.8.** Every one of the 15 pending changesets is `patch`, and
`transforms/next/` is empty.

The repo couples the tier to the category (`scripts/check-changesets.mjs`): a
**`[breaking]` changeset must be `minor`** (0.x.y → 0.(x+1).0), every other
category must be `patch`, and `major` is rejected while we are pre-1.0. So
**nothing bumps the minor except a `[breaking]` changeset** — a `[feat]` does not,
which is why the six feature-shaped changesets on main still add up to a patch.

What would make it 0.5.0:

- **[#5255](https://github.com/facebook/astryx/pull/5255) is the only pending
  change that forces it.** Its changeset is `[breaking]`, `minor` for both core
  and cli. It is unmerged and held for exactly this cut.
- **[#4881](https://github.com/facebook/astryx/pull/4881) would force it too, if
  its category is honest.** It declares `[fix]` / `patch` while changing what a
  published prop means and letting a `window` Escape listener see presses a
  focus-trapped layer used to stop. That call belongs with ruling 6.
- **Nothing else.** The naming items above are free precisely because they are
  unreleased; delayed past the cut, each one turns into a `[breaking]` minor of
  its own.

Stated intent, [2026-08-22](https://github.com/facebook/astryx/pull/5255#issuecomment-5377779670):
*"we're cutting 0.5.0 Monday and that's the release we're landing breaking
changes in."* As of tonight the tree does not produce that release — #5255 is
still open.

## How this page stays true

One row per **promise**, not per PR. A row earns its place only with a link to
where the promise was made; a thing we merely wish were different belongs in an
issue, not here. Rows leave when the work lands or the promise is formally
dropped — and a dropped promise is recorded as dropped, in the row, before it
goes.
