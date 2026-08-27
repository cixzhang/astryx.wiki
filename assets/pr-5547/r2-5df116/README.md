# PR #5547 round-2 evidence

Reviewed head: `5df116926a18b8f399f8c0caa854756334a5becc`
Previously reviewed head: `b962d810bdebad86f382853ced4bb2db7a820e08`
PR merge-base / head's main parent: `5b5f1903a8eeccde0e404062a44a168e81677279`
Current-main control: `a7ad8f982f9e6b2056db1bfbd9a37da9c6b83a60`

The current-main Toast source and story blobs are byte-identical to the exact PR base.

## Shadow paint

`current-shadow.cjs` opens `core-toast--default`, verifies the entry clip, observes the real `grid-template-rows` transition, waits for settled state, runs the canonical screenshot sensors, and samples 15 pixel rows below the card.

- main / Chromium 149: `overflow: hidden`; 0/15 rows below the card contain shadow.
- current / Chromium 149: `overflow: visible`; 10/15 rows contain shadow.
- current / WebKit 26.5: `overflow: visible`; 10/15 rows contain shadow.
- All screenshot receipt fields match across the arms except Build. The Chromium/WebKit current-head states match too.

Reproduce:

```bash
PW_PATH=<head>/node_modules/playwright ENGINE=chromium SB_PORT=6100 \
ROOT=<main> EXPECT_SHA=a7ad8f982f9e6b2056db1bfbd9a37da9c6b83a60 \
ARM=main EXPECT_SETTLED_OVERFLOW=hidden MIN_SHADOW_ROWS=0 OUT=<out> \
node current-shadow.cjs

PW_PATH=<head>/node_modules/playwright ENGINE=chromium SB_PORT=6274 \
ROOT=<head> EXPECT_SHA=5df116926a18b8f399f8c0caa854756334a5becc \
ARM=current OUT=<out> node current-shadow.cjs

PW_PATH=<head>/node_modules/playwright ENGINE=webkit SB_PORT=6274 \
ROOT=<head> EXPECT_SHA=5df116926a18b8f399f8c0caa854756334a5becc \
ARM=current OUT=<out> node current-shadow.cjs
```

## Exit hit testing

`exit-clickthrough.cjs` opens `core-toast--with-action`, validates a settled action Toast with the canonical sensors, places a full-viewport control below the top-layer Toast, and uses real pointer clicks at two states.

1. Immediately after dismissal, while the wrapper is still 52px high and the Toast opacity is 1, it clicks the former dismiss coordinates again.
2. Later in the collapse, when the Undo center is outside the 2–3px inner clip, it clicks the Undo coordinates.

Results:

- main: the immediate second click is intercepted by the still-visible dismiss control; the late out-of-clip click reaches the underlay; Undo never fires.
- current: `pointer-events: none` sends the immediate second click to the underlay while the Toast is still full-size and fully opaque; the late click also reaches the underlay; Undo never fires.
- candidate: deleting only `pointerEvents: 'none'` restores main's immediate interception while retaining current head's `overflow: hidden` late boundary; Undo never fires.

Reproduce:

```bash
PW_PATH=<head>/node_modules/playwright SB_PORT=6100 ROOT=<main> \
EXPECT_SHA=a7ad8f982f9e6b2056db1bfbd9a37da9c6b83a60 ARM=main \
EXPECT_REST_OVERFLOW=hidden EXPECT_EXIT_POINTER=auto EXPECT_EARLY_UNDERLAY=0 \
OUT=<out> node exit-clickthrough.cjs

PW_PATH=<head>/node_modules/playwright SB_PORT=6274 ROOT=<head> \
EXPECT_SHA=5df116926a18b8f399f8c0caa854756334a5becc ARM=current \
EXPECT_REST_OVERFLOW=visible EXPECT_EXIT_POINTER=none EXPECT_EARLY_UNDERLAY=1 \
OUT=<out> node exit-clickthrough.cjs
```

`candidate-no-pointer-events.diff` is the complete experimental delta. Every capture and JSON result recorded zero page errors.
