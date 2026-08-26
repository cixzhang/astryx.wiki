// Copyright (c) Meta Platforms, Inc. and affiliates.
// PR #3938 R16c — sensor tests. Every assertion is written from the contract
// BEFORE it is observed, and no expectation is loosened to match output.
//
// Contract under test (ruling 4 + the current acceptance):
//   T1  inline full bleed + label compensation, both from container vars
//   T2  the active-tab underline is docked on the header divider
//   T3  the ghost panel toggle stays centred on the tab row
//   T4  prop-false / prop-absent defaults are unchanged
//   T5  RTL matches LTR, and every padding step behaves
const assert = require('node:assert');
const {chromium} = require('playwright');
const {measure} = require('./tabrow-3938-r16c.cjs');

const TV_PORT = 6316;
const SB_PORT = 6317;
const STORY = 'core-tablist--full-bleed-geometry';

const results = [];
let failed = 0;

function check(name, fn) {
  try {
    fn();
    results.push(`PASS  ${name}`);
  } catch (e) {
    failed++;
    results.push(`FAIL  ${name}  — ${e.message}`);
  }
}

// A stop's own inline padding is 12px (--spacing-3). A container padded less
// than that has nothing left to give back, so the label stays at the stop's
// normal inset: this is the accepted arm-E clamp, stated as a formula rather
// than as four observed numbers.
const STOP_INLINE_PADDING = 12;
const expectedLabelDelta = pad => Math.max(STOP_INLINE_PADDING - pad, 0);

async function templateMatrix() {
  const rows = [];
  for (const dir of ['ltr', 'rtl']) {
    rows.push({pad: 16, dir, ...(await measure({port: TV_PORT, dir}))});
  }
  for (const pad of [0, 8, 24]) {
    rows.push({
      pad,
      dir: 'ltr',
      ...(await measure({port: TV_PORT, dir: 'ltr', headerPadProbe: pad})),
    });
  }
  for (const row of rows) {
    const at = `real template · pad=${row.pad} · ${row.dir}`;
    // T1
    check(`T1 box reaches the container edge — ${at}`, () =>
      assert.ok(Math.abs(row.navBoxStartFromContainerBox) <= 0.5, `navBoxStart=${row.navBoxStartFromContainerBox}`),
    );
    check(`T1 first label lands on the content inset — ${at}`, () =>
      assert.ok(
        Math.abs(row.firstLabelVsContentInset - expectedLabelDelta(row.pad)) <= 0.5,
        `expected ${expectedLabelDelta(row.pad)}, got ${row.firstLabelVsContentInset}`,
      ),
    );
    // T2 — the indicator meets the divider; it may overlap it by its own 1px
    // hairline, but it may never sit above it.
    check(`T2 underline docked on the header divider — ${at}`, () =>
      assert.ok(
        row.underlineToDividerGap <= 0.5,
        `underline sits ${row.underlineToDividerGap}px above the divider`,
      ),
    );
    // T3
    check(`T3 ghost stays centred on the tab row — ${at}`, () =>
      assert.ok(Math.abs(row.ghostVsTabMidDelta) <= 0.5, `delta=${row.ghostVsTabMidDelta}`),
    );
    check(`T3 ghost keeps the content inset — ${at}`, () =>
      assert.ok(Math.abs(row.ghostEndVsContentInset) <= 0.5, `inset=${row.ghostEndVsContentInset}`),
    );
    // TabMenu is the template's own last stop; assert the fixture, so a
    // template edit that drops it cannot silently weaken every row above.
    check(`fixture still ends in a TabMenu — ${at}`, () =>
      assert.ok(row.lastStopIsMenu && row.stopCount === 4, JSON.stringify({m: row.lastStopIsMenu, n: row.stopCount})),
    );
  }
  // T5 — RTL is not "close to" LTR, it is the same logical geometry.
  const [ltr, rtl] = rows;
  for (const key of [
    'navBoxStartFromContainerBox',
    'firstLabelVsContentInset',
    'underlineToDividerGap',
    'ghostVsTabMidDelta',
    'ghostEndVsContentInset',
    'headerHeight',
  ]) {
    check(`T5 RTL equals LTR — ${key}`, () =>
      assert.strictEqual(rtl[key], ltr[key]),
    );
  }
  return rows;
}

// hug and fill, with a real fragment-rendering TabMenu as the fill strip's last
// stop — the case D2 could never reach, and the one the template does not show.
async function fixtureMatrix() {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 900, height: 600}});
  const rows = [];
  for (const dir of ['ltr', 'rtl']) {
    await page.goto(
      `http://localhost:${SB_PORT}/iframe.html?id=${STORY}&viewMode=story&globals=direction:${dir}`,
      {waitUntil: 'load'},
    );
    await page.waitForFunction(
      () => document.querySelectorAll('[data-full-bleed-fixture]').length === 2,
      null,
      {timeout: 30000},
    );
    await page.evaluate(() => document.fonts.ready);
    const observedDir = await page.evaluate(
      () => getComputedStyle(document.querySelector('.astryx-tab-list')).direction,
    );
    assert.strictEqual(observedDir, dir, 'direction global did not take');
    for (const pad of [0, 8, 16, 24]) {
      await page.evaluate(p => {
        for (const w of document.querySelectorAll('[data-full-bleed-fixture]')) {
          w.style.paddingInline = `${p}px`;
          w.style.setProperty('--container-padding-inline-start', `${p}px`);
          w.style.setProperty('--container-padding-inline-end', `${p}px`);
        }
      }, pad);
      await page.evaluate(
        () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      const got = await page.evaluate(d => {
        const n = v => Math.round(v * 100) / 100;
        const L = (r, e) => (d === 'rtl' ? (e === 'start' ? -r.right : -r.left) : e === 'start' ? r.left : r.right);
        const out = {};
        for (const kind of ['hug', 'fill']) {
          const w = document.querySelector(`[data-full-bleed-fixture="${kind}"]`);
          const nav = w.querySelector('.astryx-tab-list');
          const strip = w.querySelector('.astryx-tab-strip');
          const stops = [...strip.querySelectorAll('[data-tab-value],[data-tab-menu]')].filter(
            el => el.getBoundingClientRect().width > 0,
          );
          const f = stops[0];
          const l = stops[stops.length - 1];
          const wcs = getComputedStyle(w);
          const ps = parseFloat(d === 'rtl' ? wcs.paddingRight : wcs.paddingLeft) || 0;
          const pe = parseFloat(d === 'rtl' ? wcs.paddingLeft : wcs.paddingRight) || 0;
          const fp = parseFloat(d === 'rtl' ? getComputedStyle(f).paddingRight : getComputedStyle(f).paddingLeft) || 0;
          const lp = parseFloat(d === 'rtl' ? getComputedStyle(l).paddingLeft : getComputedStyle(l).paddingRight) || 0;
          out[kind] = {
            navStart: n(L(nav.getBoundingClientRect(), 'start') - L(w.getBoundingClientRect(), 'start')),
            navEnd: n(L(w.getBoundingClientRect(), 'end') - L(nav.getBoundingClientRect(), 'end')),
            firstLabel: n(L(f.getBoundingClientRect(), 'start') + fp - (L(w.getBoundingClientRect(), 'start') + ps)),
            lastLabel: n(L(w.getBoundingClientRect(), 'end') - pe - (L(l.getBoundingClientRect(), 'end') - lp)),
            lastIsMenu: l.hasAttribute('data-tab-menu'),
          };
        }
        return out;
      }, dir);
      rows.push({pad, dir, ...got});
      const want = expectedLabelDelta(pad);
      for (const kind of ['hug', 'fill']) {
        const at = `fixture ${kind} · pad=${pad} · ${dir}`;
        check(`T1 box reaches the container edge — ${at}`, () =>
          assert.ok(Math.abs(got[kind].navStart) <= 0.5 && Math.abs(got[kind].navEnd) <= 0.5, JSON.stringify(got[kind])),
        );
        check(`T1 first label on the content inset — ${at}`, () =>
          assert.ok(Math.abs(got[kind].firstLabel - want) <= 0.5, `expected ${want}, got ${got[kind].firstLabel}`),
        );
      }
      check(`T1 fill far edge is a real TabMenu on the inset — pad=${pad} · ${dir}`, () => {
        assert.ok(got.fill.lastIsMenu, 'last stop is not the TabMenu trigger');
        assert.ok(Math.abs(got.fill.lastLabel - want) <= 0.5, `expected ${want}, got ${got.fill.lastLabel}`);
      });
    }
  }
  await browser.close();
  return rows;
}

// T4 — prop-absent must be byte-identical to prop-absent on main. Read the
// declaration the component actually applies, not a class name.
async function defaultsUnchanged() {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 900, height: 600}});
  await page.goto(`http://localhost:${SB_PORT}/iframe.html?id=core-tablist--default&viewMode=story`, {
    waitUntil: 'load',
  });
  await page.waitForSelector('.astryx-tab-list', {timeout: 30000});
  await page.evaluate(() => document.fonts.ready);
  const got = await page.evaluate(() => {
    const nav = document.querySelector('.astryx-tab-list');
    const strip = document.querySelector('.astryx-tab-strip');
    const cs = getComputedStyle(nav);
    const ss = getComputedStyle(strip);
    return {
      navMarginInlineStart: cs.marginInlineStart,
      navMarginInlineEnd: cs.marginInlineEnd,
      navMarginBlockEnd: cs.marginBlockEnd,
      navMaxWidth: cs.maxWidth,
      stripPadStart: ss.paddingInlineStart,
      stripPadEnd: ss.paddingInlineEnd,
    };
  });
  await browser.close();
  check('T4 isFullBleed absent leaves the nav box untouched', () => {
    assert.strictEqual(got.navMarginInlineStart, '0px');
    assert.strictEqual(got.navMarginInlineEnd, '0px');
    assert.strictEqual(got.navMarginBlockEnd, '0px');
  });
  check('T4 isFullBleed absent leaves the strip padding untouched', () => {
    assert.strictEqual(got.stripPadStart, '0px');
    assert.strictEqual(got.stripPadEnd, '0px');
  });
  return got;
}

(async () => {
  const template = await templateMatrix();
  const fixture = await fixtureMatrix();
  const defaults = await defaultsUnchanged();
  console.log(results.join('\n'));
  console.log(`\n${results.length - failed}/${results.length} sensor assertions passed`);
  require('node:fs').writeFileSync(
    process.env.HOME + '/astryx/review-artifacts/pr-3938/r16c/sensor-tests.json',
    JSON.stringify({template, fixture, defaults, results, failed}, null, 2) + '\n',
  );
  process.exit(failed ? 1 : 0);
})();
