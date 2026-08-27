# PR #5543 round 3 — exact-head evidence

Exact head: `ec5a4d623a16e497c210e170ed41f420a1ffff7d`.

- `pin-600.png`: the equal-value explicit pin remains 14px inside the mobile tier.
- `pin-800.png`: the same pin remains 14px outside every tier.
- `boundary-756.png` / `boundary-757.png`: the mobile/tablet boundary changes red to green at the adjacent widths.
- Every PNG has a `captureWithSensors()` JSON receipt beside it.
- The viewport-only comparison diffs are empty by construction.
