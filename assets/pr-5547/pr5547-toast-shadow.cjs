// Decisive visual and clipping-boundary probe for Astryx PR #5547.
//
// Usage:
//   SB_PORT=6254 ROOT=<worktree> EXPECT_SHA=<sha> ARM=before|after \
//     EXPECT_OVERFLOW=hidden|clip EXPECT_CLIP_MARGIN=0px|32px \
//     EXPECT_MIN_HEIGHT=auto|0px OUT=<directory> node pr5547-toast-shadow.cjs
const fs = require('fs');
const path = require('path');
const {
  openStory,
  captureWithSensors,
  row,
} = require('./lib.cjs');

const STORY = 'core-toast--default';
const PORT = Number(process.env.SB_PORT || 6254);
const ROOT = process.env.ROOT;
const SHA = process.env.EXPECT_SHA;
const ARM = process.env.ARM;
const EXPECT_OVERFLOW = process.env.EXPECT_OVERFLOW;
const EXPECT_CLIP_MARGIN = process.env.EXPECT_CLIP_MARGIN;
const EXPECT_MIN_HEIGHT = process.env.EXPECT_MIN_HEIGHT;
const OUT = process.env.OUT;

for (const [name, value] of Object.entries({
  ROOT,
  SHA,
  ARM,
  EXPECT_OVERFLOW,
  EXPECT_CLIP_MARGIN,
  EXPECT_MIN_HEIGHT,
  OUT,
})) {
  if (!value) {
    throw new Error(`missing ${name}`);
  }
}
fs.mkdirSync(OUT, {recursive: true});

const globals = {
  astryxTheme: 'neutral',
  colorMode: 'light',
  direction: 'ltr',
};

async function readRestState(page) {
  return page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    return {
      text: toast?.innerText.trim() ?? null,
      role: toast?.getAttribute('role') ?? null,
      ariaLive: toast?.getAttribute('aria-live') ?? null,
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
        button => button.innerText.trim() === 'Show toast',
      ),
  });

  await page.getByRole('button', {name: 'Show toast'}).click();
  await page.waitForFunction(
    ({overflow, clipMargin, minHeight}) => {
      const toast = document.querySelector('.astryx-toast');
      const inner = toast?.closest('[data-toast-id]')?.firstElementChild;
      if (!toast || !inner || toast.innerText.trim() !== 'This is an info toast') {
        return false;
      }
      const style = getComputedStyle(inner);
      return (
        style.overflow === overflow &&
        style.overflowClipMargin === clipMargin &&
        style.minHeight === minHeight &&
        document.getAnimations().filter(animation => animation.playState === 'running')
          .length === 0
      );
    },
    {
      overflow: EXPECT_OVERFLOW,
      clipMargin: EXPECT_CLIP_MARGIN,
      minHeight: EXPECT_MIN_HEIGHT,
    },
    {timeout: 15000},
  );

  const expectedState = {
    text: 'This is an info toast',
    role: 'status',
    ariaLive: 'polite',
    dismissCount: 1,
  };

  const outputPath = path.join(OUT, `${ARM}__toast-shadow.png`);
  const receipt = await captureWithSensors(page, outputPath, {
    label: `${ARM}: stock Toast shadow`,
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
    screenshot: {clip: {x: 450, y: 390, width: 450, height: 130}},
  });

  const measurement = await page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    const wrapper = toast.closest('[data-toast-id]');
    const inner = wrapper.firstElementChild;
    const toastRect = toast.getBoundingClientRect();
    const innerRect = inner.getBoundingClientRect();
    const style = getComputedStyle(toast);
    const innerStyle = getComputedStyle(inner);
    return {
      toastRect: {
        left: toastRect.left,
        top: toastRect.top,
        right: toastRect.right,
        bottom: toastRect.bottom,
        width: toastRect.width,
        height: toastRect.height,
      },
      innerRect: {
        left: innerRect.left,
        top: innerRect.top,
        right: innerRect.right,
        bottom: innerRect.bottom,
        width: innerRect.width,
        height: innerRect.height,
      },
      boxShadow: style.boxShadow,
      wrapperOverflow: innerStyle.overflow,
      clipMargin: innerStyle.overflowClipMargin,
      minHeight: innerStyle.minHeight,
      viewportPopoverOpen: wrapper.parentElement.matches(':popover-open'),
      viewportOverflow: getComputedStyle(wrapper.parentElement).overflow,
      wrapperPointerEvents: getComputedStyle(wrapper).pointerEvents,
    };
  });
  fs.writeFileSync(
    path.join(OUT, `${ARM}__rest-measurement.json`),
    `${JSON.stringify(measurement, null, 2)}\n`,
  );
  row(`${ARM}/rest`, {
    overflow: measurement.wrapperOverflow,
    clipMargin: measurement.clipMargin,
    shadow: measurement.boxShadow,
    popover: measurement.viewportPopoverOpen,
  });
  await browser.close();
})().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
