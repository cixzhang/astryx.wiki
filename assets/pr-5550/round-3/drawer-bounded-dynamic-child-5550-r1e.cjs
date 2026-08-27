const path = require('path');
const fs = require('fs');
const {openStory, captureWithSensors, row} = require(
  process.env.HOME + '/astryx/probe-kit/lib.cjs',
);

const buildRoot = process.env.BUILD_ROOT;
const expectedSha = process.env.EXPECTED_SHA;
const port = Number(process.env.SB_PORT || 6257);
const outDir = process.env.OUT_DIR;
const story = 'lab-drawer--bounded-in-a-scrolling-pane';

(async () => {
  fs.mkdirSync(outDir, {recursive: true});
  const {browser, page, sensorErrors} = await openStory('chromium', story, {
    port,
    viewport: {width: 900, height: 520},
    waitUntil: 'domcontentloaded',
    ready: () => [...document.querySelectorAll('button')].some(
      button => button.innerText === 'web-01 / us-east-1',
    ),
  });
  await page.getByRole('button', {name: 'web-01 / us-east-1'}).first().click();
  await page.waitForFunction(() => {
    const dialog = document.querySelector('dialog[aria-label="Host details: web-01"]');
    return dialog != null && dialog.open;
  });
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));

  const result = await page.evaluate(async () => {
    const dialog = document.querySelector('dialog[aria-label="Host details: web-01"]');
    const clip = dialog.parentElement;
    const host = clip.parentElement;
    const late = document.createElement('button');
    late.type = 'button';
    late.textContent = 'Late pane control';
    late.setAttribute('data-review-late-control', '');
    late.style.position = 'absolute';
    late.style.insetInlineStart = '16px';
    late.style.insetBlockStart = '80px';
    late.style.zIndex = '0';
    host.insertBefore(late, clip);
    await new Promise(resolve => setTimeout(resolve, 0));
    late.focus();
    const box = late.getBoundingClientRect();
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    );
    return {
      dialogOpen: dialog.open,
      lateHasInert: late.hasAttribute('inert'),
      lateFocusAccepted: document.activeElement === late,
      pointerHitLate: hit === late,
      lateText: late.innerText,
    };
  });
  row('late-child', result);
  await captureWithSensors(
    page,
    path.join(outDir, 'current-late-child-focus.png'),
    {
      label: 'PR 5550 current head: late pane control remains keyboard-active',
      buildRoot,
      expectedSha,
      story,
      target: '[data-review-late-control]',
      surface: 'dialog[aria-label="Host details: web-01"]',
      expected: {
        globals: {},
        themeAttr: 'neutral',
        colorMode: 'light',
        direction: 'ltr',
        viewport: {width: 900, height: 520, dpr: 1},
        media: {
          forcedColors: false,
          reducedMotion: false,
          coarsePointer: false,
          hover: true,
        },
        targetCount: 1,
        state: {
          dialogOpen: true,
          lateHasInert: false,
          lateFocusAccepted: true,
          pointerHitLate: false,
          lateText: 'Late pane control',
        },
        runningAnimations: 0,
        surfaceClass: 'light',
      },
      readState: async () => result,
      sensorErrors,
    },
  );
  fs.writeFileSync(
    path.join(outDir, 'current-late-child-focus.result.json'),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  fs.writeFileSync(
    path.join(outDir, 'dynamic-child-arm.diff'),
    'DOM arm: after the bounded modal is open, insert one native <button data-review-late-control> as a direct child of the pane immediately before the Drawer clip box; wait one task; call focus(); do not alter Drawer code or styles.\n',
  );
  await browser.close();
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
