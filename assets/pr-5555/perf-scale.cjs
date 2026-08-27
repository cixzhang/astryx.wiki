const fs = require('fs');
const path = require('path');
const {openStory, row} = require(
  process.env.HOME + '/astryx/probe-kit/lib.cjs',
);

const PORT = Number(process.env.SB_PORT || 6555);
const LABEL = process.env.BUILD_LABEL;
const OUT = process.env.OUT;
if (!LABEL || !OUT) throw new Error('BUILD_LABEL and OUT are required');

(async () => {
  const result = {};
  for (const count of [1, 6, 20]) {
    const story = `review-pr5555--render-scale-${count}`;
    const {browser, page} = await openStory('chromium', story, {
      port: PORT,
      waitUntil: 'domcontentloaded',
      viewport: {width: 700, height: 500},
      globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
      ready: () => document.querySelector('input[role="combobox"]') != null,
    });
    await page.evaluate(() => window.__review5555?.resetTokenRenders());
    const input = page.locator('input[role="combobox"]');
    await input.fill('app');
    await page.waitForFunction(
      key => window.__review5555?.pending[key] != null,
      `scale-${count}`,
    );
    await page.waitForTimeout(100);
    const start = await page.evaluate(() => window.__review5555?.tokenRenders ?? -1);
    await page.evaluate(key => {
      const state = window.__review5555;
      const resolve = state?.pending[key];
      if (state != null) delete state.pending[key];
      resolve?.();
    }, `scale-${count}`);
    await page.waitForTimeout(150);
    const total = await page.evaluate(() => window.__review5555?.tokenRenders ?? -1);
    result[count] = {start, settle: total - start, total};
    await browser.close();
  }
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`);
  row(`${LABEL} token renders`, Object.fromEntries(
    Object.entries(result).map(([n, v]) => [`N=${n}`, `${v.start}+${v.settle}`]),
  ));
})();
