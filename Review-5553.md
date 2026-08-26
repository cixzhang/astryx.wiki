# Review [#5553](https://github.com/facebook/astryx/pull/5553) — useScrollableTabStop

**cixzhang** · maintainer · OPEN · [view on GitHub](https://github.com/facebook/astryx/pull/5553)

### PR
[#5553](https://github.com/facebook/astryx/pull/5553) feat(hooks): useScrollableTabStop — a keyboard tab stop that appears only while a container actually scrolls by cixzhang  (bucket: the maintainer; ENGOWNER)

### HEAD REVIEWED
8427b7e64f7a8a2fd368cf7f93988fcf8de38b03

### VERSIONS
LOOP VERSION: 1.4.1  
AUDIT RUBRIC: 1.12

Gate 1 read both versions from the M5 source of truth. Loop 1.5.0 was published while this review was already running; it does not retroactively change this 1.4.1 record.

### LANE
LANE: full
WHY: new public hook, changed public observer semantics, ResizeObserver/MutationObserver lifecycle, keyboard/focus behavior, five existing component families, and an uncovered visible focus endpoint.

### STEP 0

Clear. The remote head matched the requested SHA, all 16 changed files were reviewed, the working tree was clean, and no public GitHub or contributor-branch action was taken.

### PROBLEM
A Safari keyboard user cannot enter a scroll container with no sequentially focusable content, leaving everything below the fold pointer-only. The need is demonstrated by axe's serious `scrollable-region-focusable` rule, seven landed candidates named in the PR, [issue #5207](https://github.com/facebook/astryx/issues/5207), and the open BottomSheet implementation in [#5513](https://github.com/facebook/astryx/pull/5513).

VERDICT: clear

### SOLUTION
A scroll box watches its own size, its direct children's sizes, and direct child-list changes. While content exceeds an axis that the browser allows to scroll, the box gets a keyboard stop; when it stops scrolling, that stop is removed without dropping live focus. One shared size watcher fans notifications to independent features, while each caller removes only its own registration.

SOLUTION (2 decisions · ~341 runtime additions of 1,052 changed lines)
1. Add a public callback-ref behavior and a pure DOM unit that conditionally owns `tabindex="0"` for scroll containers.
2. Change the public shared-resize utility from one callback per element to fan-out, then migrate every core cleanup to callback identity.

Both decisions are stated and justified in the PR body.

VERDICT: BLOCKS — the tab-stop condition omits visible sequential-focus descendants, and the observer signals cannot maintain the promised “exactly while scrollable” state.

### ARCHITECTURE
OWNER: the scroll container owns keyboard entry; the named hook owns the reusable behavior.
TIER 1: shared resize observer reused; the canonical focusable-descendant model exists in the overlapping [#5513](https://github.com/facebook/astryx/pull/5513) branch but is not composed here.
TIER 2: none.
SEAMS: nested controls, class/style changes to overflow, consumer-authored `tabIndex`, callback-ref replacement, Strict Mode, SSR/hydration, child replacement, and direct-child fan-out.
BEHAVIOR UNIT: `useNamedHook` plus pure utility — lifecycle is isolated from React and directly testable.

| seam | driven result |
|---|---|
| static overflowing / fitting / clipping containers | works in Chromium at exact head |
| visible focusable child inside an overflowing container | fails: container keeps `tabindex="0"`; Tab stops on container, then child |
| `overflow: hidden → auto → hidden` without geometry change | fails both directions; state updates only after a later resize |
| focused container shrinks to fit | works: focus and `tabindex="0"` are held; stop clears after focus leaves |
| `enabled` flips false while focused | works: focus remains, managed attribute is removed, observers detach |
| consumer writes `tabindex="-1"` after attachment | note: a later measure removes the consumer value because `managed` remains true; docs prohibit dual ownership |
| Strict Mode callback-ref replay / unmount | works: two development attaches, matching cleanup, no observer survives |
| SSR → hydration | works: server emits no tab index, hydration logs no mismatch |

All existing in-repo observer consumers now unregister by callback identity. The exported one-argument `unobserveResize(element)` remains able to remove every independent callback; the PR body explicitly retains that compatibility path, and no repository caller uses it.

VERDICT: BLOCKS — the behavior is at the right hook tier, but its keyboard ownership and dynamic-scroll seams are incomplete.

### IMPACT
No shipped component adopts the hook, so this release fixes no end-user path yet; builders gain a public primitive intended for seven landed components. [#5513](https://github.com/facebook/astryx/pull/5513) is active work on the same user failure and already records the missing combined condition: actual overflow and no visible sequential-focus descendant. Existing users of the public resize utility get fan-out semantics; all repository consumers were migrated safely.

VERDICT: note — intentional groundwork only; the seven named component defects remain until adoption, with [#5513](https://github.com/facebook/astryx/pull/5513) as the active first consumer.

### API
```tsx
const scrollRef = useScrollableTabStop({enabled: hasFixedHeight});
<div ref={scrollRef} aria-label="Activity">{children}</div>
```

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `+` | `useScrollableTabStop(options?: UseScrollableTabStopOptions): React.RefCallback<HTMLElement>` | yes — root and `./hooks` barrels | seven landed scroll-container candidates; [#5513](https://github.com/facebook/astryx/pull/5513) is a real eighth path | HookDoc + dense docs | finding: condition incomplete |
| `+` | `UseScrollableTabStopOptions.enabled?: boolean = true` | yes — root and `./hooks` barrels | optional-behavior hook precedent | JSDoc + HookDoc | ok |
| `~` | `observeResize(element, callback): void` changes replacement semantics to callback fan-out | yes — `./utils` | shared observer system | JSDoc + changeset | note |
| `~` | `unobserveResize(element, callback?: ResizeCallback): void` adds callback-scoped cleanup | yes — `./utils` | shared observer system | JSDoc + changeset | note: one-arg form remains unsafe for independent owners |

OSSIFICATION: the hook serves a demonstrated class and matches the established “behavior as hook” convention; `useScrollOverflow` returns React state and does not own a generic keyboard stop. The maintainer authored the new capability and its tier, so no separate human API hold remains. Removal later is breaking; shipping the incomplete descendant/transition contract would freeze the wrong promise.

VERDICT: BLOCKS — the public hook contract is broader than the behavior currently proven.

### THEMING
No production StyleX, theme target, token, variable, or style contract changes. Story-only styles use existing semantic tokens.

VERDICT: clear

### BREAKING
BEHAVIOR: existing component behavior should remain unchanged except shared resize callbacks now coexist; all eight repository cleanup sites were migrated and focused tests pass. The new hook is opt-in, but its reachable dynamic states are wrong as described above.
API: additive hook/type and optional callback parameter; no removed or required surface. Same-element double registration changes `observeResize` behavior from replacement to fan-out.
VISUAL: no existing component pixels change; the new story gains a visible native focus treatment only on the overflowing region. Exact-head `pr-visual` reported `status: skipped` because 782 shots exceeded budget.
THEME: no change.

VERDICT: BLOCKS — the new opt-in behavior can leave an unreachable scroll region or a dead extra stop.

### PERFORMANCE & RESOURCES
EFFECTS: zero new Effects. Existing Effects only changed cleanup to callback identity.
RENDER: the new hook writes the DOM from observer/ref callbacks and adds no React state or render pass. Strict Mode and hydration probes passed.
LISTENERS/OBSERVERS: one shared ResizeObserver for the page; one MutationObserver per enabled hook instance; root plus every direct child registered. Detach removes the listener, MutationObserver, queued frame, root registration, and child registrations. All existing consumers were checked.
LAYOUT: each logical measure reads four geometry fields and conditionally one computed style. In one browser delivery, resizing 20 / 50 / 200 direct children caused 20 / 50 / 200 computed-style reads. Every one of those calls also scans both the observed-child set and the live child collection, making the batch quadratic (at least ~800 / 5,000 / 80,000 child visits). Repro: [`behavior.cjs`](assets/pr-5553/behavior.cjs) with the [exact-head receipt](assets/pr-5553/behavior-static-ci-headless.log), `SB_PORT=6554`, exact CI Storybook artifact.
BUNDLE: CI analysis reports +4.8 KB CJS / +1.2 KB gzip for core; no dependency change.

VERDICT: BLOCKS — a single resize batch remeasures once per direct child and rescans all direct children each time; the acknowledged N=200 case lacks a coalescing invariant/perf test.

### VISUAL EVIDENCE
VISUAL CHECK: manual frames required  
WHY: exact-head `pr-visual` was green as a job but its artifact says `status: skipped` (782 shots exceeded the 240-shot budget), and the keyboard-focus endpoint is not rendered by the static story state.

| Sensor | Expected | Observed | Pass? |
|---|---|---|---|
| Build | exact head `8427b7e…`; downloaded CI Storybook artifact | same SHA recorded | yes |
| Story | `hooks-usescrollabletabstop--overflowing-and-fitting` | exact id | yes |
| Theme / mode / direction | neutral / light / LTR | matched | yes |
| Viewport / media | 900×400@1; normal colors/motion; fine pointer; hover | matched | yes |
| Focused state | overflowing; `tabindex=0`; focused | matched | yes |
| Control state | fits; no `tabindex`; unfocused | matched | yes |
| Geometry | one visible 280×140 target in viewport | matched | yes |
| Settled/errors | fonts loaded; 0 animations; no Storybook/page errors | matched | yes |

| Overflowing keyboard stop receives focus treatment | Fitting region remains outside the tab order |
|---|---|
| ![Overflowing region with a visible accent focus outline](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5553/head__overflowing-focused.png) | ![Fitting region without a managed tab stop or focus outline](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5553/head__fitting-control.png) |
| [sensor receipt](assets/pr-5553/head__overflowing-focused.png.sensors.json) | [sensor receipt](assets/pr-5553/head__fitting-control.png.sensors.json) |

Both frames were opened during the review. Pixel comparison localizes all change to the 280×140 overflowing target: 1,385 pixels become accent blue `(0,95,204)` on focus; the fitting control remains visually unchanged. This is intentional evidence for the PR's stated keyboard-reachability goal. [Capture receipt](assets/pr-5553/capture.log).

VERDICT: clear

### A11Y & I18N
Auto-covered: exact-head `pr-a11y` passed without a baseline diff, but its report scoped only AppShell/Chat/TabList/Table/Text and did not include the new hook stories. A separate exact-artifact axe run over all four hook stories produced 0 WCAG A/AA violations.
Checked in Chromium: Tab reaches the overflowing static region and skips fitting/clipping regions; RTL resolves on the target; focus survives shrink and `enabled=false`; the stop clears after focus leaves.
Blocking paths: an overflowing container with a visible button receives an extra generic stop before that button; a hidden→auto transition with unchanged geometry remains unreachable, and auto→hidden remains a dead stop, until another resize.
I18n: no production user/AT string added; story labels are test content. Directional CSS is untouched.

VERDICT: BLOCKS — two reachable keyboard paths violate the hook's stated “exactly while needed” contract.

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — incomplete ownership/signals |
| ARCHITECTURE | BLOCKS — descendant and dynamic-scroll seams fail |
| IMPACT | note — no production adopter yet |
| API | BLOCKS — public contract exceeds proven behavior |
| THEMING | clear |
| BREAKING | BLOCKS — opt-in keyboard regressions |
| PERFORMANCE | BLOCKS — quadratic resize batch |
| VISUAL | clear |
| A11Y & I18N | BLOCKS — extra/dead tab stops |

GOAL: not met — static overflow/fitting behavior works, but exact-head Chromium proves the stop is wrong for focusable descendants and for overflow-mode-only transitions.
DISPOSITION: focusable-descendant condition → blocks now; overflow-mode transitions → blocks now; uncoalesced direct-child batch → blocks now; no production adopter → accepted as independently landable groundwork with [#5513](https://github.com/facebook/astryx/pull/5513) active; one-argument public cleanup → accepted as an explicit compatibility tradeoff by the maintainer-author, with zero repository callers.
ADVICE: bounded direction — preserve one invariant: the container owns a stop iff it is actually scrollable and lacks a visible sequential-focus descendant; react to every transition that can change that truth, and perform at most one logical measure per observer delivery. [#5513](https://github.com/facebook/astryx/pull/5513) establishes the descendant half; the exact-head probes establish the other acceptance tests.
AUTHOR CAN PROCEED: yes — add focused tests for visible descendants and overflow-mode-only transitions, coalesce a multi-child observer batch to one logical measure, and rerun the exact Chromium/scale probes plus visual receipt.
WORST OUTCOME: “a hidden→auto transition with unchanged geometry remains unreachable” → request changes.

JUDGEMENT NEEDED: none — the maintainer authored the capability/tier; the remaining issues are reproducible correctness and performance defects.

Semantic verdict: request changes. GitHub action: COMMENT because the author cannot review her own PR.

1. The condition ignores visible sequential-focus descendants.
   → a keyboard user stops on the generic container before the control that already provides access · `packages/core/src/hooks/scrollableTabStop.ts:81`
2. Scrollability-mode changes are not observed.
   → a keyboard user cannot reach newly scrollable content, or hits a dead stop after scrolling is disabled · `packages/core/src/hooks/scrollableTabStop.ts:159`
3. Every resized child triggers a full child rescan.
   → a 200-child batch performs 200 style reads and at least ~80,000 child visits in one update · `packages/core/src/hooks/scrollableTabStop.ts:120`

### REVIEW
Thanks — the static overflow detection is careful, but this needs three fixes before it becomes public.

The hook adds a generic stop even when the scroller has a visible sequential-focus control, so Tab stops on the container before the control. [#5513](https://github.com/facebook/astryx/pull/5513) already established the condition as actual overflow **and no visible sequential-focus descendant**.

Changing `overflow` alone leaves stale behavior: `hidden → auto` stays unreachable and `auto → hidden` stays tabbable until a later resize. Chromium reproduced both at this head.

One batched resize of 20/50/200 direct children also caused 20/50/200 style reads, while every pass rescanned all children. Could we cover the combined ownership condition, both overflow-mode transitions, and one coalesced measure per delivery before export?

[Reviewed by Robohands]

Public COMMENT length: 121 words (request-changes cap: 150).

### INLINE (0–3, only when genuinely line-anchored)
- `packages/core/src/hooks/scrollableTabStop.ts:81` — This still adds a generic stop when a visible sequential-focus descendant already provides access.
- `packages/core/src/hooks/scrollableTabStop.ts:159` — Class/style-only overflow changes never trigger this observer, so tab-stop state goes stale.
- `packages/core/src/hooks/scrollableTabStop.ts:120` — One batch remeasures per child; might need to coalesce before rescanning the set.

### EVIDENCE I DID NOT SPEND
- 220 focused tests across the new units and every changed consumer passed; core typecheck and docs typecheck passed.
- SSR emitted no managed attribute, hydration logged zero errors, and Strict Mode's two attaches had matching cleanup.
- Current main has no drift in the 16 files; exact-head CI is green, while its visual artifact explicitly skipped comparison.

### TIME
TIME total 40m
  setup 7m  safety, fresh wikis, exact-head worktree, install; warm main reused: yes
  reading 13m  kit, guidance, body, all 16 files, overlap and main drift
  measuring 14m  focused tests, exact CI artifacts, 8 browser probes, 2 visual captures
  writing 6m  draft + critic + rewrite
  waste 6m  dev Storybook emitted an unexplained 404; replaced it with the exact CI artifact, and one headed static probe was cancelled

### WHAT I COULD NOT VERIFY
- Safari behavior; Playwright WebKit is blocked by managed-Mac policy.

### EVIDENCE AND TESTS

- 220 focused tests across the new units and every changed consumer passed.
- Core typecheck and docs typecheck passed.
- Chromium exact-head probes reproduced both overflow-mode failures and the extra focus stop; the 20/50/200-child scale probe measured 20/50/200 style reads. [Behavior receipt](assets/pr-5553/behavior-static-ci-headless.log) · [repro](assets/pr-5553/behavior.cjs).
- SSR emitted no managed attribute, hydration logged zero errors, and Strict Mode's attaches had matching cleanup. [Receipt](assets/pr-5553/ssr-strict.log).
- Focus continuity passed for shrink-to-fit and `enabled=false`. [Receipt](assets/pr-5553/focus.log).
- Exact-artifact axe over all four hook stories reported zero WCAG A/AA violations; RTL resolved on the target. [Receipt](assets/pr-5553/a11y-rtl-wcag.log).
- Exact-head CI was green, but the visual job's own artifact explicitly reported a skipped comparison.

### CRITIC

Two critic passes were completed. Pass 1 kept the semantic request-changes verdict but rejected the draft because its closing ask left two keyboard acceptance criteria implicit and the completed frames had not reached the visual slot. The rewrite named all three outcomes, embedded exact-head visual evidence, and reduced the public comment from 138 to 121 words. Pass 2 found no R1–R15 violations and confirmed that every block had independent evidence.

### WHAT CHANGED BEFORE POSTING

Nothing was posted to the PR. The only public mutation from this run is this required fork-wiki review record and its evidence assets. The exact proposed GitHub action remains a COMMENT because the author cannot review her own PR.

### EXIT RECEIPT
- Remote head before and after cleanup: `8427b7e64f7a8a2fd368cf7f93988fcf8de38b03`.
- Current `origin/main`: `d4d4fc58b0bd2e21ad7ab23a492edcb4aafa4bc5`; zero commits since the PR base touch any of the 16 reviewed files.
- Dedicated worktree `review-5553-scrollable-tab-stop-r16`: removed; registry entry removed.
- Pre-removal status: clean; `git diff --check` passed; changed-file count: 16.
- Public GitHub actions: none.

MERGE: hold(three blocking correctness/performance findings; mechanical review action is COMMENT)
