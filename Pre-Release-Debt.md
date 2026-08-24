# Pre-release debt

**11 items, 1 of which blocks a version bump.** Everything here was promised out
loud — in a merged PR's comment, a review page, or a [ruling](Rulings) — and
nothing here is inferred. If we could not find where it was promised, it is not
on this page.

**Where the tree is right now** (2026-08-24 05:00 UTC): `@astryxdesign/core` is
**0.4.7**, with **29 pending changesets** — and one of them is no longer a patch.
[#4881](https://github.com/facebook/astryx/pull/4881) merged with a
`[breaking]`/`minor` changeset, so **a release cut today is 0.5.0**, not 0.4.8.
Everything else on main is still `patch`.

---

## MUST — shipping without it means shipping something we would have to break

| item | what we owe | why it must precede a release | decided | who moves next | status |
|---|---|---|---|---|---|
| **`MultiSelector.formatTriggerCount`** — [#4032](https://github.com/facebook/astryx/pull/4032), merged 2026-08-24 | Converge the name with the rest of the family, and decide whether the count belongs in i18n at all rather than in a callback | The prop is **merged but unreleased**, so the rename is free today. Publish it and it is a public prop: the same change becomes `[breaking]` plus a codemod. Four spellings for one idea — `NumberInput.formatValue`, `Slider.formatValue`, `ProgressBar.formatValueLabel`, `MultiSelector.formatTriggerCount` (and `CircularProgress.formatValueLabel` in lab) | [#4032 comment](https://github.com/facebook/astryx/pull/4032#issuecomment-5389520875) — *"the name and shape should line up with the rest of the family before the next release… We'll land the naming change with a codemod if it moves"* | **Cindy** — naming tier | open |
| **Banner `collapsible`** — [#5255](https://github.com/facebook/astryx/pull/5255), **merged** [`dfdd778050d`](https://github.com/facebook/astryx/commit/dfdd778050d4e07382cb5e2c8ca5452dcdce3a57) | **Settled — both items paid before the merge.** The `collapsible={null}` crash is guarded (`Banner.tsx:466`, red-then-green test). The codemod arm was impossible by design — an inferred object does not say which component it feeds — so the other arm was taken: the changeset now names the spread hole and tells people to grep, instead of promising a compile error. | Was the breaking change of the 0.5.0 cut. `tsc` confirmed the register's fear: `<Banner {...args} />` carrying `defaultIsExpanded` produces **no diagnostic**, and `...rest` (`Banner.tsx:454`, `:565`) forwards it to the DOM, so the banner starts collapsed silently. Loud everywhere else. | [Review 5255](Review-5255) · both fixes carried by us and disclosed on the PR | **nobody** — closed out | **done** |

## SHOULD — we want these, but a release without them is honest

| item | what we owe | why it is should, not must | decided | who moves next | status |
|---|---|---|---|---|---|
| **The six unmigrated dismissal layers** — [ruling 9](Rulings) | Track and land the six that still own their own Escape: BottomSheet, BottomSheetSwitcher, CommandPalette, ContextMenu, DropdownMenuSubMenu, PowerSearchEditPopover | [#4881](https://github.com/facebook/astryx/pull/4881) **merged whole** on 2026-08-24, so *"one piece or incrementally"* was answered incrementally by events. Nothing regresses — but a stacked layer inside an unstacked one **is** the double-dismiss the stack exists to fix, and [#5322](https://github.com/facebook/astryx/pull/5322) put a hand-rolled IME guard into BottomSheet, one of the six. Nothing on GitHub tracks them: [#3343](https://github.com/facebook/astryx/issues/3343) is the umbrella program, [#5168](https://github.com/facebook/astryx/issues/5168) the nearest bug | [Rulings §6, §9](Rulings) · [Review 4881](Review-4881) | **Cindy** — ruling 9 (branch or six PRs) | open, untracked outside this page |
| **The Markdown perf test** — [ruling 1](Rulings) | The cache assertion ruling 1 charged the PR with: **blocks re-parsed per chunk, at every document length**, not wall-clock ms | **Half paid.** [#5290](https://github.com/facebook/astryx/pull/5290) shipped with no perf test at all; [#5366](https://github.com/facebook/astryx/pull/5366) added `blocksBuiltPerChunk` — but it asserts the **median**, and [#5378](https://github.com/facebook/astryx/issues/5378) measures two paths that throw the whole settled cache away (open fences, blank-line chunk boundaries) and stay invisible to it: p50 flat at 2, p90 growing linearly, total rebuilt work roughly quadratic. [#5379](https://github.com/facebook/astryx/pull/5379) is the fix and is **open** | [Rulings §1](Rulings) — *"because this has perf impact we should install perf tests"* · **R18c-cache** | **us** — land [#5379](https://github.com/facebook/astryx/pull/5379) | open |
| **The [#4163](https://github.com/facebook/astryx/issues/4163) derived gate** — [ruling 2](Rulings) | File it, then build it: a gate that derives the documented props from the source, like `check-theming-targets.mjs` | Option **b** was *"land the docs, drop the tests, and file the derived gate"*. The docs landed ([#4315](https://github.com/facebook/astryx/pull/4315) · [#4316](https://github.com/facebook/astryx/pull/4316) · [#4317](https://github.com/facebook/astryx/pull/4317) · [#4320](https://github.com/facebook/astryx/pull/4320)) and [#5382](https://github.com/facebook/astryx/pull/5382) dropped the tests — **the gate was never filed**, so nothing guards doc/source drift today. [#4163](https://github.com/facebook/astryx/issues/4163) itself is a tracker, not the gate | [Rulings §2](Rulings) | **us** — file the issue | **not filed** |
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
| Markdown `range` → any other spelling | **None owed — [ruling 1](Rulings) settled as landed.** `range` publishes as `{start, end}` offsets; there is no second spelling to migrate to |
| Banner `defaultIsExpanded` → `collapsible` | **Shipped, and its one gap is documented rather than hidden** — `banner-collapsible-content` is staged in `transforms/next/` and promotes at the cut (verified end to end by simulating the promotion). It skips props-object sites deliberately; the changeset now says a spread escapes both the transform and `tsc`, and to grep |
| `hasActiveFocusTrapEscape` meaning change ([#4881](https://github.com/facebook/astryx/pull/4881)) | **No codemod can carry it** — the name is unchanged and the meaning is not. Settled: the changeset went out `[breaking]`/`minor`, which is the only warning the user gets |

## What the version actually is

**Today's cut is 0.5.0.** [#4881](https://github.com/facebook/astryx/pull/4881)
merged on 2026-08-24 with a `[breaking]` changeset declaring `minor` for core, and
the repo couples the tier to the category (`scripts/check-changesets.mjs`): a
**`[breaking]` changeset must be `minor`** (0.x.y → 0.(x+1).0), every other
category must be `patch`, and `major` is rejected while we are pre-1.0. So one
honest category on one merged PR is what moved the release, not the six
feature-shaped changesets sitting beside it.

Cindy, on exactly that temptation: *"just classify it correctly don't try to game
the versioning."*

- **[#4881](https://github.com/facebook/astryx/pull/4881) forces it, and has.**
  Merged, `[breaking]`/`minor`.
- **[#5255](https://github.com/facebook/astryx/pull/5255) still wants this cut.**
  Its changeset is `[breaking]`, `minor` for core and cli; it is unmerged and held
  for exactly this release.
- **Nothing else.** The naming items above are free precisely because they are
  unreleased; delayed past the cut, each one turns into a `[breaking]` minor of
  its own.

Stated intent, [2026-08-22](https://github.com/facebook/astryx/pull/5255#issuecomment-5377779670):
*"we're cutting 0.5.0 Monday and that's the release we're landing breaking
changes in."* As of tonight the tree **does** produce that release — but the
breaking change in it is the dismissal stack, and [#5255](https://github.com/facebook/astryx/pull/5255) is still
open.

## How this page stays true

One row per **promise**, not per PR. A row earns its place only with a link to
where the promise was made; a thing we merely wish were different belongs in an
issue, not here. Rows leave when the work lands or the promise is formally
dropped — and a dropped promise is recorded as dropped, in the row, before it
goes.
