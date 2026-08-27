const fs = require('fs');
const path = require('path');
const {PNG} = require(path.join(process.env.ROOT, 'node_modules/pngjs'));
const {
  openStory,
  captureWithSensors,
  row,
} = require(path.join(process.env.HOME, 'astryx/probe-kit/lib.cjs'));

const ENGINE = process.env.ENGINE;
const PORT = Number(process.env.SB_PORT);
const ROOT = process.env.ROOT;
const SHA = process.env.EXPECT_SHA;
const LABEL = process.env.ARM;
const OUT = process.env.OUT;
const EXPECT_SETTLED_OVERFLOW = process.env.EXPECT_SETTLED_OVERFLOW || 'visible';
const MIN_SHADOW_ROWS = Number(process.env.MIN_SHADOW_ROWS ?? 8);
const STORY = 'core-toast--default';
const globals = {
  astryxTheme: 'neutral',
  colorMode: 'light',
  direction: 'ltr',
};

for (const [name, value] of Object.entries({ENGINE, PORT, ROOT, SHA, LABEL, OUT})) {
  if (!value) throw new Error(`missing ${name}`);
}
fs.mkdirSync(OUT, {recursive: true});

async function restState(page) {
  return page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    const wrapper = toast?.closest('[data-toast-id]');
    const inner = wrapper?.firstElementChild;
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
  const {browser, page, sensorErrors} = await openStory(ENGINE, STORY, {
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
  await page.evaluate(() => {
    window.__toastTransitionEvents = [];
    document.addEventListener(
      'transitionend',
      event => {
        const wrapper = event.target?.closest?.('[data-toast-id]');
        if (wrapper) {
          window.__toastTransitionEvents.push({
            propertyName: event.propertyName,
            elapsedTime: event.elapsedTime,
            overflow: getComputedStyle(wrapper.firstElementChild).overflow,
          });
        }
      },
      true,
    );
  });

  await page.getByRole('button', {name: 'Show toast'}).click();
  await page.waitForSelector('.astryx-toast');
  const entry = await page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    const wrapper = toast?.closest('[data-toast-id]');
    const inner = wrapper?.firstElementChild;
    return {
      overflow: inner ? getComputedStyle(inner).overflow : null,
      pointerEvents: wrapper ? getComputedStyle(wrapper).pointerEvents : null,
    };
  });
  if (entry.overflow !== 'hidden') {
    throw new Error(`entry clip sensor failed: ${JSON.stringify(entry)}`);
  }

  await page.waitForFunction(
    expectedOverflow => {
      const toast = document.querySelector('.astryx-toast');
      const inner = toast?.closest('[data-toast-id]')?.firstElementChild;
      return (
        inner &&
        getComputedStyle(inner).overflow === expectedOverflow &&
        document.getAnimations().every(animation => animation.playState !== 'running')
      );
    },
    EXPECT_SETTLED_OVERFLOW,
  );

  const expectedState = {
    text: 'This is an info toast',
    role: 'status',
    ariaLive: 'polite',
    dismissCount: 1,
  };
  const shot = path.join(OUT, `${LABEL}__${ENGINE}__toast-shadow.png`);
  const receipt = await captureWithSensors(page, shot, {
    label: `${LABEL}: ${ENGINE} settled Toast shadow`,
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
    readState: restState,
    sensorErrors,
    screenshot: {clip: {x: 0, y: 390, width: 450, height: 130}},
  });

  const geometry = await page.evaluate(() => {
    const toast = document.querySelector('.astryx-toast');
    const wrapper = toast.closest('[data-toast-id]');
    const inner = wrapper.firstElementChild;
    const rect = toast.getBoundingClientRect();
    const innerStyle = getComputedStyle(inner);
    return {
      toast: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      overflow: innerStyle.overflow,
      clipMargin: innerStyle.overflowClipMargin || 'unsupported',
      cssSupportsClipMargin: CSS.supports('overflow-clip-margin', '32px'),
      shadow: getComputedStyle(toast).boxShadow,
      pointerEvents: getComputedStyle(wrapper).pointerEvents,
      transitionEvents: window.__toastTransitionEvents,
    };
  });
  const png = PNG.sync.read(await page.screenshot());
  const x = Math.floor((geometry.toast.left + geometry.toast.right) / 2);
  const rows = [];
  for (let offset = 1; offset <= 15; offset++) {
    const y = Math.floor(geometry.toast.bottom) + offset;
    const i = (y * png.width + x) * 4;
    rows.push({offset, rgb: [png.data[i], png.data[i + 1], png.data[i + 2]]});
  }
  const nonWhiteRows = rows.filter(sample => sample.rgb.some(channel => channel < 253)).length;
  const result = {
    engine: ENGINE,
    browserVersion: browser.version(),
    story: STORY,
    build: receipt.build,
    entry,
    ...geometry,
    rowsBelowCard: rows,
    nonWhiteRows,
    pageErrors: sensorErrors,
  };
  if (
    geometry.overflow !== EXPECT_SETTLED_OVERFLOW ||
    geometry.pointerEvents !== 'auto' ||
    !geometry.transitionEvents.some(event => event.propertyName === 'grid-template-rows') ||
    nonWhiteRows < MIN_SHADOW_ROWS ||
    sensorErrors.length
  ) {
    throw new Error(`paint sensor failure: ${JSON.stringify(result)}`);
  }
  const output = path.join(OUT, `${LABEL}__${ENGINE}__paint.json`);
  fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);
  row(`${LABEL}/${ENGINE}`, {
    version: result.browserVersion,
    entry: entry.overflow,
    settled: geometry.overflow,
    shadowRows: `${nonWhiteRows}/15`,
    gridTransition: 'observed',
  });
  await browser.close();
})().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
