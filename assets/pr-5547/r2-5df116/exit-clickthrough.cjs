const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {
  openStory,
  captureWithSensors,
  row,
} = require(path.join(process.env.HOME, 'astryx/probe-kit/lib.cjs'));

const PORT = Number(process.env.SB_PORT);
const ROOT = process.env.ROOT;
const SHA = process.env.EXPECT_SHA;
const LABEL = process.env.ARM;
const OUT = process.env.OUT;
const EXPECT_REST_OVERFLOW = process.env.EXPECT_REST_OVERFLOW;
const EXPECT_EXIT_POINTER = process.env.EXPECT_EXIT_POINTER;
const EXPECT_EARLY_UNDERLAY = Number(process.env.EXPECT_EARLY_UNDERLAY);
const STORY = 'core-toast--with-action';
const globals = {
  astryxTheme: 'neutral',
  colorMode: 'light',
  direction: 'ltr',
};
for (const [name, value] of Object.entries({PORT, ROOT, SHA, LABEL, OUT, EXPECT_REST_OVERFLOW, EXPECT_EXIT_POINTER})) {
  if (!value) throw new Error(`missing ${name}`);
}
fs.mkdirSync(OUT, {recursive: true});

async function readRestState(page) {
  return page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    return {
      text: toast?.innerText.replace(/\s+/g, ' ').trim() ?? null,
      role: toast?.getAttribute('role') ?? null,
      undoCount: [...(toast?.querySelectorAll('button') ?? [])].filter(
        button => button.innerText.trim() === 'Undo',
      ).length,
      dismissCount:
        toast?.querySelectorAll('button[aria-label="Dismiss notification"]')
          .length ?? 0,
    };
  });
}

(async () => {
  const {browser, page, sensorErrors} = await openStory('chromium', STORY, {
    port: PORT,
    viewport: {width: 900, height: 520},
    globals,
    waitUntil: 'domcontentloaded',
    gotoTimeout: 120000,
    ready: () =>
      [...document.querySelectorAll('button')].some(
        button => button.innerText.trim() === 'With button',
      ),
  });
  const consoleMessages = [];
  page.on('console', message => consoleMessages.push(`${message.type()}: ${message.text()}`));
  await page.getByRole('button', {name: 'With button'}).click();
  await page.waitForFunction(expected => {
    const toast = document.querySelector('.astryx-toast');
    const inner = toast?.closest('[data-toast-id]')?.firstElementChild;
    return (
      inner &&
      getComputedStyle(inner).overflow === expected &&
      document.getAnimations().every(animation => animation.playState !== 'running')
    );
  }, EXPECT_REST_OVERFLOW);

  const expectedState = {
    text: 'Item deleted Undo',
    role: 'status',
    undoCount: 1,
    dismissCount: 1,
  };
  const shot = path.join(OUT, `${LABEL}__exit-start.png`);
  const receipt = await captureWithSensors(page, shot, {
    label: `${LABEL}: Chromium action Toast before exit`,
    buildRoot: ROOT,
    expectedSha: SHA,
    story: STORY,
    target: '.astryx-toast',
    surface: '[data-astryx-theme="neutral"] > [dir="ltr"]',
    expected: {
      globals,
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
    readState: readRestState,
    sensorErrors,
    screenshot: {clip: {x: 0, y: 390, width: 450, height: 130}},
  });

  const start = await page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    const wrapper = toast.closest('[data-toast-id]');
    const viewport = wrapper.parentElement;
    viewport.style.bottom = '100px';
    const undo = [...toast.querySelectorAll('button')].find(
      button => button.innerText.trim() === 'Undo',
    );
    const dismiss = toast.querySelector('button[aria-label="Dismiss notification"]');
    const rect = dismiss.getBoundingClientRect();
    const sink = document.createElement('button');
    sink.type = 'button';
    sink.setAttribute('aria-label', 'underlay sink');
    Object.assign(sink.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483647',
      opacity: '0.001',
      border: '0',
      padding: '0',
    });
    document.body.append(sink);
    window.__underlayClicks = 0;
    window.__undoClicks = 0;
    window.__dismissClicks = 0;
    sink.addEventListener('click', () => window.__underlayClicks++);
    undo.addEventListener('click', () => window.__undoClicks++);
    dismiss.addEventListener('click', () => window.__dismissClicks++);
    return {
      point: {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2},
      wrapperPointerEvents: getComputedStyle(wrapper).pointerEvents,
    };
  });

  await page.mouse.click(start.point.x, start.point.y);
  const slowedAnimations = await page.evaluate(() => {
    const running = document
      .getAnimations()
      .filter(animation => animation.playState === 'running');
    for (const animation of running) animation.updatePlaybackRate(0.05);
    return running.length;
  });
  if (slowedAnimations === 0) {
    throw new Error('exit animation sensor failed: no running animations');
  }
  const early = await page.evaluate(point => {
    const hit = document.elementFromPoint(point.x, point.y);
    const wrapper = document.querySelector('[data-toast-id]');
    const inner = wrapper.firstElementChild;
    const toast = inner.firstElementChild;
    return {
      point,
      hitTag: hit?.tagName ?? null,
      hitLabel: hit?.getAttribute('aria-label') ?? null,
      hitText: hit?.innerText?.trim() ?? null,
      pointerEvents: getComputedStyle(wrapper).pointerEvents,
      overflow: getComputedStyle(inner).overflow,
      wrapperHeight: wrapper.getBoundingClientRect().height,
      toastOpacity: Number(getComputedStyle(toast).opacity),
    };
  }, start.point);
  await page.mouse.click(start.point.x, start.point.y);
  await page.waitForTimeout(30);
  const earlyCounts = await page.evaluate(() => ({
    underlay: window.__underlayClicks,
    undo: window.__undoClicks,
    dismiss: window.__dismissClicks,
  }));

  await page.waitForTimeout(650);
  const late = await page.evaluate(() => {
    const wrapper = document.querySelector('[data-toast-id]');
    const inner = wrapper.firstElementChild;
    const toast = inner.firstElementChild;
    const undo = [...toast.querySelectorAll('button')].find(
      button => button.innerText.trim() === 'Undo',
    );
    const ir = inner.getBoundingClientRect();
    const ur = undo.getBoundingClientRect();
    const point = {x: ur.left + ur.width / 2, y: ur.top + ur.height / 2};
    const hit = document.elementFromPoint(point.x, point.y);
    return {
      point,
      innerRect: {top: ir.top, bottom: ir.bottom, height: ir.height},
      undoRect: {top: ur.top, bottom: ur.bottom, height: ur.height},
      pointInsideInner: point.y >= ir.top && point.y <= ir.bottom,
      hitTag: hit?.tagName ?? null,
      hitLabel: hit?.getAttribute('aria-label') ?? null,
      hitText: hit?.innerText?.trim() ?? null,
      hitIsUndo: hit === undo || undo.contains(hit),
      pointerEvents: getComputedStyle(wrapper).pointerEvents,
      overflow: getComputedStyle(inner).overflow,
      wrapperHeight: wrapper.getBoundingClientRect().height,
      toastOpacity: Number(getComputedStyle(toast).opacity),
    };
  });
  await page.mouse.click(late.point.x, late.point.y);
  await page.waitForTimeout(50);
  const finalCounts = await page.evaluate(() => ({
    underlay: window.__underlayClicks,
    undo: window.__undoClicks,
    dismiss: window.__dismissClicks,
  }));

  const result = {
    engine: 'chromium',
    browserVersion: browser.version(),
    story: STORY,
    build: receipt.build,
    toastSourceBlob: execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD:packages/core/src/Toast/ToastViewport.tsx'], {encoding: 'utf8'}).trim(),
    start,
    early,
    earlyCounts,
    late,
    finalCounts,
    consoleMessages,
    pageErrors: sensorErrors,
  };
  if (
    early.pointerEvents !== EXPECT_EXIT_POINTER ||
    early.overflow !== 'hidden' ||
    earlyCounts.underlay !== EXPECT_EARLY_UNDERLAY ||
    late.hitIsUndo ||
    late.hitLabel !== 'underlay sink' ||
    finalCounts.underlay !== EXPECT_EARLY_UNDERLAY + 1 ||
    finalCounts.undo !== 0 ||
    sensorErrors.length
  ) {
    throw new Error(`exit sensor failure: ${JSON.stringify(result)}`);
  }
  const output = path.join(OUT, `${LABEL}__chromium__exit.json`);
  fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);
  row(`${LABEL}/exit`, {
    version: result.browserVersion,
    pointer: early.pointerEvents,
    earlyHit: early.hitLabel || early.hitText || early.hitTag,
    earlyUnderlay: earlyCounts.underlay,
    lateOutside: !late.pointInsideInner,
    lateUndo: late.hitIsUndo,
    undoFired: finalCounts.undo,
  });
  await browser.close();
})().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
