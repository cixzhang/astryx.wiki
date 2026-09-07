# Astryx review loop version

**Current: 4.2.0** · effective 2026-09-07

This is one version for the whole review system: reviewer brief, critic rules,
loop mechanics, review presentation, and delivery contract. The files do not
version independently.

Every new private review presentation records:

```text
LOOP VERSION: 4.2.0
```

The version is the one active when gate 1 starts. A review already in progress
keeps its starting version through its critic passes; a fresh rerun after a kit
change takes the new version. Historical reviews before this file are
**unversioned (pre-1.0)**; do not relabel them retroactively.

## Bump policy

- **Major** (`3.0.0`) — trust or authority changes: auto-post/auto-merge policy,
  who may decide API/design, or what the loop is allowed to mutate.
- **Minor** (`1.1.0`) — judgement can change: a new/removed slot, verdict gate,
  blocking rule, evidence requirement, author bucket, architecture/system rule,
  or changed severity/disposition.
- **Patch** (`1.0.1`) — same judgement, clearer operation: wording, citations,
  examples, command fixes, link corrections, or a detection recipe that does
  not change what passes.

Bump **before** the changed rule is used. Update this history, propagate all five
process mirrors in the same turn, and include the new version in every new private
presentation. Metrics compare reviews within a version; cross-version changes are
reported separately rather than treated as reviewer drift.

## History

| Version | Date | What changed |
|---|---|---|
| **4.2.0** | 2026-09-07 | Corrected bug-fix public-delta routing after the merged authority update in [PR #6094](https://github.com/facebook/astryx/pull/6094). Change class no longer overrides current authority: an additional bug-fix API or behavior row may proceed when its exact contract matches a current spec; contradictions still require REQUEST_CHANGES and unsettled rows remain private HUMAN HOLDs. The delivery helper preserves 4.1 behavior for reviews already started on 4.1 and applies the corrected gate to new 4.2 reviews. |
| **4.1.0** | 2026-09-06 | Added the fail-closed PUBLIC DELTA AUTHORITY gate after [PR #6078](https://github.com/facebook/astryx/pull/6078) was incorrectly approved. Every package-reachable API and observable public behavior delta now requires a digest-bound receipt, direct current owner, exact clause, and matches/contradicts/unsettled routing before implementation evidence can affect acceptance. Contradictions require REQUEST_CHANGES; unsettled public contracts are private HUMAN HOLDs; 4.1 treated any bug-fix API delta as request-changes (corrected in 4.2.0). The 4.1 delivery helper rejects missing receipts, authority/verdict mismatches, and unsettled public delivery. |
| **4.0.0** | 2026-09-01 | Changed GitHub mutation authority and automatic selection. Public reviews/comments authored by any non-bot account are immutable append-only history even when private provenance says Review Loop created them; ambiguous author type fails closed. Robohands attribution appears only on newly created loop output and is never appended later or added to parent-process text. Bot-authored output may be mutated only when a durable prepare→publish provenance record matches its exact GitHub id and body, with protected parent comments always denied. Automation excludes a PR before claim/spawn when the latest submitted non-bot APPROVED, CHANGES_REQUESTED, or COMMENTED review is attached to the current head; later bot reviews do not displace it. A new head restores eligibility. An explicit Cindy request is separate `manual-human` work, not an Automation bypass. Conflicts are corrected with a new exact-head loop review, never by rewriting old public text. |
| **3.4.0** | 2026-08-31 | Superseded public per-PR fork-wiki `Review-*` records. Exact-head findings may be delivered in GitHub review comments; the full presentation and evidence remain private artifacts, and no parallel wiki record or same-head wiki serialization guard is required. Never create, read, cite, or link per-PR `Review-*` pages or an all-reviews index. Existing historical pages remain untouched but are not authority, evidence, precedent, or reusable input; do not bulk-delete them. The five generic wiki mirrors remain process guidance only; only committed `facebook/astryx` records with `authority: current` are reusable product policy. |
| **3.3.0** | 2026-08-31 | Corrected limiter scope: only human-review blocker messages sent to the Astryx GChat group are capped, at 2 messages in any rolling 3600 seconds. Reserve one message slot immediately before send; a transport-only retry reuses the same idempotency identity; excess messages queue; downtime creates no burst. Review starts, private/read-only reviews, GitHub reviews/comments, spec-maintainer checks, and showing review links in session are not limited. This supersedes the 3.1.0/3.1.1 review-attempt accounting while retaining the 3.2.0/3.2.1 author-neutral rule for explicit human manual scope. Scheduled/on-demand Automation queue selection remains team-only by the exact committed `.github/ENGOWNERS` + `.github/DESIGNOWNERS` union. Current-spec-only judgement, current/draft owner-mention routing, and separate merge authority are unchanged. |
| **3.2.1** | 2026-08-31 | Corrected duplicate 3.2.0 history produced by concurrent publication and retained the 3.2.0 author-neutral change; no additional judgement change. |
| **3.2.0** | 2026-08-31 | Removed author identity and owner-roster membership from review eligibility, verdict, severity, and publication. The caller/task now owns PR scope for every entry point; all authors receive the same current-spec, evidence, risk, and impact gates. Review scope still never authorizes merge. The shared two-attempt rolling-hour budget and exact-head post reuse remain. |
| **3.1.1** | 2026-08-31 | Corrected 3.1.0 attempt accounting to the intended contract: at most 2 substantive PR review attempts per rolling 3600 seconds across all entry points; reserve once atomically at attempt start; the public GitHub review action proves and reuses the same reservation/idempotency identity without consuming another slot. Re-reviews and substantive retries are new attempts; transport-only retries reuse identity. Post still rechecks roster eligibility and exact head. Draft-spec blockers route mentions from that draft's `owners` frontmatter, but drafts remain evidence only and cannot settle judgement; unresolved mention mappings fail closed. Added the private Ruby mention-mapping execution requirement without making it ownership or decision policy. |
| **3.1.0** | 2026-08-31 | Restricted scheduled and on-demand review eligibility to the exact union of `.github/ENGOWNERS` and `.github/DESIGNOWNERS`; introduced a shared review-attempt budget and atomic reservation controls, but incorrectly described review starts and public actions as separately counted reservations (corrected in 3.1.1); fixed the one-blocker GChat handoff; and added exact-head maintenance for our open spec PRs. Roster membership authorizes review only, never merge. The 3.0 current-spec authority rule is unchanged, and this guidance does not resume any Automation. |
| **3.0.0** | 2026-08-31 | Replaced review decision authority: only committed `facebook/astryx` specifications declaring `authority: current` can settle judgement. Fork-wiki rulings, decision-window/auto-ratified outcomes, merged code, component docs, issues, and prior reviews are evidence only. Missing current specs force `novel-human`, one private owner question, `AUTHOR CAN PROCEED: no`, no contributor-facing REVIEW, and no post/merge. |
| **2.0.0** | 2026-08-30 | Changed source authority and decision routing: progressive current-context loading; four candidate classifications; drafts as context only; separate private reasoning and public voice; boundary-only durable records; required regression evidence and explicit docs obligation; and public-API meaning, predictability, and capability gates. |
| **1.9.1** | 2026-08-27 | Added a literal pre-critic/pre-post template gate after the #5608 test review replaced required slots with a custom summary. Architecture comments must state derivable contraction criteria; “where should this live?” is an unresolved human decision and therefore cannot be posted as request-changes. |
| **1.9.0** | 2026-08-27 | ARCHITECTURE now requires a problem-derived complexity budget, one authoritative source per domain fact, per-round burden deltas, and an architecture-reset trigger after repeated model-level findings or growing representations. Public architecture blocks must name the model defect, consequence, and contraction direction rather than the latest guard or test count. |
| **1.8.0** | 2026-08-27 | Every new feature review must state a concrete person, task, current failure, demand evidence, and experienced impact. Contributor-authored additions to maintainer-owned vibe-test infrastructure are human-blocked until that case is owner-verified. |
| **1.7.0** | 2026-08-27 | Human rulings now require a matching public disposition: request-changes must be posted as a GitHub review, while owner closure uses a closure comment. New feature/system PRs are routed to human review, and template-derived gaps must be revalidated before implementation. |
| **1.6.0** | 2026-08-27 | Added the on-demand visual REMEDY SEARCH checkpoint: five-minute cutoff, existing-pattern/human-review/owner-requested-extension outcomes, mandatory human-handoff fields, explicit requester for extensions, and no speculative author advice. |
| **1.5.0** | 2026-08-26 | PROBLEM now requires three whys plus an evidence-based severity class; SOLUTION must show burden proportionality, with high-burden machinery for polish becoming a human gate; an inline multi-Effect state machine or one without focused browser tests is an architecture block; every added/changed Effect requires justification and measured cost; VISUAL EVIDENCE must embed durable pixels. |
| **1.4.1** | 2026-08-26 | Made review execution explicitly self-contained: reviewer, critic, and evidence are phases of the one spawned agent, which must never recursively spawn or delegate any pass. Judgement and evidence standards are unchanged. |
| **1.4.0** | 2026-08-26 | Added a 5–10 minute fast lane for one-decision, low-risk changes with no new surface/state/effects/architecture and one decisive check. Any uncertainty or promotion trigger switches to full review. Evidence and verdict standards are unchanged; fast uses one critic pass and compact evidenced closures for untriggered slots. |
| **1.3.1** | 2026-08-26 | Screenshot receipt operation tightened without changing obligation/severity: mutated arms bank an inspected exact diff, expectations are authored before observation and never loosened to match output, and semantic state reads avoid hidden measurement copies. Same judgement as 1.3.0. |
| **1.3.0** | 2026-08-26 | Every review makes an evidence-based screenshot obligation decision: manual frames, exact-head visual gate with named endpoint-story coverage, or not applicable with non-rendering path proof. Visual checks may be minimal, but may never be silently omitted or guessed from labels/source. |
| **1.2.0** | 2026-08-26 | Visual evidence now requires fail-closed screenshot sensor receipts: build, story, rendered theme/mode, direction, viewport/media, semantic state, geometry, settled render, and capture errors. Before/after must match on every sensor except Build; missing receipts make the visual slot `not looked at`. |
| **1.1.0** | 2026-08-25 | Human-owned decisions are a hard pre-post gate; `AUTHOR CAN PROCEED` separates missing direction from proven outcome-based asks; advice must be cited or driven; private merge controls and private-residue handling moved to the local-only companion and are excluded from public review text/records. |
| **1.0.0** | 2026-08-25 | First versioned baseline: plain-language SOLUTION model; per-slot verdicts; ARCHITECTURE routing and driven seam checks; behavior-unit/lifecycle ownership; GOAL, DISPOSITION, ADVICE, and WORST OUTCOME gates; narrow Needs-human safety valve; teammate review-presentation links; reviewer→critic loop with up to three passes. |
| pre-1.0 | 2026-08-16–2026-08-25 | Unversioned calibration and rule development. Existing review records remain unversioned. |
