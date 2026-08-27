const fs = require('fs');
const path = require('path');
const {openStory, captureWithSensors, row} = require(process.env.HOME + '/astryx/probe-kit/lib.cjs');

const PORT = Number(process.env.SB_PORT || 6555);
const ROOT = process.env.BUILD_ROOT;
const SHA = process.env.BUILD_SHA;
const LABEL = process.env.BUILD_LABEL;
const OUT = process.env.OUT;
const EXPECT_OVERLAP = process.env.EXPECT_OVERLAP === 'true';
if (!ROOT || !SHA || !LABEL || !OUT) throw new Error('missing env');

async function readState(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-review-field="typeahead"]');
    const input = root?.querySelector('input[role="combobox"]');
    const statuses = [...(root?.querySelectorAll('[role="status"]') ?? [])];
    const spinner = statuses.find(el => el.getBoundingClientRect().width >= 8);
    const clear = [...(root?.querySelectorAll('button') ?? [])].find(el => /clear/i.test(el.getAttribute('aria-label') ?? ''));
    if (!(input instanceof HTMLInputElement) || !(spinner instanceof HTMLElement) || !(clear instanceof HTMLElement)) return null;
    const ir = input.getBoundingClientRect();
    const sr = spinner.getBoundingClientRect();
    const cr = clear.getBoundingClientRect();
    const style = getComputedStyle(input);
    const contentEnd = ir.right - parseFloat(style.paddingRight);
    return {
      query: input.value,
      pending: window.__review5555?.pending.typeahead != null,
      focused: document.activeElement === input,
      ariaBusy: input.getAttribute('aria-busy'),
      spinnerClearOverlap: Math.max(0, Math.min(sr.right, cr.right) - Math.max(sr.left, cr.left)),
      textCovered: Math.min(sr.left, cr.left) < contentEnd,
    };
  });
}

(async () => {
  fs.mkdirSync(OUT, {recursive: true});
  const {browser, page, sensorErrors} = await openStory('chromium', 'review-pr5555--busy-pair', {
    port: PORT,
    waitUntil: 'domcontentloaded',
    viewport: {width: 420, height: 430},
    globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
    ready: () => document.querySelector('[data-review-field="typeahead"] input[role="combobox"]') != null,
  });
  const section = page.locator('[data-review-field="typeahead"]');
  await section.locator('[data-testid="review-typeahead"]').click();
  const input = section.locator('input[role="combobox"]');
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-review-field="typeahead"] input[role="combobox"]');
    return el instanceof HTMLInputElement && el.getBoundingClientRect().width > 100;
  });
  await input.fill('abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJ');
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-review-field="typeahead"] input[role="combobox"]');
    return el instanceof HTMLInputElement &&
      el.value === 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJ' &&
      window.__review5555?.pending.typeahead != null;
  });
  await input.focus();
  await input.evaluate(el => el.setSelectionRange(el.value.length, el.value.length));
  await page.waitForTimeout(100);
  const expectedState = {
    query: 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJ',
    pending: true,
    focused: true,
    ariaBusy: 'true',
    spinnerClearOverlap: 0,
    textCovered: EXPECT_OVERLAP,
  };
  const output = path.join(OUT, `${LABEL}__typeahead-busy.png`);
  await captureWithSensors(page, output, {
    label: `${LABEL} Typeahead busy`,
    buildRoot: ROOT,
    expectedSha: SHA,
    story: 'review-pr5555--busy-pair',
    target: '[data-review-field="typeahead"]',
    surface: '[data-review-root="busy-pair"]',
    expected: {
      globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
      themeAttr: 'neutral', colorMode: 'light', direction: 'ltr',
      viewport: {width: 420, height: 430, dpr: 1},
      media: {forcedColors: false, reducedMotion: false, coarsePointer: false, hover: true},
      targetCount: 1, state: expectedState, surfaceClass: 'light',
    },
    readState,
    sensorErrors,
  });
  const state = await readState(page);
  fs.writeFileSync(path.join(OUT, `${LABEL}__typeahead-busy.state.json`), `${JSON.stringify(state, null, 2)}\n`);
  row(`${LABEL} Typeahead`, state);
  await browser.close();
})();
