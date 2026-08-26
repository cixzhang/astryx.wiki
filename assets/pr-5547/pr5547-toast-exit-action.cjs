// Real-pointer probe for action reachability during Toast exit, PR #5547.
// Usage: SB_PORT=6254 EXPECT_OVERFLOW=hidden|clip OUT=<json> node pr5547-toast-exit-action.cjs
const fs = require('fs');
const {openStory, row} = require('./lib.cjs');
const STORY = 'core-toast--with-action';
const PORT = Number(process.env.SB_PORT || 6254);
const ENGINE = process.env.ENGINE || 'chromium';
const EXPECT_OVERFLOW = process.env.EXPECT_OVERFLOW;
const EXPECT_CLIP_MARGIN = process.env.EXPECT_CLIP_MARGIN;
const OUT = process.env.OUT;
if (!EXPECT_OVERFLOW || !EXPECT_CLIP_MARGIN || !OUT) {
  throw new Error('EXPECT_OVERFLOW, EXPECT_CLIP_MARGIN, and OUT are required');
}

(async () => {
  const consoleMessages = [];
  const opened = await openStory(ENGINE, STORY, {
    port: PORT,
    viewport: {width: 900, height: 520},
    globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
    waitUntil: 'domcontentloaded',
    gotoTimeout: 120000,
    ready: () => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'With button'),
  });
  const {browser, page, sensorErrors} = opened;
  page.on('console', message => consoleMessages.push(`${message.type()}: ${message.text()}`));
  await page.getByRole('button', {name: 'With button'}).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-toast-id]').length === 1 && document.getAnimations().every(a => a.playState !== 'running'));

  await page.getByRole('button', {name: 'Dismiss notification'}).click();
  await page.waitForFunction(() =>
    document.getAnimations().some(animation => animation.playState === 'running'),
  );
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.updatePlaybackRate(0.05);
    }
  });
  await page.waitForTimeout(700);

  const geometry = await page.evaluate(expectedOverflow => {
    const wrapper = document.querySelector('[data-toast-id]');
    const inner = wrapper.firstElementChild;
    const toast = inner.firstElementChild;
    const undo = [...toast.querySelectorAll('button')].find(b => b.innerText.trim() === 'Undo');
    const ir = inner.getBoundingClientRect();
    const ur = undo.getBoundingClientRect();
    const point = {x: ur.left + ur.width / 2, y: ur.top + ur.height / 2};
    const hit = document.elementFromPoint(point.x, point.y);
    return {
      expectedOverflow,
      observedOverflow: getComputedStyle(inner).overflow,
      clipMargin: getComputedStyle(inner).overflowClipMargin || 'unsupported',
      wrapperHeight: wrapper.getBoundingClientRect().height,
      innerRect: {top: ir.top, bottom: ir.bottom, height: ir.height},
      undoRect: {top: ur.top, bottom: ur.bottom, height: ur.height},
      toastOpacity: Number(getComputedStyle(toast).opacity),
      point,
      pointInsideInner: point.y >= ir.top && point.y <= ir.bottom,
      hitTag: hit?.tagName ?? null,
      hitLabel: hit?.getAttribute('aria-label') ?? null,
      hitText: hit?.innerText?.trim() ?? null,
      hitIsUndo: hit === undo || undo.contains(hit),
    };
  }, EXPECT_OVERFLOW);

  await page.mouse.click(geometry.point.x, geometry.point.y);
  await page.waitForTimeout(50);
  const result = {
    ...geometry,
    undoConsoleFired: consoleMessages.some(message => message.includes('Undo!')),
    consoleMessages,
    pageErrors: sensorErrors,
  };
  if (
    result.observedOverflow !== EXPECT_OVERFLOW ||
    result.clipMargin !== EXPECT_CLIP_MARGIN ||
    sensorErrors.length
  ) {
    throw new Error(`sensor failure: ${JSON.stringify(result)}`);
  }
  fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`);
  row('exit-action', {
    overflow: result.observedOverflow,
    clipMargin: result.clipMargin,
    wrapperHeight: result.wrapperHeight.toFixed(2),
    opacity: result.toastOpacity.toFixed(3),
    insideClipBox: result.pointInsideInner,
    hitUndo: result.hitIsUndo,
    fired: result.undoConsoleFired,
  });
  await browser.close();
})().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
