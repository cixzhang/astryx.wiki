# Review 5806 — Responsive theme width tiers system specification

## Pull request

- PR: [facebook/astryx#5806](https://github.com/facebook/astryx/pull/5806) — `docs(spec): propose responsive theme width tiers`
- Author: `imdreamrunner`
- Head reviewed: [`6e96207f601de80c2965f5aad0379a0d53e89fd4`](https://github.com/facebook/astryx/commit/6e96207f601de80c2965f5aad0379a0d53e89fd4)
- Review Loop: 3.3.0
- Component Audit Rubric: 1.15.1
- Disposition: **COMMENT on the draft; three contract corrections are needed before it is ready to undraft.**

This review covers only the exact head above. AST-012 remains `authority: draft`; it is evidence for a future decision, not current Astryx policy.

## Current authority

Authority was read at [`fb400d4b58e37b7f778dd71b238e170aeddda7ee`](https://github.com/facebook/astryx/commit/fb400d4b58e37b7f778dd71b238e170aeddda7ee):

- [Knowledge contracts and decisions, INV1–INV4](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/knowledge-contracts.md#L80-L93): only current records guide review; one fact has one owner; new judgement stays explicit.
- [Knowledge decision recording](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/knowledge-contracts.md#L145-L180): checked-in records preserve durable outcomes rather than review transcripts or incidental mechanisms.
- [Theme authoring contract, INV1–INV8](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/theme-authoring-contract.md#L75-L95): one normalized theme, deterministic precedence, flattened extension, explicit pins, deep component merging, and a separate compiler owner.
- [Theme authoring change coupling](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/theme-authoring-contract.md#L114-L125): a new authoring field defines normalization, precedence, inheritance, validation, projection, and negative tests together.
- [Theme compilation, INV1–INV10](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/theme-compilation.md#L69-L102): runtime and static builds share one compiler and cascade contract; platform details stay out of shared authoring.
- [Theme compilation change coupling](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/theme-compilation.md#L111-L132): runtime and built output must be verified together, and unsupported concepts fail clearly.
- [Theme application, INV4 and INV9](https://github.com/facebook/astryx/blob/fb400d4b58e37b7f778dd71b238e170aeddda7ee/docs/architecture/theme-application.md#L84-L99): built themes are not recompiled, and application mounts compiler output without changing its rules.

The current records settle those existing invariants. They do **not** settle the new responsive condition vocabulary or whether primary-pointer intent is nested under width.

## Problem and proposed contract

Theme authors cannot currently express viewport- or primary-pointer-responsive values inside `defineTheme`. They must split one design decision across theme configuration and handwritten CSS, separate themes, or React media state, creating sources that can drift.

AST-012 proposes:

1. fixed sparse `mobile`, `tablet`, `desktop`, and `wide` width tiers;
2. six value axes with root, tier, and theme inheritance;
3. explicit-pin preservation through generated scales and extension;
4. CSS-first matching with one resolver/compiler for runtime and static output; and
5. private versioned metadata for source/built extension parity.

## Coverage assessment

| Contract area | Assessment | Evidence |
|---|---|---|
| Fixed viewport tiers and sparse matching | Covered as a candidate contract | [FR2–FR6](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L91-L115) define fixed names, declared-only boundaries, adjacency, root fallback, validation, and overridable bounds. |
| Allowed responsive values | Covered | [FR7–FR10](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L119-L139) limit tiers to six value-producing axes, reuse root semantics, retain omitted values, and preserve explicit pins. |
| Tier and theme inheritance | Covered | [FR11–FR12](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L140-L151) define root/tier inheritance, cycles, missing references, child refinement, and inherited pin preservation. |
| Pointer refinement semantics | Partly covered | [FR13](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L152-L157) defines primary-pointer behavior, but it structurally requires a width tier. |
| Runtime/static parity and first paint | Covered | [IR1–IR5](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L161-L180) require one resolver/compiler, CSS-first output, consistent ordering, and correct delta baselines. |
| Built-theme compatibility and artifact cost | Internally inconsistent | [IR6](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L181-L188) requires newly declared tiers to resolve like a source base, while [OQ5](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L398-L404) leaves the enabling tierless metadata undecided. |
| Validation and generated projections | Covered | [IR7–IR10](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L189-L204) cover tier-only diagnostics, atomic failure, public/private boundaries, templates, declarations, and docs. |
| Compatibility and migration | Covered except for OQ5’s two outcomes | [Compatibility and migration](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L247-L262) preserves tierless behavior and names future compatibility commitments. |
| Verification ownership | Covered | [Verification map and completion criteria](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L280-L316) assign unit, build, browser, artifact-size, diagnostics, and documentation checks. |

## Findings

### 1. The pointer API question is incomplete

The Intent promises adaptation to viewport width **or** primary-pointer precision, but FR13 only permits pointer refinements inside a width tier. A theme author who wants one coarse-pointer rule at every width must manufacture width declarations and repeat the same value.

The current open question asks only which nested keys to allow. It does not ask the durable public question: may pointer conditions stand alone, and is the public condition model width-first/nested or flat and closed?

- Intent: [lines 24–40](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L24-L40)
- Encoded nested model: [lines 152–157](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L152-L157)
- Incomplete question: [lines 385–390](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L385-L390)

**Acceptance:** make the independent-pointer and condition-topology choice explicit before the draft is ready for owner approval.

### 2. IR6 preselects the always-on metadata outcome

IR6 requires a built theme used as a base to preserve enough information for inherited **or newly declared** tiers to resolve exactly like the source form. OQ5 separately asks whether tierless built themes should carry that metadata.

Those cannot both remain true without qualification. If owners decline the universal artifact cost, the contract must say that a tiered child of a metadata-free tierless built base fails with a rebuild instruction. If owners accept the cost, the requirement can preserve source equivalence for every built base.

- Normative requirement: [lines 181–188](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L181-L188)
- Open cost choice: [lines 398–404](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L398-L404)

**Acceptance:** state both coherent compatibility outcomes, then let the owner decision select one.

### 3. Durable rollout is coupled to one implementation PR

The draft correctly treats #5543 as feasibility evidence, but its rollout requires that exact PR to remain the implementation. If #5543 is replaced or substantially reshaped, the system specification would retain obsolete execution steps.

Stable obligations belong in the specification: one resolver/compiler, projection updates, architecture-record updates, browser evidence, compatibility behavior, and per-theme adoption. Branch-specific rebase and verification steps belong in an implementation plan.

- History/evidence boundary: [lines 236–245](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L236-L245)
- PR-specific rollout: [lines 264–278](https://github.com/facebook/astryx/blob/6e96207f601de80c2965f5aad0379a0d53e89fd4/docs/specs/AST-012/spec.md#L264-L278)

**Acceptance:** retain #5543 as evidence and move its execution steps into an implementation plan while keeping durable completion obligations here.

## Objective evidence

- Exact PR head rechecked: `6e96207f601de80c2965f5aad0379a0d53e89fd4`.
- Diff: one added file, `docs/specs/AST-012/spec.md`, +404/−0; no runtime, package, generated-artifact, or consumer-documentation change.
- `pnpm check:knowledge -- --base origin/main`: passed — knowledge templates and records aligned.
- Focused tests: `scripts/check-knowledge.test.mjs`, `spec-owner-decision.test.mjs`, `spec-owner-reconcile.test.mjs`, and `spec-owner-workflow.test.mjs`: **4 files passed, 106 tests passed**.
- Exact-head GitHub build, test, lint, dependency, smoke, docsite, and scope checks passed. Component visual, accessibility, and RTL jobs were skipped because the PR changes only a specification.
- Visual evidence: not applicable; no rendered or runtime bytes change.
- #5543 exact-head code, tests, and prior review evidence demonstrate feasibility for sparse bands, pointer conjunction, inherited/equal pins, runtime/static output, and sparse metadata. They do not decide the public contract.

## Verdict

**COMMENT on the draft.** The specification covers the major correctness and verification boundaries, but it should not be marked ready until:

1. the independent-pointer and condition-topology choice is explicit;
2. IR6 and OQ5 describe both coherent metadata/compatibility outcomes; and
3. the durable record no longer depends on #5543 surviving as the implementation.

No public API, runtime behavior, theme output, or package artifact changes in this pull request.

## Comment draft

Theme authors who need one coarse-pointer rule across all widths would still have to duplicate it across manufactured width tiers, although the intent promises width or pointer adaptation.

Thanks—fixed tiers, sparse matching, inheritance, pins, and compiler parity are much clearer. Before this draft is ready:
- Make the pointer choice explicit: can pointer rules stand alone, and are conditions nested under width or represented as a flat, closed model?
- The built-theme requirement preselects always-on metadata even though the draft leaves that bundle-cost choice open. State both compatibility outcomes.
- Keep #5543 as evidence, but move branch-specific rollout steps into an implementation plan so this specification survives a replacement implementation.

[Reviewed by Robohands]
