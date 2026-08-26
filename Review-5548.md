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
