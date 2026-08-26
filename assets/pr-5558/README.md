# PR 5558 review evidence

Exact head: `1733f9bf784f7a491409e0b59c1d789b83d8ac03`

- Decisive pair: `before-main__table-long-100.png` / `after-pr__table-long-100.png`
- Short-label control: `before-main__table-short-control-300.png` / `after-pr__table-short-control-300.png`
- Each frame has a sibling `captureWithSensors` JSON receipt.
- `arms.diff` records both arms and the exact three-file PR diff.
- `badge-overflow-measurements.json` carries all table, block, unbroken-text, flex, grid, RTL, icon, and recovery-path measurements.
- `badge-overflow-pr5558.cjs` is the reproducible browser probe; its output is banked in the matching log.
- Focused test, repository checks, and exact-head CI receipts are included.
