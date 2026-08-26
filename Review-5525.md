# Review #5525 — CLI theme config resolution

**Versions:** Review Loop 1.0.0 · Component Audit Rubric 1.10  
**Verdict:** request changes

### PR
[#5525](https://github.com/facebook/astryx/pull/5525) fix(cli): astryx.theme takes npm package names only by bhamodi  (bucket: contributor)

### HEAD REVIEWED
68f02280f973a1a8f65cb41dded728cef22fcb26   <- every claim below was verified at this commit

### VERSIONS
LOOP VERSION: 1.0.0
AUDIT RUBRIC: 1.10

### PROBLEM
A builder following the official Theming Infrastructure guide can set `"astryx": {"theme": "./src/theme.ts"}` so `astryx component` shows that local theme's custom variants. Published `@astryxdesign/cli@0.5.0` loads that file. This head rejects the documented value, silently drops the custom variants from stdout, and exits 0 after a warning; `astryx doctor` can simultaneously report the same field as correctly wired.

The security problem motivating the PR is real but broader: a checkout-controlled package name still executes when the CLI is installed locally. The package-name-only rule removes one route while leaving the same execution class live.

VERDICT: BLOCKS — a documented, released configuration stops working and the stated trust boundary remains open through package resolution

### SOLUTION
The resolver labels its input as either operator-provided (`ASTRYX_THEME`) or checkout-provided (`package.json`). Operator input keeps every existing path and package form. Checkout input must match a local npm-name regex; rejected values warn and behave as no theme, while accepted names follow the existing package-resolution branches.

SOLUTION  (1 runtime decision · ~8 runtime statements of 43 added lines in the resolver; 120 additions across the PR)
1. Narrow `package.json#astryx.theme` from file paths/package specifiers to bare or scoped package names. Tests and the changeset evidence that decision; docblock and formatting edits are not separate runtime decisions.

The decision traces to the stated untrusted-checkout problem, but it does not close that problem: installed package names still execute. It also changes a documented released contract without updating its source-of-truth documentation or release category.

VERDICT: BLOCKS — the field-level grammar is a partial trust fix that breaks the documented path contract

### ARCHITECTURE
OWNER: theme selection belongs to `resolveTheme`; the execute-project-code trust boundary belongs to the shared CLI module-loading policy.
TIER 1: CLI foundation/module loading; no component-system owner applies.
TIER 2: none.
SEAMS: `package.json` vs `ASTRYX_THEME`; text vs `--json`; local vs external CLI install; package resolution; `astryx doctor`.
BEHAVIOR UNIT: pure resolver helper — focused tests are appropriate, but trust policy duplicated here does not cover the package loader or the sibling project-code loaders.

The exact same installed-package probe writes its marker before and after this PR. [#5531](https://github.com/facebook/astryx/pull/5531) is already attempting the cross-cutting gate in the shared loader, though its current head still misses direct imports. The bounded direction is one complete opt-in project-code gate, with this resolver participating, while preserving default documented behavior.

VERDICT: BLOCKS — security policy is placed on one config field instead of the execution boundary

### IMPACT
Builders using the documented local custom-theme setup lose their custom variant annotations from text `astryx component` output after upgrading. In a real pnpm install, `file-variant*` appeared under published 0.5.0 and disappeared on this head; the process still exited 0 and `doctor` still said the field was wired when an official theme package was installed.

Builders using bare/scoped package names keep working: `probe-theme-pkg`, `@probe/theme`, `neutral`, and `@astryxdesign/theme-neutral` all loaded in the installed-like matrix. Repo-local compatibility search found 0 committed `package.json` files using this field, but the public guide has prescribed the path form since June 2026.

VERDICT: BLOCKS — the upgrade breaks the documented custom-theme workflow and gives contradictory diagnostics

### API
Real documented call site:

```json
{
  "astryx": {"theme": "./src/theme.ts"}
}
```

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `~` | `package.json#astryx.theme: string` narrows from file/package specifiers to bare or scoped package names | yes — consumed by published CLI 0.5.0 | existing theme-source selection beside `ASTRYX_THEME` | yes — official Theming Infrastructure guide documents `./src/theme.ts` | breaking; BLOCKS |

Ossification: no new surface is added, but existing released surface is narrowed. The old path form shipped in 0.5.0 and was introduced as an explicit resolver strategy in [#790](https://github.com/facebook/astryx/pull/790). The PR's `[fix]`/patch changeset does not match the repo's rule that a changed meaning on published surface is `[breaking]`/minor; preserving the path form avoids that migration entirely.

VERDICT: BLOCKS — released config meaning changes without the breaking category, synchronized docs, or a coherent migration

### THEMING
No component theme targets, tokens, CSS, or runtime app theming change. This changes only how the CLI discovers a theme object for custom-variant documentation.

VERDICT: clear — no theme surface is added or removed

### BREAKING
- **API/config:** yes — the documented `./src/theme.ts` value is rejected.
- **Visual:** no — no rendered component or DOM changes.
- **Theme:** yes, in CLI introspection only — custom theme variants disappear from text component docs.
- **Behavior:** yes — a previously loaded file now warns, returns no theme, and exits 0; `--json` is unchanged because it returns before `resolveTheme` on both revisions.

This is reachable in the current published package: npm reports `@astryxdesign/cli@0.5.0` as latest, its tarball contains path loading, and the official guide tells builders to use the path form.

VERDICT: BLOCKS — documented released behavior is removed under a patch changeset

### PERFORMANCE & RESOURCES
Effects: zero. No subscriptions, listeners, observers, layout reads, dependency, or bundle-bearing import is added. The only new work is one module-level regex and one string test per text-mode `component` invocation; no work scales with user-controlled N.

No performance measurement was needed because the blocking findings are contract and architecture defects, not a claimed degradation.

VERDICT: clear — no meaningful performance or resource regression

### VISUAL EVIDENCE
No frames: this is a Node CLI resolver. The diff contains no JSX, CSS, StyleX, DOM, geometry, or color; visual/a11y/RTL CI jobs correctly skipped on this head.

VERDICT: clear — nothing renderable changed

### A11Y & I18N
No rendered or assistive-technology surface is reachable. The one new terminal warning is raw English, matching the CLI's existing uncatalogued terminal-output convention, and it names both the invalid value and the migration knob.

Platform forms were exercised as literal CLI inputs: POSIX relative/absolute, Windows relative/drive/UNC, `file:` URL, package subpath, bare package, scoped package, and the `neutral` shorthand. All path-shaped package values were rejected on this head; package names still loaded.

VERDICT: clear — no accessibility or localization regression found

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | BLOCKS — documented configuration is removed; package execution remains |
| SOLUTION | BLOCKS — partial trust fix breaks the public contract |
| ARCHITECTURE | BLOCKS — policy is below the shared execution boundary |
| IMPACT | BLOCKS — documented custom variants disappear while doctor reports wired |
| API | BLOCKS — released config meaning changes under a patch |
| THEMING | clear |
| BREAKING | BLOCKS — config/theme-tool behavior |
| PERFORMANCE | clear |
| VISUAL EVIDENCE | clear |
| A11Y & I18N | clear |

GOAL: partly met — path-shaped `package.json` values stopped executing in every probed form, but a package named by the same checkout still executed before and after.

DISPOSITION:
- documented `./src/theme.ts` stops loading and its custom variant disappears → blocks now; confirmed by the official guide plus published-0.5.0/head CLI runs
- `doctor` reports the rejected field as wired → blocks with the contract change; confirmed by the independent `doctor` and `component` invocations
- valid package names still execute checkout-selected code → blocks this as the trust-boundary solution; confirmed in both extracted and real pnpm-installed layouts
- regex differs from npm's validator on legacy/special/over-214 names → omitted from the public review; no demonstrated theme consumer and no additional user harm beyond resolution failure

ADVICE: bounded direction — preserve default file-path support and finish one explicit project-code gate at the shared execution boundary, including `resolveTheme`. Acceptance: the documented path still prints `file-variant*` by default; with the gate enabled, neither path nor package markers execute and diagnostics agree.

WORST OUTCOME: “a builder following the official theme config loses custom variants while `astryx doctor` says the field is wired” → request changes.

The existing cixzhang comment correctly identified that package names still execute, but it concluded there was no defect in this diff and said every `astryx component` reads the field. This pass reverses the first conclusion because it found the documented/released path contract; it narrows the second because `component --json` returns before `resolveTheme` and never executes the configured theme on either revision.

JUDGEMENT NEEDED: none — the public contract, false diagnostic, and incomplete trust boundary are reproducible defects rather than an API taste call.

request changes

1. [BLOCKS] the documented local-theme config is removed under a patch
   → a builder following the guide loses custom variants while `doctor` reports the field wired
   · `packages/cli/clients/cli/lib/resolve-theme.mjs:139` — `if (!fromEnv && !PACKAGE_NAME.test(specifier)) {`
   confirmed independently by the public guide and before/after installed CLI probes

2. [BLOCKS] package names still execute code selected by the checkout
   → the untrusted-checkout workflow remains executable under the new accepted grammar
   · `packages/cli/clients/cli/lib/resolve-theme.mjs:167` — ``mod = tryLoadModule(`@astryxdesign/theme-${specifier}`, cwd);``
   confirmed independently by source resolution and marker-writing package probes in two install layouts

### REVIEW
Thanks — I need to correct my earlier comment. I missed that the public [theme guide](https://github.com/facebook/astryx/wiki/Theming-Infrastructure#cli-theme-config) explicitly tells builders to use `"astryx": {"theme":"./src/theme.ts"}`. I ran that exact setup against published 0.5.0 and this head: 0.5.0 prints the custom variant; this head drops it and warns, while `astryx doctor` still reports the field as wired when an official theme package is installed.

The field-level check also leaves the trust problem open: a locally installed package named by the checkout executes before and after. Ideally keep documented path support here and make [#5531](https://github.com/facebook/astryx/pull/5531)'s shared opt-in gate cover this resolver too. Could we take that direction—or talk it through in [Discord](https://discord.com/invite/XnsUcFykEP)?

MERGE: hold(documented config break; trust boundary remains incomplete)

### INLINE
- `.changeset/cli-theme-package-names-only.md:2` — This removes a documented config value, so `patch` understates the migration.
- `packages/cli/clients/cli/lib/resolve-theme.mjs:139` — The public theme guide still configures `./src/theme.ts`; this guard rejects its exact example.

### EVIDENCE I DID NOT SPEND
- `component --json` never calls `resolveTheme` on either revision; the PR body's “every invocation” claim is broader than runtime.
- Repo search found 0 committed `package.json` instances of `astryx.theme`; this limits in-repo impact but does not erase the shipped documented contract.
- The regex admits names npm rejects for new publication (`foo~bar`, 215 characters) and rejects some legacy package names; no Astryx theme consumer was found in those cases.
