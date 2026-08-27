const path = require('path');
const fs = require('fs');
const {
  openStory,
  captureWithSensors,
  row,
} = require(process.env.HOME + '/astryx/probe-kit/lib.cjs');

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
    return dialog != null && dialog.open && dialog.getBoundingClientRect().height === 298;
  });
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));

  const result = await page.evaluate(async () => {
    const dialog = document.querySelector('dialog[aria-label="Host details: web-01"]');
    const clip = dialog.parentElement;
    const host = clip.parentElement;
    const blockedButton = [...host.querySelectorAll('button')].find(
      button => button.innerText === 'web-01 / us-east-1',
    );
    const before = dialog.getBoundingClientRect();
    host.scrollTop = 180;
    host.dispatchEvent(new Event('scroll'));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const after = dialog.getBoundingClientRect();
    const activeBefore = document.activeElement;
    blockedButton.focus();
    const activeAfter = document.activeElement;
    const blockedBox = blockedButton.getBoundingClientRect();
    const hit = document.elementFromPoint(
      blockedBox.left + blockedBox.width / 2,
      blockedBox.top + blockedBox.height / 2,
    );
    return {
      movedBy: Math.round(after.y - before.y),
      panelHeight: Math.round(after.height),
      scrollTop: host.scrollTop,
      ariaModal: dialog.getAttribute('aria-modal'),
      topLayerModal: dialog.matches(':modal'),
      inertSiblingCount: [...host.children].filter(
        child => child !== clip && child.hasAttribute('inert'),
      ).length,
      blockedFocusRefused: activeAfter === activeBefore,
      pointerHitBlockedButton: hit === blockedButton,
    };
  });
  row('drawer', result);
  const expectedState = {
    movedBy: 0,
    panelHeight: 298,
    scrollTop: 180,
    ariaModal: null,
    topLayerModal: false,
    inertSiblingCount: 1,
    blockedFocusRefused: true,
    pointerHitBlockedButton: false,
  };
  await captureWithSensors(
    page,
    path.join(outDir, 'current-scroll-modal.png'),
    {
      label: 'PR 5550 current head: bounded modal after pane scroll',
      buildRoot,
      expectedSha,
      story,
      target: 'dialog[aria-label="Host details: web-01"]',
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
        state: expectedState,
        runningAnimations: 0,
        surfaceClass: 'light',
      },
      readState: async () => result,
      sensorErrors,
    },
  );
  fs.writeFileSync(
    path.join(outDir, 'current-scroll-modal.result.json'),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  await browser.close();
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
