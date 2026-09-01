# Review 5787 — docs: define semantic API contract gate

## Review identity

- **Pull request:** [facebook/astryx #5787](https://github.com/facebook/astryx/pull/5787)
- **Head reviewed:** [`488bc05f00a49f18d5180e747d604bc6eef07a60`](https://github.com/facebook/astryx/commit/488bc05f00a49f18d5180e747d604bc6eef07a60)
- **Review Loop:** 3.3.0
- **Component Audit Rubric:** 1.15.1
- **Review depth:** full — this changes current cross-cutting API policy, contributor guidance, and the component-spec authoring contract.

The GitHub API and pull ref both resolved to the exact reviewed head when this record was prepared.

## Verdict

**COMMENT — semantic verdict: request changes.**

The staged authority model is coherent, but the pull request says the first-stage semantic gate is mechanically active while no required repository check enforces it.

## Current authority reviewed

- The parent version of [AST-002](https://github.com/facebook/astryx/blob/9eeb4abcd27fe33464ecd74b4252e82d5377a483/docs/specs/AST-002/spec.md#L19-L159) was already `authority: current` and established the caller-need and dependable-contract gates.
- At the reviewed head, [AST-002 remains current](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/specs/AST-002/spec.md#L19-L289) and adds the canonical-operation and staged semantic-owner decisions.
- [Knowledge contracts](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/architecture/knowledge-contracts.md#L63-L180) defines one owner per fact, current-record authority, exact-head owner decisions, and the template/schema migration rule.
- [Public component API](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/architecture/public-component-api.md#L62-L120) owns shared exported API and compatibility.

No observation, review comment, prior approval, or merged implementation was treated as policy authority.

## Problem

Reviewers currently reconstruct API meaning and guarantees from syntax, implementation, and discussion. That makes permanent API decisions inconsistent and forces later maintainers to rediscover intent. A builder can therefore receive an API whose meaning, invalid states, or guarantees were never made durable enough for later review.

**Verdict:** clear — this is a real system-level review problem.

## Proposed solution

The pull request makes three decisions:

1. Extend admission from props to public props, hooks, utilities, and operations, with one canonical operation per semantic action.
2. Require a readable semantic before/after and canonical-owner update now, while deferring broad rejection solely because the owner is not yet `current`.
3. Project the policy into the contributor guide and component-spec authoring guidance without changing template structure.

The owner model is appropriately scoped: component-local meaning belongs to a component contract, while shared meaning belongs to a family, architecture, or system record; `.doc.mjs` remains the consumer syntax/reference source.

**Verdict:** blocks — decision 2 is described as mechanically active without an executable required gate.

## Architecture and enforcement evidence

The policy has one authoritative owner, but the repository currently has two different answers to whether first-stage enforcement is active:

| Question | Policy answer | Executable answer at the reviewed head |
|---|---|---|
| Must an API pull request contain a readable semantic delta? | Yes; missing content is “rejected now.” | No required check reads that pull-request field. |
| Must it update or add the canonical owning record? | Yes; missing update is “rejected now.” | API-only changes do not enter the knowledge gate. |
| Does adding a draft owner record force owner review? | The staged path routes it to an owner. | Draft-only records require no spec-owner approval. |

Evidence:

- [AST-002 FR12](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/specs/AST-002/spec.md#L91-L99) says a missing semantic delta or canonical-owner update is rejected now.
- [API conventions](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/contributing/api-conventions.md#L244-L291) calls the first stage mechanical while also stating that enforcement is follow-up work.
- [`check-knowledge`](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/scripts/check-knowledge.mjs#L491-L614) validates record structure and metadata, then [validates discovered records](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/scripts/check-knowledge.mjs#L692-L884). It does not inspect an API diff or pull-request semantic summary.
- [`change-scope`](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/.github/scripts/change-scope.cjs#L62-L115) classifies an API-code-only change as not touching knowledge records.
- [`requiredApprovalGroups`](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/.github/scripts/spec-owner-decision.cjs#L215-L239) requires owner approval only when a base or head record is `current`; its [focused test](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/.github/scripts/spec-owner-decision.test.mjs#L50-L68) explicitly expects a draft record not to require approval.
- [The review-gate contract](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/.github/REVIEW_GATE.md#L23-L47) documents the same current-record-only approval behavior.

Directly exercising those helpers at the reviewed head produced:

- **API code only:** `touchesKnowledgeRecords: false`; no spec-owner approval group.
- **API code plus a draft component owner record:** knowledge is noticed, but no spec-owner approval group is required.

A repository search also found no workflow or script that reads the proposed `Owner`, `Semantic before → after`, `Classification`, or `Representative syntax` pull-request fields.

**Builder impact:** an API change can satisfy required statuses without either artifact that current AST-002 calls mandatory, leaving the next reviewer to reconstruct meaning manually.

**Acceptance criteria:** describe this as current reviewer policy pending activation. Reserve “mechanical rejection now” for a required, tested gate that catches both API-only changes and code plus a draft owner record.

**Verdict:** blocks — policy state and executable gate state disagree.

## Contract quality checks

### Meaning, predictability, and capability remain distinct

The contract does not collapse “good API” into one vague approval:

- **Meaning:** [FR7](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/specs/AST-002/spec.md#L69-L71) asks whether builders understand the concept without implementation knowledge.
- **Predictability:** [FR8](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/specs/AST-002/spec.md#L72-L74) asks for stable observable behavior across values and composition.
- **Capability:** [FR9](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/specs/AST-002/spec.md#L75-L80) asks whether the API owns enough information to keep its promise.

**Verdict:** clear.

### Staged authority is non-circular

[Staged contract coverage](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/specs/AST-002/spec.md#L138-L164) allows a draft record to carry the proposed delta to an owner without letting that draft clear its own review. Exact-head owner approval settles only that pull request; future reviews may reuse the result only after the accepted contract becomes a verified `current` record.

Broad rejection for missing `current` authority remains deferred until a later current policy names a covered scope and the historical benchmark passes.

**Verdict:** clear.

### Observations and reviews do not become authority

The checked-in canonical owner remains authoritative. Draft records route unresolved meaning but cannot be cited as settled policy. Review comments and prior approvals remain evidence of the conversation, consistent with the [knowledge-contract recording flow](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/architecture/knowledge-contracts.md#L121-L177).

**Verdict:** clear.

### Existing records and template migration remain compatible

The component-template change is authoring guidance inside an existing comment. Before/head frontmatter fields and level-two section order are identical. All 39 active component records validate: 36 draft and 3 current; 38 use component template version 3 and one existing current record retains version 1.

This follows [knowledge-contract INV6](https://github.com/facebook/astryx/blob/488bc05f00a49f18d5180e747d604bc6eef07a60/docs/architecture/knowledge-contracts.md#L74-L81): wording guidance may change without migrating existing records; required field or section changes would require a schema update and active-record migration.

**Verdict:** clear — no schema bump or record migration is required.

## Other review slots

- **Public package API:** no export, prop, hook signature, utility signature, default, or consumer syntax changes.
- **Theming:** no target, token, variable, selector, or theme contract changes.
- **Breaking behavior:** no shipped runtime, visual, API, or theme behavior changes.
- **Performance/resources:** no runtime code, effects, listeners, observers, layout reads, dependencies, or bundle changes.
- **Visual evidence:** not applicable; all three changed paths are Markdown policy/template files.
- **Accessibility and internationalization:** no rendered string, role, ARIA state, focus behavior, direction, or locale behavior changes.

## Judgement

**Goal: partly met.** Durable policy, authority boundaries, staged rollout, distinction among meaning/predictability/capability, and template compatibility are established. Immediate mechanical enforcement is not.

**Disposition:** the active-now enforcement claim blocks this exact head. The author can proceed by aligning activation language with executable repository state; no new owner-level decision is needed.

**Strongest outcome:** a public API pull request can satisfy repository-required checks without either mandatory semantic artifact.

## Focused checks

- `pnpm check:knowledge` — **passed**: `Knowledge templates and records are aligned.`
- Focused Vitest run — **5 files, 100 tests passed**:
  - `scripts/check-knowledge.test.mjs` — 44 tests
  - `.github/scripts/change-scope.test.mjs` — 23 tests
  - `.github/scripts/spec-owner-decision.test.mjs` — 18 tests
  - `.github/scripts/spec-owner-reconcile.test.mjs` — 10 tests
  - `.github/scripts/spec-owner-workflow.test.mjs` — 5 tests
- `git diff --check HEAD^ HEAD` — passed.

No browser, accessibility, build, full-suite, or unrelated template tests were required for this documentation-only change.

## COMMENT

> Semantic verdict: request changes
>
> Thanks, the staged authority model is clear. Today no required status inspects an API PR for either the semantic delta or canonical-owner update this spec calls mandatory, and draft owner records require no spec-owner approval. Could we keep this PR scoped to policy and defer “mechanical rejection now” until a tested required gate lands?
>
> [Reviewed by Robohands]

## Critic result

The first draft mixed implementation and wording remedies. The final comment keeps one verified finding, two independent confirmations, one bounded acceptance criterion, and no speculative implementation advice. The comment is 58 words before attribution and is ready as a GitHub `COMMENT` on the draft.
