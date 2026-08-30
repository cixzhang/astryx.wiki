# Review 5696

### PR
#5696 fix(ci): preserve visual reports during preview deploy by cixzhang  (bucket: the maintainer)

### HEAD REVIEWED
5e31be6cbd4f73e80cb3fd39dba31b7ed3d8b377

### VERSIONS
LOOP VERSION: 1.9.1
AUDIT RUBRIC: 1.15.1

### LANE
LANE: full
WHY: one small runtime decision and no public/rendered surface, but this is a write-credential trust boundary fed by PR-controlled static artifacts, and the stated ownership guarantee needs deletion, copy, retry, and identity checks.
PRIOR REVIEW: checked; no human or Copilot review exists at this head, only automated preview/report comments.

### PROBLEM
WHY 1: A successful visual report can become unavailable after a later preview deploy replaces the PR directory that contains it.
WHY 2: A maintainer reviewing or accepting changed pixels then loses the exact evidence behind the status.
WHY 3: Without durable exact-head evidence, visual review cannot be audited or safely relied on for release decisions.

USER-FACING PROBLEM: A maintainer revisiting a PR after a retry or redeploy can lose the trusted pixels they need to judge that PR.
PROBLEM SEVERITY: broken task — the evidence link can stop resolving, so the review cannot be completed from its recorded proof.
NEW FEATURE CASE: not a new feature.
EARLY STOP: clear — the failure and affected maintainer are demonstrated.

VERDICT: clear

### SOLUTION
A preview deploy owns the PR's Storybook and Sandbox files, while the visual publisher owns the sibling evidence directory. The change leaves that directory in place while clearing the old preview, then copies the new preview files. That solves deletion but does not yet stop preview input from writing back into the reserved directory.

SOLUTION (1 decision · 6 runtime lines of 16 added lines)
1. Preserve `pr/<number>/visual/` while replacing the rest of that PR's preview tree — serves the stated evidence-loss problem.

BURDEN: low — one local helper, no state, Effects, listeners, schemas, dependencies, or workflow changes; one focused fixture assertion.
BURDEN MATCH: proportionate — subtree ownership belongs in the shared publisher that performs the replacement.

VERDICT: BLOCKS — deletion respects the boundary, but the following copy can still cross it.

### ARCHITECTURE
OWNER: the shared gh-pages publisher owns subtree mutation; the immutable visual publisher owns `pr/<number>/visual/` bytes.
TIER 1: the shared publication queue and immutable-path publisher are reused.
TIER 2: none.
SEAMS: automatic preview deploy, manual redeploy, immutable evidence publish, push retry, cleanup, compaction, and stable-site publication.
BEHAVIOR UNIT: inline helper — the boundary is small and directly exercised through `publishPrPreview` against a real bare Git remote.
COMPLEXITY BUDGET: 1 runtime decision, 1 owner, 0 new durable representations, 0 new modules, 0 new workflows.
ACTUAL BURDEN: 2 changed files; 6 runtime lines; 0 new owners/modules/schemas/workflows; 1 added fixture assertion in a 25-test publisher suite.
BURDEN TREND: first reviewed head → current head: flat; this is the first review of the only head.
RESET TRIGGER: not triggered — one ownership defect, and contraction is derivable.

| domain fact | one authoritative writable source | generated / immutable projections | other writable copies |
|---|---|---|---|
| same-PR visual evidence bytes | immutable evidence publisher at `pr/<number>/visual/<head>/<run>/<attempt>` | PR comment links and acceptance records identify those immutable bytes | **BLOCKS:** `copyContents(storybookDir, destination)` can write the same reserved path from the PR-controlled preview artifact |

| seam | driven result |
|---|---|
| ordinary preview replacement | passes: stale preview files are removed and existing same-PR evidence remains |
| rejected push followed by fresh retry | passes: a concurrently published newer same-PR evidence file survives the retry |
| identical redeploy | passes: second publish is a no-op and evidence remains |
| other PR subtree | passes: another PR's evidence is unchanged |
| preview artifact containing top-level `visual/` | **fails:** artifact bytes overwrite newer trusted evidence bytes |
| open/closed cleanup | passes in the focused suite: open PR evidence remains; a closed PR subtree is removed |

The deletion and copy phases must enforce the same ownership boundary. The exact-head implementation has one source for visual evidence in intent but two writers in behavior.

VERDICT: BLOCKS — the preview artifact remains a second writer for the immutable evidence namespace.

### IMPACT
Normal current Storybook output contains no top-level `visual/`, so the common deploy now preserves evidence. But the artifact is produced from PR-controlled content; any top-level `visual/` entry can replace the evidence a maintainer is trying to inspect. All other PRs remain isolated by the validated numeric `pr/<number>` destination.
NEW FEATURE IMPACT: not a new feature.

VERDICT: BLOCKS — the stated all-evidence guarantee is not fail-closed at the untrusted artifact boundary.

### API
No public package API changes. The internal publisher contract changes one ownership rule: preview replacement may mutate `pr/<number>/` except its reserved `visual/` child.

| | change | public? | class | doc'd? | verdict |
|---|---|---|---|---|---|
| `~` | preview replacement preserves the `visual` child | internal CI contract | sibling-owned subtree boundary | covered by focused test | finding — copy does not enforce the same boundary |

OSSIFICATION: local helper only; no exported surface. The existing immutable-path publisher and shared queue are the class, and the cost of getting the boundary wrong is mutable evidence behind a supposedly immutable URL.

VERDICT: note — no public API; the internal ownership defect is carried by ARCHITECTURE.

### THEMING
No styles, tokens, targets, variables, or rendered component contracts changed; exact-diff style grep returned zero.

VERDICT: clear

### BREAKING
BEHAVIOR: intended preview behavior changes from deleting all PR content to preserving visual evidence; the normal path works, but a colliding source entry still changes evidence bytes.
API: no public API or consumer call-site change.
VISUAL: no rendered component pixels, DOM, geometry, or color change.
THEME: no theme surface change.

VERDICT: BLOCKS — the changed behavior does not hold for every accepted source tree.

### PERFORMANCE & RESOURCES
EFFECTS: zero.

| Effect + deps | external system | why render/handler cannot do it | measured render cost | lifetime + cleanup | focused test |
|---|---|---|---|---|---|
| none | n/a | n/a | no render path | no listeners/resources | publisher suite |

RENDER: no React/render path.
LISTENERS/OBSERVERS: none.
LAYOUT: none.
BUNDLE: no dependency or shipped package change.
The replacement adds one directory listing and preserves the existing per-entry deletion shape; no reachable performance degradation was found.

VERDICT: clear

### VISUAL EVIDENCE
VISUAL CHECK: not applicable
WHY: both changed files are a filesystem publisher and its Node test; no styles, DOM, component output, or user-facing pixels change. The acceptance evidence is exact byte content in isolated Git repositories, not screenshots.

VERDICT: clear

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
Exact-diff accessibility/i18n grep returned zero. No roles, ARIA, strings, locale, direction, focus, or interaction surface changed; exact-head `pr-a11y`, `pr-rtl`, and stable visual jobs correctly skipped because no component changed.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — copy can cross the reserved boundary |
| ARCHITECTURE | BLOCKS — preview remains a second writer of evidence |
| IMPACT | BLOCKS — trusted evidence bytes remain replaceable |
| API | note — internal contract only |
| THEMING | clear |
| BREAKING | BLOCKS — behavior is incomplete for accepted source trees |
| PERFORMANCE | clear |
| VISUAL | clear — not applicable |
| A11Y & I18N | clear |

GOAL: not met — the normal and retry paths preserve same-PR evidence, but an accepted Storybook source tree containing `visual/evidence.json` replaced seeded newer evidence with its own bytes.
DISPOSITION: preview-source collision → blocks now.
ADVICE: bounded outcome criteria — a preview deploy must be unable to write any entry under `pr/<number>/visual/`, and a regression must exercise a colliding source entry as well as deletion/retry preservation.
AUTHOR CAN PROCEED: yes — ownership and verification criteria are settled; implementation HOW remains with the author.
WORST OUTCOME: “A PR-controlled preview artifact can replace the trusted visual evidence a maintainer is trying to review.” → request changes.

JUDGEMENT NEEDED: none — this is enforcement of the existing subtree ownership contract.

request changes

1. [BLOCKS] preview copy can write the sibling-owned `visual/` subtree
   → a maintainer can follow a successful visual report and receive preview-artifact bytes instead of the trusted evidence · `.github/scripts/lib/gh-pages-publisher.mjs:1547-1590`

### REVIEW
Semantic verdict: request changes

Thanks—this fixes the deletion path, but a later preview deploy can still replace the trusted visual evidence a maintainer is trying to review. [`replacePreviewContents()` skips `visual`, then `copyContents(storybookDir, destination)` accepts it again](https://github.com/facebook/astryx/blob/5e31be6cbd4f73e80cb3fd39dba31b7ed3d8b377/.github/scripts/lib/gh-pages-publisher.mjs#L1544-L1590); my exact-head probe changed seeded “newer trusted evidence” to PR-controlled artifact bytes. Please make `pr/<number>/visual/` write-protected for both removal and copy, and add that collision as a regression. Retry, idempotency, other-PR, and cleanup paths otherwise held.

[Reviewed by Robohands]

### INLINE (0–3, only when genuinely line-anchored)
None.

### EVIDENCE I DID NOT SPEND
- Exact-head focused publisher suite: 25/25 pass. Its new assertion turns red against the parent deletion behavior; a separate reserved-source collision probe stays red at the reviewed head.
- A rejected-push control preserved three same-PR evidence trees, including newer bytes added by the competing writer; the identical redeploy was a no-op and another PR remained unchanged. Automatic deploy also validates PR number, full head SHA, head repo id/ref, run id, and artifact hash before publish.
- Syntax, Prettier, repository-defined strict ESLint, filtered actionlint, `check:repo`, and diff-check pass. Exact-head CI passes 626 files / 13,117 tests; build, Storybook, Sandbox, docsite, lint, and required statuses are green.

### TIME
TIME total 25m
  setup      8m  fresh worktree, current rules/wiki, untrusted-script inspection, dependency seed; warm main not needed
  reading    5m  diff, full publisher/test, callers, ownership, history, prior feedback
  measuring  6m  focused suite, deletion mutant, collision probe, retry/idempotency control, repository checks
  writing    6m  draft, two critic passes, wiki and GitHub delivery
  waste      2m  unfiltered actionlint and forced no-ignore ESLint only reproduced repository baseline/config exclusions

### WHAT I COULD NOT VERIFY
- No live gh-pages mutation was performed; publisher behavior was exercised against isolated bare Git remotes.

## What changed before posting
The critic rewrite added the prior-review check, a warm opening, and an exact-head code link. The second pass made no further changes; the REVIEW block was posted verbatim.
