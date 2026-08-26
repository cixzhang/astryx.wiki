# Review #5484 — Spinner flex shrink

**Versions:** Review Loop unversioned (pre-1.0) · Component Audit Rubric 1.10  
**Head:** `4305365f` · **Verdict:** request changes

**Problem.** A narrow flex host may compress Spinner's box while its SVG ring keeps the requested geometry.

**Solution.** `flexShrink: 0` keeps the intrinsic visual box intact. It belongs below the theming PR so the independent behavior fix can land first.

**Evidence.** The fix works across all sizes, flex axes, RTL, zoom, and forced colors. The remaining public ask is a browser regression fixture because the unit suite cannot observe layout.

**Review as posted:**

> Thanks — `flexShrink: 0` is the right invariant for Spinner's own box.
>
> The browser-only bug still has no shipped regression: the unit suite cannot observe layout, and the visual gate has no narrow-host story. Could you add that story so the browser check owns the red→green behavior?
>
> [Reviewed by Robohands]
