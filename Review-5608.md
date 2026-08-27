# Review-5608

**[#5608 — fix(ci): keep accepted stable shots in the release gate](https://github.com/facebook/astryx/pull/5608)** · by [@cixzhang](https://github.com/cixzhang) · bucket: the maintainer  
Verdict: **approve** · merge held for a human (release governance) · [review comment](https://github.com/facebook/astryx/pull/5608#issuecomment-5443749784)

---

## Head reviewed

`99ce21e7feed23ad7e65b8dda4534f5102266b60` — parent `2458b03b35a45512b996b0c2c764d9530a36a052` ([#5303](https://github.com/facebook/astryx/pull/5303)). The complete diff was reviewed.

## Verdict

Approve. The change is intentionally held for the human-gated release process; it was not merged or armed for auto-merge.

The original failure is fixed: the daily gate can no longer confuse an incomplete plan with deletion authority, while the complete stable plan re-captures every eligible baseline key.

## Verified behavior

- Only `complete-stable` may report or prune missing baseline keys.
- Exact, component, theme, mixed, sampled, trusted, probe-tier, and custom-package plans cannot claim complete removal authority.
- Mixed partial report → accept → promote preserves unrelated manifest keys and PNGs.
- Private and canary stories are classified from Storybook ownership plus package `private` / `astryx.canaryOnly` metadata, not display titles.
- Private probe-theme shots are excluded through theme package metadata, including Core-owned stories rendered with that theme.
- A complete plan crashes if it omits any currently reproducible stable key; genuinely deleted public stories and themes remain reviewable removals.
- Explicitly excluded current stories remain outside removal comparison instead of appearing deleted.
- [#5600](https://github.com/facebook/astryx/pull/5600) publication locking and [#5611](https://github.com/facebook/astryx/pull/5611) recovery identity checks remain intact.

## Measured evidence

Against the live 974-key baseline and the Storybook index at this head:

- **884** planned Core shots
- **882 / 882** eligible stable baseline keys covered
- **0** missing eligible keys
- **2** current additions from [#5303](https://github.com/facebook/astryx/pull/5303)'s Date consistency story
- **0** private, probe-theme, or canary shots
- OverflowList: **168** shots
- Carousel: **196** shots

The metadata model also correctly puts `Lab/Resizable` back in the stable Core lane despite its display title, while excluding Core-titled Probe Theme stories.

## Verification

- Visual-gate suite: **258 / 258 passed** across 19 files.
- Storybook production build passed.
- `pnpm check:repo` passed.
- `pnpm lint` passed with 0 errors (87 existing warnings).
- `actionlint` passed with the repository's existing custom-runner and shellcheck exceptions.
- Exact-head [CI run 33118629086](https://github.com/facebook/astryx/actions/runs/33118629086), [Lint run 33118629184](https://github.com/facebook/astryx/actions/runs/33118629184), and [CLI Smoke Test run 33118629089](https://github.com/facebook/astryx/actions/runs/33118629089) passed.

## Non-blocking notes

1. The mixed promotion regression should eventually include an out-of-scope canary fixture, pinning the currently correct unscoped write path.
2. Bare package-specifier `componentPath` values appear only in incomplete local Storybook builds; production workflows build packages first. Supporting that form would improve local diagnostics.
3. The metadata unit test skips its built-index sweep when no Storybook build exists; the `build-storybook` workflow runs the real validation immediately after building.

## Review posted

> Thanks — this holds at `99ce21e7`. I drove the guards and the 884/882 plan. Nits are recorded here; none blocks the process merge.
>
> [Reviewed by Robohands]
