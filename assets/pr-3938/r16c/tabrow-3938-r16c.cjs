// Copyright (c) Meta Platforms, Inc. and affiliates.
// PR #3938 R16c — real detail-page tab-row geometry, per arm.
// Measures the five acceptance targets against the header's own box/divider.
const {chromium} = require('playwright');

const ROUTE = '/packages/cli/assets/templates/pages/detail-page';

// The five targets, read from the real template. Every value is logical
// (start/end), so the RTL row is comparable to the LTR one without mirroring.
const MEASURE = dir => {
  const n = v => Math.round(v * 100) / 100;
  const header = document.querySelector('[data-astryx-layout-header], .astryx-layout-header');
  const nav = document.querySelector('.astryx-tab-list');
  const strip = document.querySelector('.astryx-tab-strip');
  const stops = [...strip.querySelectorAll('[data-tab-value],[data-tab-menu]')].filter(
    el => el.getBoundingClientRect().width > 0,
  );
  const first = stops[0];
  const last = stops[stops.length - 1];
  const ghost = [...header.querySelectorAll('button')].find(
    b => /panel/i.test(b.getAttribute('aria-label') || b.textContent || ''),
  );
  const inner = header.firstElementChild;

  const logical = (rect, edge) =>
    dir === 'rtl' ? (edge === 'start' ? -rect.right : -rect.left) : edge === 'start' ? rect.left : rect.right;

  const hr = header.getBoundingClientRect();
  const ir = inner.getBoundingClientRect();
  const nr = nav.getBoundingClientRect();
  const fr = first.getBoundingClientRect();
  const lr = last.getBoundingClientRect();
  const gr = ghost ? ghost.getBoundingClientRect() : null;
  const ics = getComputedStyle(inner);
  const fcs = getComputedStyle(first);
  const lcs = getComputedStyle(last);
  const hcs = getComputedStyle(header);

  const padStart = parseFloat(dir === 'rtl' ? ics.paddingRight : ics.paddingLeft) || 0;
  const padEnd = parseFloat(dir === 'rtl' ? ics.paddingLeft : ics.paddingRight) || 0;
  const padBlockEnd = parseFloat(ics.paddingBottom) || 0;
  const firstPad = parseFloat(dir === 'rtl' ? fcs.paddingRight : fcs.paddingLeft) || 0;
  const lastPad = parseFloat(dir === 'rtl' ? lcs.paddingLeft : lcs.paddingRight) || 0;
  // The divider is the header's own border-block-end; its inner edge is the
  // header content-box bottom, which is what the underline must meet.
  const dividerW = parseFloat(hcs.borderBottomWidth) || 0;
  const dividerInnerY = hr.bottom - dividerW;

  // The active tab's underline: the indicator element if present, else the
  // strip's own block-end edge.
  const indicator =
    nav.querySelector('[data-tab-indicator]') ||
    nav.querySelector('[class*="indicator"]') ||
    null;
  const underlineY = indicator ? indicator.getBoundingClientRect().bottom : nr.bottom;

  return {
    // (1) inline full bleed + label compensation
    headerPad: `${n(padStart)}/${n(padEnd)}`,
    headerPadBlockEnd: n(padBlockEnd),
    containerVarInlineStart: getComputedStyle(nav).getPropertyValue('--container-padding-inline-start').trim() || '(unset)',
    containerVarBlockEnd: getComputedStyle(nav).getPropertyValue('--container-padding-block-end').trim() || '(unset)',
    navBoxStartFromContainerBox: n(logical(nr, 'start') - logical(ir, 'start')),
    navBoxEndFromContainerBox: n(logical(ir, 'end') - logical(nr, 'end')),
    firstLabelVsContentInset: n(logical(fr, 'start') + firstPad - (logical(ir, 'start') + padStart)),
    lastStopIsMenu: last.hasAttribute('data-tab-menu'),
    stopCount: stops.length,
    // (2) underline docked to the header divider
    underlineToDividerGap: n(dividerInnerY - underlineY),
    stripBottomToDividerGap: n(dividerInnerY - nr.bottom),
    // (3) ghost aligned with the tab row
    ghostMidY: gr ? n(gr.top + gr.height / 2 - hr.top) : null,
    tabMidY: n(nr.top + nr.height / 2 - hr.top),
    ghostVsTabMidDelta: gr ? n(gr.top + gr.height / 2 - (nr.top + nr.height / 2)) : null,
    ghostEndVsContentInset: gr ? n(logical(ir, 'end') - padEnd - logical(gr, 'end')) : null,
    indicatorFound: indicator ? (indicator.getAttribute('data-tab-indicator') != null ? 'data-tab-indicator' : indicator.className.toString().slice(0,40)) : 'none',
    // context
    headerHeight: n(hr.height),
    tabRowTopFromHeaderTop: n(nr.top - hr.top),
    lastLabelVsContentInset: n(logical(ir, 'end') - padEnd - (logical(lr, 'end') - lastPad)),
  };
};

async function openTemplate({port, dir = 'ltr', viewport = {width: 1440, height: 1000}, dpr = 2, headerPadProbe}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport, deviceScaleFactor: dpr});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://localhost:${port}${ROUTE}`, {waitUntil: 'load'});
  if (dir === 'rtl') {
    await page.evaluate(() => {
      document.documentElement.setAttribute('dir', 'rtl');
    });
  }
  // Semantic ready: the real tab strip with its four stops, not any button.
  await page.waitForFunction(() => {
    const strip = document.querySelector('.astryx-tab-strip');
    if (!strip) return false;
    return strip.querySelectorAll('[data-tab-value],[data-tab-menu]').length >= 4;
  }, null, {timeout: 30000});
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  if (headerPadProbe != null) {
    await page.evaluate(px => {
      const header = document.querySelector('[data-astryx-layout-header], .astryx-layout-header');
      const inner = header.firstElementChild;
      inner.style.paddingInline = `${px}px`;
      inner.style.setProperty('--container-padding-inline-start', `${px}px`);
      inner.style.setProperty('--container-padding-inline-end', `${px}px`);
    }, headerPadProbe);
    await page.evaluate(
      () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
  }
  return {browser, page, errors};
}

async function measure(opts) {
  const {browser, page, errors} = await openTemplate(opts);
  const out = await page.evaluate(MEASURE, opts.dir || 'ltr');
  out.pageErrors = errors.length ? errors : 'none';
  await browser.close();
  return out;
}

module.exports = {ROUTE, MEASURE, openTemplate, measure};
