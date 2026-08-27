const fs = require('fs');
const {openStory, row} = require(process.env.HOME + '/astryx/probe-kit/lib.cjs');

const PORT = Number(process.env.SB_PORT || 6555);
const LABEL = process.env.BUILD_LABEL;
const OUT = process.env.OUT;
if (!LABEL || !OUT) throw new Error('BUILD_LABEL and OUT are required');

async function renderCounts() {
  const result = {};
  for (const field of ['typeahead', 'tokenizer']) {
    const {browser, page} = await openStory('chromium', 'review-pr5555--render-counts', {
      port: PORT,
      waitUntil: 'domcontentloaded',
      viewport: {width: 700, height: 500},
      globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
      ready: () => document.querySelectorAll('input[role="combobox"]').length === 2,
    });
    await page.evaluate(() => window.__review5555?.resetCommits());
    const input = page.locator(`[data-review-field="count-${field}"] input[role="combobox"]`);
    await input.fill('app');
    await page.waitForFunction(key => window.__review5555?.pending[key] != null, `count-${field}`);
    await page.waitForTimeout(100);
    const started = await page.evaluate(() => ({...(window.__review5555?.commits ?? {})}));
    await page.evaluate(key => {
      const state = window.__review5555;
      const resolve = state?.pending[key];
      if (state != null) delete state.pending[key];
      resolve?.();
    }, `count-${field}`);
    await page.waitForTimeout(150);
    const settled = await page.evaluate(() => ({...(window.__review5555?.commits ?? {})}));
    result[field] = {
      startCommits: started[field] ?? 0,
      settleCommits: (settled[field] ?? 0) - (started[field] ?? 0),
      totalCommits: settled[field] ?? 0,
    };
    await browser.close();
  }
  return result;
}

async function tokenScale() {
  const result = {};
  for (const count of [1, 6, 20]) {
    const {browser, page} = await openStory('chromium', `review-pr5555--render-scale-${count}`, {
      port: PORT,
      waitUntil: 'domcontentloaded',
      viewport: {width: 700, height: 500},
      globals: {astryxTheme: 'neutral', colorMode: 'light', direction: 'ltr'},
      ready: () => document.querySelector('input[role="combobox"]') != null,
    });
    await page.evaluate(() => window.__review5555?.resetTokenRenders());
    await page.locator('input[role="combobox"]').fill('app');
    await page.waitForFunction(key => window.__review5555?.pending[key] != null, `scale-${count}`);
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
  return result;
}

(async () => {
  const result = {renderCounts: await renderCounts(), tokenScale: await tokenScale()};
  fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`);
  row(`${LABEL} renders`, result.renderCounts);
  row(`${LABEL} token scale`, result.tokenScale);
})();
