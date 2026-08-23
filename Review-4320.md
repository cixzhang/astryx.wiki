# Review 4320 — docs(core): reconcile API contract props for Field

[#4320](https://github.com/facebook/astryx/pull/4320) · HelloOjasMutreja · aged-PR cleanup Step 3, batch 3, 2026-08-23

**Verdict: `approve — awaiting merge`**

## PROBLEM

`Field.tsx` declares and forwards `labelID` and `isGroupLabel`; `Field.doc.mjs` documented neither.

## SOLUTION

Documents both, adds a contract test and a patch changeset.

## API

no API change (docs only)

## THEME TARGETS

no new theme targets

## BREAKING

API no · Visual no · Theme no

## EVIDENCE

`Field.tsx:115` `labelID?: string`, `:123` `isGroupLabel?: boolean`, `:196` default `false`. The JSDoc at `:117-122` says the label renders as a non-`<label>` `<span>` for a group — which is what the PR's description says.

## JUDGEMENT

approve. Docs-only, low risk, both props and their descriptions verified against source.

## Posted

See the review on [#4320](https://github.com/facebook/astryx/pull/4320). Attribution: `[Reviewed by Robohands]`.

## What Cindy changed before posting

_(posted directly by the loop under the aged-PR brief; nothing edited)_
