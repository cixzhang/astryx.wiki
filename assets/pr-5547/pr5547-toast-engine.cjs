// Cross-engine paint probe for overflow-clip-margin in Astryx PR #5547.
// Usage: ENGINE=webkit SB_PORT=6254 EXPECT_OVERFLOW=hidden|clip EXPECT_CLIP_MARGIN=0px|32px OUT=<json> node pr5547-toast-engine.cjs
const fs = require('fs');
const path = require('path');
const ROOT = process.env.ROOT;
const {PNG} = require(path.join(ROOT, 'node_modules/pngjs'));
const {openStory, row} = require('./lib.cjs');
const STORY = 'core-toast--default';
const PORT = Number(process.env.SB_PORT || 6254);
const ENGINE = process.env.ENGINE || 'webkit';
const EXPECT_OVERFLOW = process.env.EXPECT_OVERFLOW;
const EXPECT_CLIP_MARGIN = process.env.EXPECT_CLIP_MARGIN;
const OUT = process.env.OUT;
if (!EXPECT_OVERFLOW || !EXPECT_CLIP_MARGIN || !OUT) throw new Error('EXPECT_OVERFLOW, EXPECT_CLIP_MARGIN, and OUT are required');

(async () => {
  const {browser, page, sensorErrors} = await openStory(ENGINE, STORY, {
    port: PORT,
    viewport: {width: 900, height: 520},
    globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
    waitUntil: 'domcontentloaded',
    gotoTimeout: 120000,
    ready: () => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Show toast'),
  });
  const browserVersion = browser.version();
  await page.getByRole('button', {name: 'Show toast'}).click();
  await page.waitForFunction(
    ({overflow, clipMarginExpected}) => {
      const toast = document.querySelector('.astryx-toast');
      const inner = toast?.closest('[data-toast-id]')?.firstElementChild;
      if (!toast || !inner || document.getAnimations().some(a => a.playState === 'running')) return false;
      const style = getComputedStyle(inner);
      const observedClipMargin = style.overflowClipMargin || 'unsupported';
      return style.overflow === overflow && observedClipMargin === clipMarginExpected;
    },
    {overflow: EXPECT_OVERFLOW, clipMarginExpected: EXPECT_CLIP_MARGIN},
    {timeout: 15000},
  );
  const geometry = await page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    const inner = toast.closest('[data-toast-id]').firstElementChild;
    const rect = toast.getBoundingClientRect();
    const style = getComputedStyle(inner);
    return {
      toast: {left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height},
      overflow: style.overflow,
      clipMargin: style.overflowClipMargin || 'unsupported',
      cssSupportsClipMargin: CSS.supports('overflow-clip-margin', '32px'),
      shadow: getComputedStyle(toast).boxShadow,
    };
  });
  const png = PNG.sync.read(await page.screenshot());
  const x = Math.floor((geometry.toast.left + geometry.toast.right) / 2);
  const rows = [];
  for (let offset = 1; offset <= 15; offset++) {
    const y = Math.floor(geometry.toast.bottom) + offset;
    if (y >= png.height) break;
    const i = (y * png.width + x) * 4;
    rows.push({offset, rgb: [png.data[i], png.data[i + 1], png.data[i + 2]]});
  }
  const result = {
    engine: ENGINE,
    browserVersion,
    story: STORY,
    globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
    ...geometry,
    rowsBelowCard: rows,
    nonWhiteRows: rows.filter(row => row.rgb.some(channel => channel < 253)).length,
    pageErrors: sensorErrors,
  };
  if (geometry.overflow !== EXPECT_OVERFLOW || geometry.clipMargin !== EXPECT_CLIP_MARGIN || sensorErrors.length) {
    throw new Error(`sensor failure: ${JSON.stringify(result)}`);
  }
  fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`);
  row('engine-paint', {engine: ENGINE, overflow: geometry.overflow, clipMargin: geometry.clipMargin, nonWhiteRows: result.nonWhiteRows});
  await browser.close();
})().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
