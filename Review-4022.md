# Review 4022 — emphasized-border contrast in the base theme

[Pull request](https://github.com/facebook/astryx/pull/4022) · [exact head](https://github.com/facebook/astryx/pull/4022/commits/c469e449dc60af29143ec0798e05dd15b02b03f0)

### PR
#4022 fix: WCAG 2.1 AA contrast failures in core color tokens (#3654) by gonzoblasco  (bucket: contributor)

### HEAD REVIEWED
c469e449dc60af29143ec0798e05dd15b02b03f0

### VERSIONS
LOOP VERSION: 1.6.0
AUDIT RUBRIC: 1.13

### LANE
LANE: full
WHY: The fork PR adds two executable scripts, changes an existing theme token across many visible consumers, and has a prior changes-requested review.

### PROBLEM
WHY 1: The base theme's emphasized border is below the 3:1 non-text contrast minimum against its standard light and dark surfaces.
WHY 2: People with low vision can miss active field and indicator boundaries that rely on this token.
WHY 3: A base design-system token repeats that perception cost across every default-theme product using those boundaries.
USER-FACING PROBLEM: A person using a default-theme form can have trouble perceiving active control boundaries because the emphasized border blends into its surface.
PROBLEM SEVERITY: harmful friction — the boundary is present, but its contrast is below the system's WCAG 1.4.11 contract.

VERDICT: clear

### SOLUTION
The base theme replaces the emphasized border's light and dark neutral values with a darker light value and lighter dark value. Components continue to consume the same semantic token, so ownership and override behavior do not change. The PR also adds two standalone analysis programs that are not required to ship or verify the focused token correction.

SOLUTION (2 decisions · 1 shipped-token line plus 317 standalone script lines of 319 changed lines)
1. Change the base theme's emphasized-border pair from `#CCD3DB/#494D53` to `#898D93/#6E7276` — serves the contrast problem.
2. Add `scripts/audit-contrast.mjs` and `scripts/find-compliant-colors.mjs` for one-off analysis — unnecessary to the focused source change and must be removed.

BURDEN: medium — the shipped fix is one value pair, but the PR also adds 317 lines of standalone executable maintenance.
BURDEN MATCH: disproportionate — the two programs are unnecessary for the focused token correction.

VERDICT: BLOCKS — remove exactly the two added script files.

### ARCHITECTURE
OWNER: the base theme's semantic color-token layer.
TIER 1: the existing `colorDefaults` and generated-theme contrast contract; no new system.
TIER 2: none.
SEAMS: default-theme consumers of `--color-border-emphasized`; explicit custom-theme overrides retain their own values.
BEHAVIOR UNIT: n/a — no runtime behavior or state machine changes.

Static source search finds the existing token in fields, indicators, dividers, calendar marks, resizable handles, and other boundaries; the key and cascade remain unchanged.

VERDICT: clear

### IMPACT
Default-theme users get stronger emphasized borders across the existing consumers of this shared token. Explicit theme overrides are unchanged. Removing the scripts changes no shipped runtime behavior.

VERDICT: note — the source delta intentionally recolors a broad set of default-theme boundaries; rendered pixels were not inspected under the mandatory safety stop.

### API
No API change.

OSSIFICATION: no prop, export, theme target, token key, or accepted value is added; an existing base-token value changes in place.

VERDICT: clear

### THEMING
`~ --color-border-emphasized`: `light-dark(#CCD3DB, #494D53)` → `light-dark(#898D93, #6E7276)` in the base theme. No target or variable is added or removed. Existing custom themes that explicitly override this token remain unchanged.

Using the landed WCAG formula and exact base surfaces, the light value is 3.02:1 against body and 3.34:1 against surface/card/popover; the dark value is 3.00:1 against popover, 3.39:1 against surface, and 3.89:1 against body. The old worst cases were 1.37:1 and 1.71:1. This meets the public rule that UI foreground/background pairs reach 3:1 in both modes.

VERDICT: clear

### BREAKING
BEHAVIOR: no — no state, default, conditional, or event path changes.
API: no — the token key and all public types remain unchanged.
VISUAL: yes, intended — the existing emphasized border becomes darker in light mode and lighter in dark mode across default-theme consumers.
THEME: no compatibility break — existing token references and explicit custom-theme overrides still resolve.

VERDICT: note — the visual change is the stated fix; manual rendered evidence is unavailable because the fork's executable additions triggered the mandatory safety stop.

### PERFORMANCE & RESOURCES
EFFECTS: zero.
RENDER: no new render work.
LISTENERS/OBSERVERS: none.
LAYOUT: no geometry or layout code changes.
BUNDLE: no dependency or imported runtime module change; the two standalone scripts are not referenced by shipped source.

VERDICT: clear

### VISUAL EVIDENCE
VISUAL CHECK: manual frames required
WHY: This is an intended shared-token color change across many visible endpoints. Static contrast evidence establishes the ratio, but a visual gate cannot substitute for manual frames on an intended pixel change. The untrusted fork added executable scripts, so the mandatory safety stop prohibited checkout, server, browser, and screenshot work.

VERDICT: not looked at — no browser or rendered frames were permitted.

### REMEDY SEARCH
REMEDY SEARCH: not triggered — no proven visual defect

### A11Y & I18N
Static accessibility contract: the changed pair meets the landed 3:1 non-text threshold against all base body/surface/card/popover backgrounds in light and dark. No strings, locale behavior, direction, semantics, focus, or ARIA are changed. Rendered contrast and component states were not driven because the mandatory safety stop prohibited browser work.

VERDICT: not looked at — static contrast math is supportive, but rendered endpoints were not measured.

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | BLOCKS — two unnecessary scripts |
| ARCHITECTURE | clear |
| IMPACT | note — broad intended recolor; no rendered inspection |
| API | clear |
| THEMING | clear |
| BREAKING | note — intended visual change |
| PERFORMANCE | clear |
| VISUAL | not looked at — mandatory safety stop |
| A11Y & I18N | not looked at — mandatory safety stop |

GOAL: met statically — the exact new pair reaches at least 3:1 against every base body/surface/card/popover background in both modes.
DISPOSITION: the two unnecessary executable additions → blocks now; remove exactly those files and keep the focused token delta.
ADVICE: bounded outcome criteria — delete `scripts/audit-contrast.mjs` and `scripts/find-compliant-colors.mjs`; do not broaden the source change.
AUTHOR CAN PROCEED: yes — remove exactly the two script additions.
WORST OUTCOME: “A future maintainer inherits 317 lines of executable audit code that the focused one-line token correction does not need.” → request changes.

JUDGEMENT NEEDED: none — the focused token direction and script removal are settled.

request changes

1. [BLOCKS] Two standalone executable programs are unnecessary to this focused token correction.
   → The contributor's one-line contrast fix is held behind 317 lines of unrelated maintenance. · `scripts/audit-contrast.mjs:1`; `scripts/find-compliant-colors.mjs:1`
   Confirmed independently: complete-diff/API search finds no integration outside the two added files, and the author already offered to split them from the token update. Exact-head CI also fails its copyright check on only these two files, so deleting them resolves that failure without a broader ask.

The prior review by @ernestt asked to leave disabled tokens unchanged; the author did so. This review accepts that resolution and independently evaluates only the surviving base-theme border change.

### REVIEW
Thanks for narrowing this after @ernestt's review; reverting the disabled-token changes addressed that concern. The emphasized-border update is separable and aligns with the 3:1 non-text contrast contract.

Please remove the two unnecessary executable additions, `scripts/audit-contrast.mjs` and `scripts/find-compliant-colors.mjs`, and leave the base-theme token update as the focused change. If you'd rather talk it through with someone, we're in [Discord](https://discord.com/invite/XnsUcFykEP).

[Reviewed by Robohands]

### INLINE (0–3, only if genuinely line-anchored)
None.

### EVIDENCE I DID NOT SPEND
- Stable visual regression passed at the exact head; intended pixels still require manual frames under the review rules.
- Exact-head `test` failed only because the two added scripts lack copyright headers; their required deletion removes that failure.
- Current `main` has not changed `tokens.stylex.ts` since this head merged `main`.

### TIME
TIME total 10m
  setup/rules       2m  full kit, active versions, and ratified ruling; no worktree
  install/build     0m  mandatory safety stop
  server            0m  mandatory safety stop
  browser/a11y      0m  mandatory safety stop
  focused tests     0m  mandatory safety stop
  static analysis   4m  complete diff, source/history, prior review, token composition
  critique/wiki     4m  two critic gates and public record
  remote CI wait    2m  overlapped static analysis; exact-head run reached terminal state
  waste             1m  initial local source query used a shell-reserved variable and was rerun

### WHAT I COULD NOT VERIFY
- Rendered appearance and browser-level contrast at the exact head, because the mandatory safety stop forbids checkout and execution.
- The separate Vercel preview failure was not diagnosed and is not charged to the focused source delta.

## What changed before posting
Posted as drafted: [request changes](https://github.com/facebook/astryx/pull/4022#pullrequestreview-5043789434). Cindy’s ruling was applied before drafting: the disabled-token changes remain reverted, the base-theme border change was reviewed independently, and the request is limited to removing the two scripts.
