const fs = require('fs');
const path = require('path');
const {
  openStory,
  captureWithSensors,
  playwright,
  storyUrl,
} = require(process.env.HOME + '/astryx/probe-kit/lib.cjs');

const PORT = Number(process.env.SB_PORT);
const ROOT = process.env.BUILD_ROOT;
const SHA = process.env.SHA;
const ARM = process.env.ARM;
const OUT = process.env.OUT;
if (!PORT || !ROOT || !SHA || !ARM || !OUT) {
  throw new Error('SB_PORT, BUILD_ROOT, SHA, ARM, OUT are required');
}
fs.mkdirSync(OUT, {recursive: true});

const globals = {
  astryxTheme: 'neutral',
  colorMode: 'light',
  direction: 'ltr',
};
const expectedBase = {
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
  runningAnimations: 0,
  state: {
    dialogName: 'Pane details',
    open: true,
    paneText: 'Scrollable pane content',
    trigger: 'Open pane drawer (1)',
  },
};

const readCommonState = page =>
  page.evaluate(() => {
    const dialog = document.querySelector('.astryx-drawer');
    const pane = document.querySelector('[data-review-pane="scroll"]');
    const trigger = [...document.querySelectorAll('button')].find(button =>
      button.innerText.startsWith('Open pane drawer'),
    );
    return {
      dialogName: dialog?.getAttribute('aria-label') ?? null,
      open: dialog?.hasAttribute('open') ?? false,
      paneText:
        [...(pane?.querySelectorAll('span') ?? [])]
          .map(element => element.innerText.trim())
          .find(text => text === 'Scrollable pane content') ?? null,
      trigger: trigger?.innerText.trim() ?? null,
    };
  });

async function openScrollable({rtl = false} = {}) {
  const {browser, page, sensorErrors} = await openStory(
    'chromium',
    'review-5550--scrollable-pane',
    {
      port: PORT,
      viewport: {width: 900, height: 520},
      globals: {...globals, ...(rtl ? {direction: 'rtl'} : {})},
      rtl,
      waitUntil: 'domcontentloaded',
      ready: () =>
        document.querySelector('[data-review-pane="scroll"]') != null &&
        [...document.querySelectorAll('button')].some(button =>
          button.innerText.startsWith('Open pane drawer'),
        ),
    },
  );
  await page.getByRole('button', {name: /^Open pane drawer/}).click();
  await page.waitForFunction(
    () => document.querySelector('.astryx-drawer')?.hasAttribute('open') === true,
  );
  await page.waitForTimeout(650);
  return {browser, page, sensorErrors};
}

async function captureVisuals(result) {
  const {browser, page, sensorErrors} = await openScrollable();
  try {
    await captureWithSensors(
      page,
      path.join(OUT, `control-open__${ARM}.png`),
      {
        label: `${ARM} — open pane drawer control`,
        buildRoot: ROOT,
        expectedSha: SHA,
        story: 'review-5550--scrollable-pane',
        target: '.astryx-drawer',
        surface: 'body',
        expected: expectedBase,
        readState: readCommonState,
        sensorErrors,
        screenshot: {fullPage: true},
      },
    );

    const builtInClose = page.locator('button[aria-label="Close"]');
    await builtInClose.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await page.waitForTimeout(100);
    const focus = await page.evaluate(() => {
      const active = document.activeElement;
      const pane = document.querySelector('[data-review-pane="scroll"]');
      const dialog = document.querySelector('.astryx-drawer');
      const scrim = pane?.querySelector('button[aria-hidden="true"]');
      const trigger = [...document.querySelectorAll('button')].find(button =>
        button.innerText.startsWith('Open pane drawer'),
      );
      const r = trigger?.getBoundingClientRect();
      const hit = r
        ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        : null;
      return {
        tag: active?.tagName ?? null,
        name:
          active?.getAttribute('aria-label') ?? active?.innerText?.trim() ?? null,
        inDialog: !!(active && dialog?.contains(active)),
        inPane: !!(active && pane?.contains(active)),
        isUnderlyingTrigger: active === trigger,
        scrimPresent: !!scrim,
        pointerHitTag: hit?.tagName ?? null,
        pointerHitAriaHidden: hit?.getAttribute('aria-hidden') ?? null,
      };
    });
    result.focus = focus;

    await captureWithSensors(
      page,
      path.join(OUT, `focus-reverse-tab__${ARM}.png`),
      {
        label: `${ARM} — reverse Tab from bounded drawer close`,
        buildRoot: ROOT,
        expectedSha: SHA,
        story: 'review-5550--scrollable-pane',
        target: '.astryx-drawer',
        surface: 'body',
        expected: expectedBase,
        readState: readCommonState,
        sensorErrors,
        screenshot: {fullPage: true},
      },
    );

    if (focus.isUnderlyingTrigger) {
      await page.keyboard.press('Enter');
      await page.waitForFunction(() =>
        [...document.querySelectorAll('button')].some(
          button => button.innerText.trim() === 'Open pane drawer (2)',
        ),
      );
      result.focus.keyboardActivatedBehindScrim = true;
    } else {
      result.focus.keyboardActivatedBehindScrim = false;
    }
  } finally {
    await browser.close();
  }
}

async function measureScrollAndResize(result) {
  const {browser, page} = await openScrollable();
  try {
    const readGeometry = () =>
      page.evaluate(() => {
        const pane = document.querySelector('[data-review-pane="scroll"]');
        const dialog = document.querySelector('.astryx-drawer');
        const wrapper = dialog?.parentElement;
        const roundRect = element => {
          const r = element.getBoundingClientRect();
          return {
            x: +r.x.toFixed(2),
            y: +r.y.toFixed(2),
            width: +r.width.toFixed(2),
            height: +r.height.toFixed(2),
            bottom: +r.bottom.toFixed(2),
          };
        };
        const pr = pane.getBoundingClientRect();
        const dr = dialog.getBoundingClientRect();
        return {
          pane: roundRect(pane),
          dialog: roundRect(dialog),
          wrapper: roundRect(wrapper),
          scrollTop: pane.scrollTop,
          visibleDialogHeight: +Math.max(
            0,
            Math.min(pr.bottom, dr.bottom) - Math.max(pr.top, dr.top),
          ).toFixed(2),
        };
      });
    result.geometryAtOpen = await readGeometry();
    await page.evaluate(() => {
      document.querySelector('[data-review-pane="scroll"]').scrollTop = 140;
    });
    await page.waitForTimeout(100);
    result.geometryAfterScroll = await readGeometry();

    await page.evaluate(() => {
      document.querySelector('[data-review-pane="scroll"]').style.width = '300px';
      document.querySelector('[data-review-pane="scroll"]').scrollTop = 0;
    });
    await page.waitForTimeout(100);
    result.wideViewportNarrowPane = await readGeometry();
    await page.setViewportSize({width: 600, height: 520});
    await page.waitForTimeout(100);
    result.narrowViewportNarrowPane = await readGeometry();
  } finally {
    await browser.close();
  }
}

async function measureReplacement(result) {
  const {browser, page} = await openStory(
    'chromium',
    'review-5550--container-replacement',
    {
      port: PORT,
      viewport: {width: 900, height: 520},
      globals,
      waitUntil: 'domcontentloaded',
      ready: () => document.querySelector('[data-review-pane="first"]') != null,
    },
  );
  try {
    await page.waitForTimeout(650);
    const read = () =>
      page.evaluate(() => {
        const first = document.querySelector('[data-review-pane="first"]');
        const second = document.querySelector('[data-review-pane="second"]');
        const dialog = document.querySelector('.astryx-drawer');
        return {
          globalDialogs: document.querySelectorAll('.astryx-drawer').length,
          dialogOpen: dialog?.hasAttribute('open') ?? false,
          inFirst: !!(first && dialog && first.contains(dialog)),
          inSecond: !!(second && dialog && second.contains(dialog)),
        };
      });
    result.replacementBefore = await read();
    await page.getByRole('button', {name: 'Replace container'}).evaluate(element => element.click());
    await page.waitForTimeout(300);
    result.replacementAfter = await read();
  } finally {
    await browser.close();
  }
}

async function measureStack(result) {
  const {browser, page} = await openStory(
    'chromium',
    'review-5550--stacked-pane',
    {
      port: PORT,
      viewport: {width: 900, height: 520},
      globals,
      waitUntil: 'domcontentloaded',
      ready: () => document.querySelector('[data-review-pane="stack"]') != null,
    },
  );
  try {
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('.astryx-drawer')].filter(dialog =>
          dialog.hasAttribute('open'),
        ).length === 2,
    );
    await page.waitForTimeout(650);
    result.stackBefore = await page.evaluate(() =>
      [...document.querySelectorAll('.astryx-drawer')].map(dialog => ({
        name: dialog.getAttribute('aria-label'),
        open: dialog.hasAttribute('open'),
        z: getComputedStyle(dialog).zIndex,
      })),
    );
    const inner = page.locator('.astryx-drawer[aria-label="Inner details"]');
    await inner.press('Escape');
    await page.waitForTimeout(650);
    result.stackAfterEscape = await page.evaluate(() =>
      [...document.querySelectorAll('.astryx-drawer')].map(dialog => ({
        name: dialog.getAttribute('aria-label'),
        open: dialog.hasAttribute('open'),
      })),
    );
  } finally {
    await browser.close();
  }
}

async function measureRtl(result) {
  const {browser, page} = await openScrollable({rtl: true});
  try {
    result.rtl = await page.evaluate(() => {
      const pane = document.querySelector('[data-review-pane="scroll"]');
      const dialog = document.querySelector('.astryx-drawer');
      const pr = pane.getBoundingClientRect();
      const dr = dialog.getBoundingClientRect();
      return {
        direction: getComputedStyle(dialog).direction,
        paneLeft: +pr.left.toFixed(2),
        paneRight: +pr.right.toFixed(2),
        dialogLeft: +dr.left.toFixed(2),
        dialogRight: +dr.right.toFixed(2),
        gapAtInlineEnd: +(dr.left - pr.left).toFixed(2),
      };
    });
  } finally {
    await browser.close();
  }
}

async function measurePerf(result) {
  result.perf = {};
  const browser = await playwright.chromium.launch();
  try {
    for (const count of [1, 3, 10]) {
      const page = await browser.newPage({viewport: {width: 900, height: 520}});
      await page.addInitScript(() => {
        window.__review5550PaneGcs = 0;
        const original = window.getComputedStyle;
        window.getComputedStyle = function (element, pseudo) {
          if (element?.hasAttribute?.('data-review-pane')) {
            window.__review5550PaneGcs += 1;
          }
          return original.call(window, element, pseudo);
        };
      });
      await page.goto(
        storyUrl(`review-5550--perf-${count}`, PORT, globals),
        {waitUntil: 'domcontentloaded'},
      );
      await page.waitForFunction(
        expected =>
          document.querySelectorAll('[data-review-pane^="perf-"]').length ===
          expected,
        count,
      );
      await page.waitForTimeout(400);
      result.perf[count] = await page.evaluate(() => ({
        profilerEvents: window.__review5550Profiler ?? [],
        profilerCount: (window.__review5550Profiler ?? []).length,
        paneGetComputedStyleCalls: window.__review5550PaneGcs ?? 0,
        dialogsInDocument: document.querySelectorAll('.astryx-drawer').length,
      }));
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  const result = {arm: ARM, root: ROOT, sha: SHA, port: PORT};
  await captureVisuals(result);
  await measureScrollAndResize(result);
  await measureReplacement(result);
  await measureStack(result);
  await measureRtl(result);
  await measurePerf(result);
  fs.writeFileSync(
    path.join(OUT, `result__${ARM}.json`),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  console.log(JSON.stringify(result, null, 2));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
