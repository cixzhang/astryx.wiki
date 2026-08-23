# #5194 — feat(i18n): expose provider-backed locale hooks

**nynexman4464** · merged · [view on GitHub](https://github.com/facebook/astryx/pull/5194)

**Verdict: approve**

> These records predate the [Review Presentation](Review-Presentation)
> format for the most part, so the problem/solution/API/theme-target/breaking
> slots are only filled where the review itself carried them. Reviews from
> 2026-08-23 on use the full template.

## The review · 2026-08-19

> Thanks, this is clean — nice that the options destructure keeps memoization working with an inline object.
>
> Both are documented, but they'll land under "Other" in `astryx hook list`: the doc files say `group: 'Utilities'` and discovery reads `category:`. Every hook in `src/hooks/` uses `category`. Copied from `useTranslator`, so it's pre-existing — worth fixing all three while you're here.
>
> Approving; merge when you're ready.
>
> [Reviewed by Robohands]
