# Measurement harness

How to get evidence about `facebook/astryx` in a browser without spending an
hour on scaffolding.

> **Why this page exists.** A three-line CSS fix took ~50 minutes of wall clock,
> and ~36 of those were spent before the fix was even written. None of it was
> the change. It was worktrees, installs, Storybook builds, and writing a
> Playwright probe from scratch — again. At the time of writing there are **29
> one-off probe scripts and 34 screenshot directories** lying around from
> previous runs, each of which re-implemented the same four things.

---

## The four costs, and what removes each

| Cost | Removed by |
|---|---|
| `pnpm install` per worktree (~2.5 min each) | one warm baseline checkout, shared |
| a Storybook build between every measurement | `storybook dev` — it reads source, so there is nothing to rebuild |
| writing a Playwright probe from scratch | `~/astryx/probe-kit/lib.cjs` |
| running the a11y audit locally, twice | don't — CI does it, scoped, against a baseline |

---

## One warm baseline, not a copy per task

Keep **one** checkout at `origin/main` that is always installed, always built,
and always serving a static Storybook on a fixed port. That is the BEFORE for
every comparison anyone needs to make.

For a new change: warm baseline is BEFORE, your worktree is AFTER. **Two
checkouts, not three.**

The third checkout is the one that always sneaks in: a private copy of `main`,
cut to be an audit base or a "before" build. It is the same commit as the warm
one and it costs a full install plus two builds. Don't.

For a fix **on top of an existing PR branch**, "before" is that branch's head
rather than `main` — but still don't cut a third checkout. **Measure before you
edit, in the same worktree:** cut it, install, build, take the before numbers,
then make the change and take the after numbers. One install, one extra build.

---

## Storybook resolves source, so stop rebuilding

`.storybook/main.ts` aliases the workspace packages straight to their source —
`@astryxdesign/core` → `packages/core/src`, and the same for `lab`, `charts`,
`richtext` and the themes. There is a test (`main.test.ts`) guarding that
invariant precisely so dev-mode resolution never falls back to the built export.
The StyleX plugin has its own alias block beside it.

So under `storybook dev`:

- **no package build is needed** — Vite compiles from source
- **no Storybook build is needed between measurement rounds** — edit the
  component, HMR reloads, re-run the probe

That is the single biggest saving available, because measurement is never
one-shot. A review finding changes the code and every number has to be taken
again; with a dev server that is free, and with `storybook build` it is another
full cycle.

**Wait for HMR to settle, not for the port to answer.** `networkidle` lies here:
the server responds while the previous render is still on screen, so a probe can
read stale DOM and report a pass for the wrong build. Assert on something the
change makes true.

---

## The probe kit

`~/astryx/probe-kit/lib.cjs` carries the preamble every probe was rewriting:
locating Playwright, opening a story, waiting for it to be real, and printing a
labelled row.

```js
const {openStory, eachEngine, row} = require(
  process.env.HOME + '/astryx/probe-kit/lib.cjs',
);

const results = await eachEngine(['chromium'], async engine => {
  const {browser, page} = await openStory(engine, 'core-tablist--overflow', {
    port: 6006,
    ready: () => document.querySelector('nav[aria-label]') != null,
  });
  const box = await page.evaluate(() => {
    const host = document.querySelector('#host');
    return `${host.scrollWidth}/${host.clientWidth}`;
  });
  await browser.close();
  return box;
});
row('after', results);
```

`openStory` takes `{port, viewport, ready, rtl}`. `ready` is the important one —
it is the HMR guard above, and skipping it is how a probe silently measures the
previous build.

---

## Scope the evidence to the claim

The 50-minute run asked for Chromium **and** WebKit, an eight-configuration
matrix, a nested-component re-check, a full 1766-story a11y sweep on both sides,
and screenshots — to prove a change whose entire claim was two numbers from one
scrolling ancestor.

Ask for the measurement that settles the question, plus a regression check on
whatever the change could plausibly break. Not everything that could be
measured.

- **A second engine** is warranted when the fix depends on engine behaviour —
  `overflow-clip-margin` genuinely did. It is not warranted for a padding.
- **A matrix** is warranted when the change interacts with variants, schemes or
  direction. One well-chosen pair beats eight taken reflexively.
- **Screenshots** are required for anything visual, but before/after of the
  thing that changed, not a gallery.

---

## Never run the a11y audit locally

CI's `pr-a11y` job runs on every PR that touches components. It reuses the
Storybook artifact the build job already produced, scopes the audit to the
components the PR changed, and **fails on violations not present in the
checked-in baseline** (`.github/a11y-baseline.json`).

Two consequences:

**Only the AFTER matters.** The baseline *is* the before — a committed, already
reviewed record of the prior state. Running the audit against the parent commit
to produce a "before" number re-derives something the repository already knows.
The two-sided local sweep in the run above produced `145 → 144`; `pr-a11y` would
have said "0 new" without a single local build.

**Push first, then review while CI works.** A draft PR costs nothing to push.
Push, let `pr-a11y`, `pr-rtl`, `test` and `build` run on GitHub's runners, and
do the review pass locally in that window. Read the results at the end. Don't
serialise build → review → push.

Run the audit script by hand only when CI cannot answer the question — auditing
a component the PR did not touch, for instance, since `pr-a11y` is scoped to
changed components. There is also a scheduled workflow that does the full
unfiltered sweep, so even that is usually covered.

---

## Don't run three builders on one laptop

Storybook builds are the long pole and they compete for the same cores. Two
implementation agents at once is the ceiling, and if both are measuring, make it
one.
