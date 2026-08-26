# Review #5520 — Visual baseline input validation

**Versions:** Review Loop 1.0.0 · Component Audit Rubric 1.10  
**Verdict:** request changes

# Final review presentation — PR 5520

### PR
#5520 `ci: validate Visual Baseline inputs before promotion` by `bhamodi` (bucket: contributor)

### HEAD REVIEWED
`c5181e640e2327c81571568060e2bc686dfa4f1d`

### VERSIONS
LOOP VERSION: 1.0.0
AUDIT RUBRIC: 1.10

### PROBLEM
A release operator can mistype a source run or supply a path-like shot key; without validation, material outside the reviewed Release Gate capture can be trusted as the permanent baseline. This is a release-integrity problem for builders and everyone receiving the package cut from that baseline.

VERDICT: clear

### SOLUTION
The workflow checks that the named run belongs to Release Gate on `main` and is terminal before downloading it. The baseline writer rejects keys outside the filename alphabet before constructing paths. Dispatch text reaches shell steps through environment variables, so it remains data.

SOLUTION (3 decisions · about 30 runtime lines of 39 additions)
1. Check source-run workflow, branch, and terminal status. [stated problem]
2. Check promoted/pruned key alphabet before path construction. [stated problem]
3. Remove direct shell interpolation of dispatch text. [input-safety hardening]

VERDICT: clear — three small, coherent input-safety decisions

### ARCHITECTURE
OWNER: the Visual Baseline promotion transaction (`gate.mjs accept` and the downloaded capture it consumes)
TIER 1: none
TIER 2: none
SEAMS: workflow dispatch → run metadata → downloaded manifest/verdict/PNGs → `accept()` → gh-pages baseline
BEHAVIOR UNIT: pure validation utility — source eligibility can be tested without Actions and must run before baseline mutation

The pre-download metadata check is useful but cannot establish that the visual leg succeeded: GitHub reports failed terminal runs as `status=completed`, failed captures are uploaded under `if: always()`, and `accept` ignores `verdict.status`. The current CLI promoted one shot from a fixture whose visual verdict was `failed`. The downloaded capture is the first boundary that owns the fact being validated, so the check must finish there before mutation.

VERDICT: BLOCKS — a failed visual capture remains promotable

### IMPACT
A release operator can select a Release Gate run whose visual leg failed, receive a successful promotion, and replace trusted baseline files from a capture the release contract says to hold. Later visual comparisons then treat those untrusted pixels as correct.

VERDICT: BLOCKS — the new check does not fail closed for its stated source-run class

### API
No public package API changes. Existing workflow-dispatch inputs keep their names and types; unsafe values are intended to fail. No new exported helper or permanent consumer surface is added.

Ossification: none.

VERDICT: clear

### THEMING
No styles, theme targets, tokens, or rendered component state change.

VERDICT: clear

### BREAKING
- API: no package API change.
- Visual: no rendered component output changes.
- Theme: no theme surface changes.
- Behavior: path-like keys and wrong-workflow runs now fail; valid promotions are intended to remain unchanged.

VERDICT: clear

### PERFORMANCE & RESOURCES
Effects: zero. Listeners/observers/layout/bundle: none. A manual promotion adds one GitHub API request and three local `jq` reads; no end-user runtime path is touched and no degradation was measured.

VERDICT: clear

### VISUAL EVIDENCE
Not renderable: this is workflow and filesystem validation only; the diff adds no DOM, geometry, color, or component output.

VERDICT: clear

### A11Y & I18N
No component string, role, ARIA, focus, keyboard, locale, or direction path changes. Operator-facing failure behavior is covered under ARCHITECTURE/IMPACT.

VERDICT: clear

### JUDGEMENT

| slot | verdict |
|---|---|
| PROBLEM | clear |
| SOLUTION | clear — 3 coherent input-safety decisions |
| ARCHITECTURE | BLOCKS — failed visual capture remains promotable |
| IMPACT | BLOCKS — source check is not fail-closed |
| API | clear |
| THEMING | clear |
| BREAKING | clear |
| PERFORMANCE | clear |
| VISUAL | clear |
| A11Y & I18N | clear |

JUDGEMENT NEEDED: none — correctness against the existing release contract.

GOAL: partly met — wrong workflow/branch and unsafe key shapes fail, but a Release Gate whose visual leg failed still passes the new terminal-status check and remains promotable.

DISPOSITION: failed visual capture accepted → blocks now; the release contract explicitly says a crashed visual gate holds, and current `accept` promoted from `verdict.status=failed`. (`visual-baseline.yml:75-77`, `gate.mjs:455-472`)

ADVICE: bounded direction — retain the early metadata check, then validate the downloaded visual result before the first baseline write. The required outcome is that a failed visual verdict cannot promote any shot; a focused regression test can drive the CLI with a failed verdict fixture.

AUTHOR CAN PROCEED: yes — require a usable visual result after download, leave the baseline untouched on failure, and add a regression case proving `verdict.status=failed` exits nonzero.

WORST OUTCOME: “A release operator can select a Release Gate run whose visual leg failed, receive a successful promotion, and replace trusted baseline files from a capture the release contract says to hold.” → request changes

request changes

1. [BLOCKS] Terminal run status does not establish that the visual capture succeeded.
   → a failed gate can replace trusted baseline files · `.github/workflows/visual-baseline.yml:75-77`

### REVIEW
Thanks — I need to correct my earlier read: a failed visual gate still passes this source check.

GitHub reports failed terminal runs as `status=completed`. The capture is uploaded with `if: always()`, and the current `accept` command promoted a test shot from `verdict.status=failed`, so this can replace baseline files from a gate the release contract says to hold.

Could you validate the downloaded visual result before promotion and add a failed-capture regression case? If you'd rather talk it through with someone, we're in [Discord](https://discord.com/invite/XnsUcFykEP).


[Reviewed by Robohands]

### INLINE
- `.github/workflows/visual-baseline.yml:75` — Terminal failure is also `completed`; validate the downloaded visual verdict before promotion.

### EVIDENCE I DID NOT SPEND
- Traversal, slash/backslash, dot-only, empty, Unicode slash, and shell payloads all failed before mutation; the filename guard works for both promote and prune.
- Quoted environment-variable routing prevented command execution in commit and summary steps.
- Pre-existing boundary gaps, not charged to this contributor: an alphabet-valid unknown or missing key exits 0 and can produce a partial/empty decision; `a, b` fails on the leading space. The prior trim/test inlines remain valid.
