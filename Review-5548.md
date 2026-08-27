# #5548 — fix(docsite): prerender the whole page — 0.23 CLS to 0 on component and theme pages

**imdreamrunner** · open · [view on GitHub](https://github.com/facebook/astryx/pull/5548)

**Verdict: approve (drafted; no public PR action)**

**Versions.** Review Loop 1.4.0 · Component Audit Rubric 1.12. Both were pinned at gate 1 and held through two critic passes.

**Head reviewed.** `3acbde9441de1e4214f0662e2093bd18d0b5b1c3` — every claim below is against this exact commit. Merge-base: `c78ac8f46bcbe8418baa5b390297393dd2dad733`.

**Post-review head movement.** GitHub advanced the PR to `1bd9da727745cf014cfd44df19b81f081dcc39bc` after this review and its cleanup completed. That newer head was not reviewed; this verdict remains pinned to `3acbde9441de1e4214f0662e2093bd18d0b5b1c3`.

**Lane.** Full. The diff has three runtime decisions, two effects with `popstate` listeners, SSR architecture, intentional first-paint changes, responsive layout, and a performance claim.

**Safety.** The five changed paths are docsite source and a test. No dependency, lockfile, workflow, package script, executable tool, credential, environment, or build-network change appears. The exact fork head matched the requested SHA before any install or build.

**Description and test plan.** The body names the person-visible failure, three causes, intended trade-off, and a broad production-build interaction plan. It is unusually strong. One precision limit remains: the absolute `0.2281` / `0.2061` values do not name viewport or cache state, and independent Chromium runs confirmed the direction but not those exact magnitudes.

---

## Problem

A person opening a component or theme reference saw chrome and a footer around an empty article, then watched the article arrive and move the page. On a phone the server-rendered footer also used its desktop grid until hydration, squeezing and overlapping its three regions.

**VERDICT: clear**

## Solution — 3 decisions · 174 runtime additions of 273 total additions

The server now sends a complete default document instead of waiting for query-string state. After hydration, each page adopts a requested tab or theme and listens for browser history changes; user choices still write the URL. The footer keeps one semantic tree and lets CSS choose the mobile or desktop layout, so the first paint already has the correct geometry.

1. Component tabs start on Overview, adopt `?tab=` after hydration, preserve unrelated params, and follow `popstate` — [source](https://github.com/facebook/astryx/blob/3acbde9441de1e4214f0662e2093bd18d0b5b1c3/apps/docsite/src/components/component-detail/ComponentDetailClient.tsx#L145-L225).
2. `/themes` statically seeds Neutral, while the client adopts `?theme=` and history changes — [page](https://github.com/facebook/astryx/blob/3acbde9441de1e4214f0662e2093bd18d0b5b1c3/apps/docsite/src/app/%28site%29/themes/page.tsx#L36-L64) · [client](https://github.com/facebook/astryx/blob/3acbde9441de1e4214f0662e2093bd18d0b5b1c3/apps/docsite/src/components/ThemePackagePage.tsx#L698-L790).
3. `SiteFooter` renders one tree and swaps grid/flex geometry in CSS at 768px — [source](https://github.com/facebook/astryx/blob/3acbde9441de1e4214f0662e2093bd18d0b5b1c3/apps/docsite/src/components/SiteFooter.tsx#L33-L108).

The 99-line source guard is evidence for these decisions, not a fourth runtime decision. All three trace to the stated first-paint problem; the “over two” split smell does not fire.

**VERDICT: clear**

## Architecture

```text
OWNER: component/theme page owns its selected view; SiteFooter owns its responsive layout
TIER 1: Next static shell + App Router URL output; CSS media query for responsive geometry
TIER 2: none
SEAMS: prerender → hydration; direct query deep link; click/replace; popstate; docs/site/blog/not-found footer hosts
BEHAVIOR UNIT: inline — each URL sync is small and inseparable from its page state
```

The two effects synchronize with browser-owned URL/history state, clean up their listeners, and perform no layout read, focus, announcement, or analytics. Identical-value sets on bare URLs bail out; only deep links render a different selected view. CSS owns the footer layout because JavaScript cannot know viewport width during prerender.

**VERDICT: clear**

## Impact

Every component reference and the shared `/themes` page now has useful article content in the first static frame. The footer fix reaches every docs, marketing, blog, and not-found page; mobile readers get a centered stack immediately, while desktop geometry remains unchanged.

A query deep link intentionally shows the static default until hydration, then adopts Properties or the requested theme. Direct interaction, unrelated-query preservation, URL output, and `popstate` all held at the exact head.

**VERDICT: clear**

## API

No published package API, docsite component prop, export, route pathname, or metadata helper changed. The new `TabName` type and URL readers are internal.

Nothing new ossifies as consumer surface.

**VERDICT: clear**

## Theme targets

No target, token, CSS variable, variant, or theme override changed. The footer uses existing semantic CSS variables and StyleX-supported media queries.

**VERDICT: clear**

## Breaking

- **API** — no.
- **Visual** — yes, intentionally: the first frame gains the article, and the mobile footer changes from a collapsed desktop grid to its stacked design. The desktop footer is unchanged.
- **Theme** — no; all existing targets and token resolution remain intact.
- **Behavior** — query deep links settle from the static default after hydration rather than from a blank hole. The selected destination and URL behavior are preserved.

**VERDICT: clear — intended visual and loading behavior only**

## Performance & resources

**Effects.** Two mount/history effects were added. Each reads `window.location`, sets one primitive state value, attaches one `popstate` listener, and removes it on cleanup. No layout effect, observer, timer, forced layout read, or work growing with page content was added.

**Response trade-off.** DateInput HTML grew from 244,303B to 251,628B gzip (**+7,325B**), because the article is now in the static shell. Themes fell 52,918B → 52,334B gzip and changed from `private, no-store` to one-day shared caching. Route JavaScript was effectively flat: DateInput **+72B gzip**, themes **+170B gzip**.

This is the feature's necessary transfer: useful initial HTML replaces a later hole without moving equivalent work into a growing hot path.

**VERDICT: clear — bounded HTML increase, no meaningful JavaScript or runtime regression**

## Visual evidence

```text
VISUAL CHECK: manual frames required
WHY: initial pixels and footer layout intentionally change; the exact-head visual job was skipped.
```

All frames use Chromium, the same canary build target, scripts blocked for the static-shell frame, and canonical sensor receipts. Before/after receipts match on every required sensor except Build. The exact reviewed arm is [banked here](assets/pr-5548/exact-arm.diff) (SHA-256 `d6e4e7f76491a878eb5cc75f6eb27dc096438c61976662650cb1705a4193734c`). [Contact sheet](assets/pr-5548/contact-sheet.png).

| Case | Merge-base | Exact head | Observed change |
|---|---|---|---|
| Component, 390×844 | ![empty component shell](assets/pr-5548/base__component__mobile__static.png) | ![complete component shell](assets/pr-5548/head__component__mobile__static.png) | 413 → 2,905 visible text chars; 1,076 → 4,975px document; DateInput + Usage absent → present |
| Themes, 390×844 | ![empty themes shell](assets/pr-5548/base__themes__mobile__static.png) | ![complete themes shell](assets/pr-5548/head__themes__mobile__static.png) | 413 → 3,131 chars; 1,076 → 6,830px; Neutral explorer absent → present |
| Footer, 390×844 | ![collapsed desktop footer](assets/pr-5548/base__footer__mobile__static.png) | ![stacked mobile footer](assets/pr-5548/head__footer__mobile__static.png) | 342px grid collapsed to 95.4/4.9/4.9/4.9/232px tracks → centered flex stack with 320px link measure |
| Footer, 1440×900 control | ![desktop footer before](assets/pr-5548/base__footer__desktop__static.png) | ![desktop footer after](assets/pr-5548/head__footer__desktop__static.png) | identical 1180×233 outer box; 225/225/225/225/232 top tracks; 675px links; 232px social; 283×4 legal tracks |

Receipts: [component before](assets/pr-5548/base__component__mobile__static.png.sensors.json) · [component after](assets/pr-5548/head__component__mobile__static.png.sensors.json) · [themes before](assets/pr-5548/base__themes__mobile__static.png.sensors.json) · [themes after](assets/pr-5548/head__themes__mobile__static.png.sensors.json) · [mobile footer before](assets/pr-5548/base__footer__mobile__static.png.sensors.json) · [after](assets/pr-5548/head__footer__mobile__static.png.sensors.json) · [desktop before](assets/pr-5548/base__footer__desktop__static.png.sensors.json) · [after](assets/pr-5548/head__footer__desktop__static.png.sensors.json).

### CLS and initial-HTML receipts

The author’s 740×700 comparison implies two 370×700 arms, so the independent reproduction used that viewport, 1.5Mbps down / 0.75Mbps up, 40ms latency, 6× CPU, and both cold and exact-route-primed caches. It waited for semantic hydration state rather than a fixed delay. Re-run with [the banked probe](assets/pr-5548/cls-warm.cjs):

```bash
ASTRYX_ROOT=/path/to/astryx ARM=head PORT=62454 OUT=. \
  node assets/pr-5548/cls-warm.cjs
```

Route-assets-primed inclusive layout-shift session window:

| Route | Merge-base | Head |
|---|---:|---:|
| `/components/DateInput` | 0.600000 | 0.002443 |
| `/components/DateInput?tab=properties` | 0.600000 | 0 |
| `/themes` | 0.472867 | 0.006629 |
| `/themes?theme=butter` | 0.556622 | 0.006629 |

Chromium labelled these automated navigation-window shifts `hadRecentInput`; standards CLS excludes those entries and was **0 in all four head cells**. Cold 390×844 runs independently measured head at 0.000247 (component) and 0.000299 (themes); desktop measured 0.000197 and 0.001155. The direction, static-shell cause, and effectively-zero head are reproduced. The body’s exact `0.2281` / `0.2061` magnitudes remain setup-sensitive and were not independently reproduced as those numbers.

Full machine-readable evidence: [measurement summary](assets/pr-5548/measurement-summary.json) · [base bundles](assets/pr-5548/bundle-base.json) · [head bundles](assets/pr-5548/bundle-head.json).

**VERDICT: clear — both required page endpoints and both footer widths are independently evidenced**

## Metadata and SEO

Both arms emit the same title, description, canonical, OpenGraph contract, and cache revalidation period. Component canonicals remain `/components/<name>`; every `?tab=` state shares it. Themes remains canonical `/themes`; `?theme=` is a client-selected view, not a separately indexable page. Moving query selection client-side therefore loses no canonical page content.

The head’s static initial HTML contains the default component/theme content; scripts-disabled frames prove it without depending on hydration.

**VERDICT: clear**

## A11y & i18n

No string, role, accessible name, focus path, key handling, directional icon, locale data, or translation key changed. The footer retains one `contentinfo` landmark and the same Astryx `Link`/`Button` controls; only their responsive placement changes.

The page-state effects move neither focus nor announcements. Three fresh component hydrations and the driven component/theme flows produced no hydration or page errors; the only local 404s were the expected absent Vercel analytics endpoints and are excluded from the receipts.

**VERDICT: clear**

## Tests and checks

- Step-0 safety: clean; exact head verified before dependency/build execution.
- `static-shell.test.ts`: **1 file, 2 tests passed**.
- Docsite typecheck: passed after the fresh worktree generated registries and built package declarations.
- Workspace package build: passed.
- Exact-head docsite production build: passed; `/themes` changed from partial prerender at the merge-base to static at the head.
- Merge-base docsite production build: passed with the same canary target.
- `git diff --check`: passed.
- Exact-head CI: build, lint, test, docsite-test, dependency and scope checks green; visual/a11y/RTL jobs skipped by path filter.
- Design owner approval exists on the exact head.
- Component navigation evidence: [JSON](assets/pr-5548/head-component-interactions.json). Theme selection/history evidence: [JSON](assets/pr-5548/head-theme-interactions.json).

## Judgement

| Slot | Verdict |
|---|---|
| Problem | clear |
| Solution | clear — three decisions, one stated problem |
| Architecture | clear |
| Impact | clear |
| API | clear — no API change |
| Theme targets | clear — none |
| Breaking | clear — intended first-paint/mobile visual change |
| Performance | clear — bounded HTML cost, bundle flat |
| Visual | clear — exact-arm manual frames and receipts |
| A11y & i18n | clear |

**GOAL: met.** The scripts-blocked initial DOM contains complete component and theme content at the head, both deep-link flows settle correctly, and the large measured geometry shift collapses to effectively zero.

**DISPOSITION.** No blocking finding. The exact absolute CLS values are under-specified by viewport/cache and remain unreproduced; accepted as an evidence-precision note because two independent arm measurements prove the mechanism and outcome, and it does not change code correctness.

**ADVICE: omitted.** No code remedy is required. The nearest nits are a stale themes-page comment, a narrow media-query guard, and a `TabName` cast; none has a user-facing consequence in this change.

**AUTHOR CAN PROCEED: yes for the reviewed head.** `3acbde9441de1e4214f0662e2093bd18d0b5b1c3` can land after the normal repository gate. The newer `1bd9da727745cf014cfd44df19b81f081dcc39bc` head is outside this review and needs fresh validation before this verdict is applied to it.

**WORST OUTCOME: none found.** The remaining 29px→35px mobile theme-heading handoff measured 0 standards CLS and 0.006629 inclusive; deep links were no worse than bare routes.

**JUDGEMENT NEEDED: none** — defect fix against the existing loading and responsive-layout contracts; the design owner has approved this head.

### Critic

Pass 1 requested changes on three claims: the mobile Themes heading, unmeasured query deep links, and insufficient footer evidence. The exact-arm matrix refuted the first two and the receipt-backed footer pairs closed the third. Pass 2 withdrew all three blocks and the split concern, and returned **PASS — approve is correct**. It required the teammate full-review link and the footer frames in the public draft; both are included below.

### Verdict — approve

No blocking findings.

## Exact public review text

| Footer | Before | After |
|---|---|---|
| 390×844 initial HTML | ![mobile footer before](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5548/base__footer__mobile__static.png) | ![mobile footer after](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5548/head__footer__mobile__static.png) |
| 1440×900 desktop control | ![desktop footer before](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5548/base__footer__desktop__static.png) | ![desktop footer after](https://raw.githubusercontent.com/wiki/cixzhang/astryx/assets/pr-5548/head__footer__desktop__static.png) |

> Thanks, this is good. The static shell now contains both pages, the deep-link flows hold, and the mobile footer fixes without moving desktop geometry.
>
> [Full review](https://github.com/cixzhang/astryx/wiki/Review-5548)
>
> [Reviewed by Robohands]

### Inline

`apps/docsite/src/app/(site)/themes/page.tsx:12` — This page no longer reads the query itself; `ThemePackagePage` does.

## Evidence not spent

- The source allowlist catches the current direct named imports but not default/namespace imports; no current importer evades it.
- `TabName` is declared but the state remains `string` and is narrowed with a cast.
- The mobile theme selector’s synthetic 390×844 click was intercepted by its existing floating toolbar after Playwright scrolled it; state/URL output was verified through the existing option event and this is not caused by the diff.

## What changed before posting

Nothing was posted. This review stayed read-only by request. Critic pass 2 added the required full-review link and footer frames to the draft; its first-pass request-changes verdict was withdrawn after measurement.

## Time

```text
TIME  total 101m
  setup       15m   exact worktree, fresh wiki clones, safe install, package outputs
  reading     23m   kit, rubric, instructions, description/test plan, diff, architecture
  measuring   48m   two production arms, 8 frames, receipts, CLS/cache matrix, interactions
  writing      9m   R16 presentation, public draft, wiki record
  waste       24m   network-idle hang, one occupied port, and two probe rewrites/rebuilds
  warm main reused: no — exact merge-base/head were built in one isolated worktree
  re-measures: 3 — fixed static-script receipt execution, semantic hydration readiness, cache state
```

## What I could not verify

- The author’s exact `0.2281` and `0.2061` magnitudes, because viewport and cache state were not named and Chromium’s `hadRecentInput` classification changed the standards result. The outcome and near-zero head were verified independently.
- No second browser engine was run; the fix depends on Next prerendering and CSS media queries, not an engine-specific API.

---

# Round 2 — current-head replacement revalidation

**Current title:** fix(docsite): stabilize PPR loading states
**Head reviewed:** `1bd9da727745cf014cfd44df19b81f081dcc39bc`
**Current PR base:** `824a181dba0ba57c89a52e84f818a5d1f096e930`

**Post-review head movement.** After all checks below completed, GitHub advanced the PR to `6bfd9a8a67c3361878e73033f400bffea4ef450d`. That newer head is not reviewed; every Round 2 verdict and measurement remains pinned to `1bd9da727745cf014cfd44df19b81f081dcc39bc`.

**Verdict: approve with one non-blocking tall-viewport nit (drafted; no public action)**

## Versions

```text
LOOP VERSION: 1.5.0
AUDIT RUBRIC: 1.12
```

The original Round 1 gate, version, evidence, and wording above are preserved unchanged. This is a fresh correction under the current loop because the branch was force-rebased and replaced: `3acbde9` is not an ancestor of `1bd9da7`.

## Lane and safety

**LANE: full.** The replacement changes SSR/PPR ownership and the intended loading pixels on two routes; one check cannot settle it.

Step 0 passed before install/build. The current PR patch changes four docsite source/test files only. No package manifest, lockfile, workflow, lifecycle script, executable tool, dependency, credential, environment read, or build-network path changed.

The apparent large `3acbde9..1bd9da7` history is the rebase, not this PR. The review compared the old patch (`c78ac8..3acbde9`) with the replacement patch (`824a181..1bd9da7`). [Current patch](assets/pr-5548/r2-1bd9da7/exact-current-pr.patch) SHA-256: `0a9161d9efeb409f054e96d9bee0db3f071f1c76384323ad83e5d9fe0b900bec`. [Revision content delta](assets/pr-5548/r2-1bd9da7/revision-content.diff) SHA-256: `f83e25adc663cdc616236ff8ceeb713f93ed7db69bd9afd6d94ae49d6f23413e`.

## Delta from Round 1

The current patch is one commit, four files, **+341/−123**. Relative to the previously reviewed file contents it is four files, **+333/−251**:

- component pages restore `useSearchParams`, keep the title/package line static, and put only tabs/panel behind a named Skeleton fallback;
- themes restore server `searchParams` resolution and add a responsive Skeleton fallback;
- the two client URL-sync Effects/listeners introduced by `3acbde9` are removed;
- the regression gate changes from a repo-wide hook allowlist to three source-shape assertions;
- `SiteFooter.tsx` is byte-identical to `3acbde9`; because its Section padding dependency changed underneath it, the critic remeasured the exact deployed current head: the prior 1180×233 desktop geometry/tracks and 390×365 mobile stack still match;
- metadata helpers, component route metadata, and the root layout are byte-identical to `3acbde9`.

One base-only change reached `ComponentDetailClient`: Anatomy content and hook typedefs landed on main between revisions. It changes settled article size, so old page-height/bundle numbers were not reused; the exact current base was rebuilt and remeasured.

## Description and test plan

The current body accurately describes the replacement architecture, native deep-link preservation, named fallbacks, and test surface. Its remaining precision issue is the unqualified **“CLS 0”**: it holds to rounding on the measured mobile and 1440×900/1200 paths, but not once a CSS viewport is tall enough to expose the fixed-height fallback’s footer.

## Problem

**WHY 1:** Empty PPR holes put the footer where the article will arrive, and mobile initially receives desktop footer geometry.
**WHY 2:** When streamed content arrives, the reader’s page moves while they are orienting or reaching for content.
**WHY 3:** A reference site exists for scanning and acting on documentation; losing visual position during load adds repeat work and makes the surface feel unreliable.

**USER-FACING PROBLEM:** A reader opening component or theme documentation sees an empty/overlapping shell and then loses visual position when the requested content arrives.

**PROBLEM SEVERITY: harmful friction.** The task remains completable, but the exact current base measured component CLS **0.589 mobile / 0.212 desktop** and themes **0.135–0.138 desktop**, well beyond the good band.

**VERDICT: clear**

## Solution

The page keeps URL state in Next, where direct links and soft navigation already live. Static content above the query boundary renders immediately; an existing Skeleton pattern reserves the query-dependent region until its exact panel arrives. CSS continues to own footer responsiveness, so no viewport-dependent markup waits for hydration.

```text
SOLUTION (2 changed runtime decisions in this revalidation)
1. replace the full component-page/static-default approach with a narrow query PPR boundary and matched fallback
2. replace client theme-query adoption with server query resolution and a responsive PPR fallback
```

**BURDEN: medium.** Two fixed-geometry fallbacks and two narrow Suspense boundaries add maintenance and visual-test burden, but the revision removes two state-sync Effects/listeners, adds no state or public surface, and uses existing Next/Skeleton/StyleX mechanisms.

**BURDEN MATCH: proportionate.** This addresses measured harmful friction, not polish, and the normal mobile/desktop shift falls by two to four orders of magnitude.

**VERDICT: clear**

## Architecture

```text
OWNER: each route owns its query boundary; SiteFooter owns responsive layout
TIER 1: Next cacheComponents/Suspense + Astryx Skeleton + App Router query state
TIER 2: none
SEAMS: static shell, streamed boundary, direct query, router.replace, no-tab page, mobile/desktop/tall viewport
BEHAVIOR UNIT: framework boundary — no new Effect state machine; query behavior stays in existing Next APIs
```

| Seam | Driven result |
|---|---|
| direct `?tab=properties` | Properties selected with no default-tab handoff |
| click Overview / Properties | selected panel and URL agree; unrelated `foo=keep` survives |
| direct `?theme=butter` | Butter selected server-side |
| theme selection | Stone selection updates both state and URL |
| no-tab component | `useAppShellMobile` title + Usage in scripts-blocked HTML; no fallback |
| PPR fallback accessibility | named `status` node in the AX tree; all Skeleton blocks `aria-hidden` |

No new owner or extension mechanism appears. The design treatment is already covered by Design Conventions’ approved **Loading (Skeleton style)** representation and Skeleton’s own “known dimensions” guidance; this is not an uncovered design decision.

**VERDICT: clear**

## Impact

At 390×844 and 1440×900, readers now see a named, responsive loading shape rather than the footer occupying the article. Direct Properties and Butter links land directly on their requested state rather than briefly showing Overview/Neutral.

At **1440×1280**, the fixed 900/1000px reserves end above the viewport bottom. A reader on a tall display or zoomed-out page sees the footer during loading and then sees it jump below the fold when content arrives: current-head CLS is **0.0487** on component routes and **0.0523–0.0561** on theme routes. This remains a large improvement over the exact base (**0.1492 / 0.0906–0.0956**) and stays in the “good” band, so it is a non-blocking precision/far-side finding.

**VERDICT: note — the zero-shift result is viewport-conditional**

## API

No package API, route pathname, docsite prop, export, default, or public type changes. No new surface ossifies.

**VERDICT: clear**

## Theming

No theme target, token, component variable, or override changes. New fallback paint uses the existing Skeleton target and semantic spacing/radius tokens. Responsive layout is StyleX media-query CSS.

**VERDICT: clear**

## Breaking

**BEHAVIOR:** Compared with Round 1, direct query state is again authoritative on the server/client; the one-frame Overview/Neutral handoff is removed. Compared with the exact PR base, behavior is preserved.
**API:** no — no public signature/export/default changes.
**VISUAL:** yes, intentionally — empty holes become responsive Skeleton states; Round 1’s full article first frame becomes a Skeleton for tabbed component pages.
**THEME:** no — existing targets and token resolution remain.

**VERDICT: clear**

## Performance & resources

**EFFECTS: zero added or changed in the current PR patch.** Relative to `3acbde9`, the revision removes the component/theme URL-sync Effects and their two `popstate` listeners. The existing theme carousel observer is byte-identical to the current base and outside this revalidation.

| Metric | Exact base `824a181` | Current `1bd9da7` | Delta |
|---|---:|---:|---:|
| DateInput route JS, gzip | 1,279,564B | 1,279,645B | **+81B** |
| Themes route JS, gzip | 1,080,081B | 1,080,162B | **+81B** |
| DateInput HTML, gzip | 274,080B | 274,637B | **+557B** |
| Themes HTML, gzip | 53,382B | 54,145B | **+763B** |

Themes remains request-dependent and `private, no-store`, matching the exact current base. Round 1’s static/shared-cache improvement is deliberately given up to keep the server-selected deep-link model; it is not a regression from main.

**VERDICT: clear**

## Visual evidence

```text
VISUAL CHECK: manual frames required
WHY: the replacement intentionally changes both loading surfaces; pr-visual skipped on this head.
```

### Empty shell → named mobile fallback

| Exact base | Current head |
|---|---|
| ![Component empty base](assets/pr-5548/r2-1bd9da7/base824__component__mobile__empty.png) | ![Component mobile fallback](assets/pr-5548/r2-1bd9da7/current__component__mobile__fallback.png) |
| ![Themes empty base](assets/pr-5548/r2-1bd9da7/base824__themes__mobile__empty.png) | ![Themes mobile fallback](assets/pr-5548/r2-1bd9da7/current__themes__mobile__fallback.png) |

### Responsive desktop fallback

| Exact base | Current head |
|---|---|
| ![Component desktop empty base](assets/pr-5548/r2-1bd9da7/base824__component__desktop__empty.png) | ![Component desktop fallback](assets/pr-5548/r2-1bd9da7/current__component__desktop__fallback.png) |
| ![Themes desktop empty base](assets/pr-5548/r2-1bd9da7/base824__themes__desktop__empty.png) | ![Themes desktop fallback](assets/pr-5548/r2-1bd9da7/current__themes__desktop__fallback.png) |

### Current fallback → requested loaded endpoint

| Fallback | Loaded endpoint |
|---|---|
| ![Component fallback](assets/pr-5548/r2-1bd9da7/current__component__mobile__fallback.png) | ![Properties loaded](assets/pr-5548/r2-1bd9da7/current__component__mobile__loaded.png) |
| ![Themes fallback](assets/pr-5548/r2-1bd9da7/current__themes__mobile__fallback.png) | ![Butter loaded](assets/pr-5548/r2-1bd9da7/current__themes__mobile__loaded.png) |

### Tall-viewport far side

| 1440×1280 fallback | Settled |
|---|---|
| ![Footer visible below component Skeleton](assets/pr-5548/r2-1bd9da7/current__component__tall1280__fallback.png) | ![Footer moved below settled article](assets/pr-5548/r2-1bd9da7/current__component__tall1280__loaded.png) |

**Sensor receipts.** Each PNG has a neighboring `.sensors.json` proving exact base/head SHA, route, Astryx theme, light mode, LTR, viewport/DPR/media, semantic state, geometry, reduced motion, settled fonts, and zero page errors. The decisive current fallback receipts also record the AX status name and footer geometry. [Machine-readable summary](assets/pr-5548/r2-1bd9da7/revalidation-summary.json) · [reproduction](assets/pr-5548/r2-1bd9da7/revalidation-probe.cjs).

Matched 1.5Mbps / 40ms / 6× CPU results:

| Viewport | Route | Base | Current |
|---|---|---:|---:|
| 390×844 | DateInput / Properties | 0.5889 | **0.0001** |
| 390×844 | Themes / Butter | 0.0003 / 0* | **0.0003 / 0** |
| 1440×900 | DateInput / Properties | 0.2121 | **0.0002** |
| 1440×900 | Themes / Butter | 0.1354 / 0.1380 | **0.0009 / 0.0036** |
| 1440×1200 | DateInput / Properties | 0.1591 | **0.0001** |
| 1440×1200 | Themes / Butter | 0.1016 / 0.1037 | **0.0008 / 0.0029** |
| 1440×1280 | DateInput / Properties | 0.1492 | **0.0487** |
| 1440×1280 | Themes / Butter | 0.0906 / 0.0956 | **0.0523 / 0.0561** |

`*` Chromium marked the mobile base theme replacement as recent-input in one run; its inclusive window was 0.3377. Current stays 0 either way.

**VERDICT: note — normal endpoints are stable; the fixed reserve leaves a measurable tall-viewport footer jump**

## A11y & i18n

The fallback region exposes one named `status` (“Loading component documentation” / “Loading theme explorer”) in Chromium’s AX tree; each decorative Skeleton is `aria-hidden`. Reduced motion removes all Skeleton animations in the captured accessibility path. The loaded status disappears when the real content arrives. This uses Design Conventions’ approved “Loading (Skeleton style)” representation: “a skeleton placeholder stands in for content not yet arrived; dimensions stay stable.”

No string catalog, focus, keyboard, role of existing interactive content, direction, or locale behavior changes. Direct query state and component interactions were driven with zero page errors.

**VERDICT: clear**

## Tests and affected checks

- Step-0 current-patch safety: clean.
- `static-shell.test.ts`: **3/3 passed**.
- docsite typecheck: passed.
- focused ESLint on all four files: passed.
- workspace package build: passed.
- exact current-head docsite production build: passed; DateInput and Themes remain partial prerender routes with named static fallbacks.
- exact current-base docsite production build: passed with the same canary target.
- current-head CI: build, lint, test, docsite-test, dependency and scope checks green; visual/a11y/RTL skipped by path filter.
- direct component/theme queries, component URL preservation and clicks, theme selection, no-tab static output, and three fresh hydration runs passed.
- `SiteFooter` source is byte-identical to Round 1; its changed Section-padding dependency was remeasured at the exact deployed current head: 1180×233 with the same desktop tracks, and 390×365 with the same 320px mobile link measure. Metadata builder, component route metadata, and root layout remain byte-identical; those checks were not repeated.

## Judgement

| Slot | Verdict |
|---|---|
| Problem | clear — harmful friction demonstrated |
| Solution | clear — medium burden, proportionate |
| Architecture | clear — framework-owned query boundary; no Effect state machine |
| Impact | note — tall-viewport residual shift |
| API | clear |
| Theming | clear |
| Breaking | clear — intended loading-state change |
| Performance | clear — +81B gzip JS, no new Effects |
| Visual | note — 0.049–0.056 CLS at 1440×1280 |
| A11y & i18n | clear |

**GOAL: partly met.** Normal mobile, desktop, and 1200px-tall endpoints are effectively zero; at 1280px high, the fixed reserve exposes the footer and leaves 0.049–0.056 CLS.

**DISPOSITION:** tall-viewport shift → non-blocking on this internal-owner PR. It remains in the good CLS band and improves the exact base by roughly 46–67%; the public review names it rather than repeating “0”.

**ADVICE: bounded direction.** Design Conventions defines Skeleton loading as “a skeleton placeholder stands in for content not yet arrived; dimensions stay stable.” Either scope the body’s zero claim to its measured viewport or size the reserve from the viewport so the footer starts below the fold. Acceptance: the tall-viewport row no longer exposes/moves the footer.

**AUTHOR CAN PROCEED: yes at the reviewed head.** `1bd9da727745cf014cfd44df19b81f081dcc39bc` fixes the harmful normal-viewport regression; the remaining objective defect is a non-blocking far-side case with clear acceptance criteria. No verdict is applied to the later `6bfd9a8a67c3361878e73033f400bffea4ef450d`.

**WORST OUTCOME:** “A reader on a tall display sees the footer during loading and then sees it jump below the fold when the panel hydrates.” → note/approve, because the page remains usable, CLS remains in the good band, and the exact base is materially worse.

**JUDGEMENT NEEDED: none.** Skeleton loading is an existing approved representation in Design Conventions. The prior design-owner approval does not cover this head, but no new design concept remains for a human to choose.

### Verdict — approve with one non-blocking inline

1. **[not blocking]** fixed fallback heights stop before a tall viewport does
   → a reader at 1440×1280 sees the footer flash and move on hydration (CLS 0.0487–0.0561) · `ComponentDetailClient.tsx:72`, `themes/page.tsx:52`

## Exact public review text

> Thanks, this is much cleaner. The PPR skeletons preserve native deep links and keep normal mobile/desktop loads stable. One tall-viewport nit inline.
>
> [Full review](https://github.com/cixzhang/astryx/wiki/Review-5548)
>
> [Reviewed by Robohands]

### Inline

`apps/docsite/src/components/component-detail/ComponentDetailClient.tsx:72` — Readers with tall CSS viewports can see the footer jump on hydration (0–0.061 CLS); could this reserve track viewport height?

## Critic disposition

Pass 1 correctly identified the fixed-height far side and invalid prior premises, but proposed a design hold. Pass 2 withdrew that hold because Design Conventions already owns the Skeleton loading representation. It required durable embedded pixels, probabilistic tall-viewport wording, a citation for stable dimensions, the tall outcome in WORST OUTCOME, and current-head footer remeasurement; all are incorporated here. Final critic disposition: **PASS — approve with one non-blocking inline**.

## Time

```text
TIME  revalidation 58m
  setup        9m   fresh metadata/wiki, replacement-patch isolation, exact worktree
  reading     10m   current rules, current patch, base evolution, source
  measuring   29m   12 frames, 32 CLS runs, AX, interactions, bundles, two builds
  writing     10m   Round 2 correction + critic reconciliation
  waste        8m   two readiness selectors assumed visible desktop theme options
```

## What I could not verify

- The body’s historical `0.2281` / `0.2061` numbers remain under-specified by viewport and cache state; the exact current base/head comparison above replaces them for this round.
- No second browser engine was run; the changed mechanism is Next PPR plus CSS/DOM geometry, not an engine-specific API.
