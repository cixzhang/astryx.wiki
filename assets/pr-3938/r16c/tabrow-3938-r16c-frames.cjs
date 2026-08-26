// Copyright (c) Meta Platforms, Inc. and affiliates.
// PR #3938 R16c — one guided frame per arm of the real detail-page header.
// Guides are drawn from live geometry, then a sensor receipt is written.
const {chromium} = require('playwright');
const {captureWithSensors} = require('./lib.cjs');
const {MEASURE} = require('./tabrow-3938-r16c.cjs');

const ROUTE = '/packages/cli/assets/templates/pages/detail-page';
const PORT = 6316;
// One clip for every arm, so the composed pair is a comparison and not two
// differently-framed pictures. Wide enough to hold the whole header plus the
// first content rows; tall enough for the tallest arm.
const CLIP = {x: 195, y: 0, width: 1050, height: 235};

const drawGuides = () => {
  const header = document.querySelector('.astryx-layout-header');
  const inner = header.firstElementChild;
  const nav = document.querySelector('.astryx-tab-list');
  const strip = document.querySelector('.astryx-tab-strip');
  const first = strip.querySelector('[data-tab-value],[data-tab-menu]');
  const ghost = [...header.querySelectorAll('button')].find(b =>
    /panel/i.test(b.getAttribute('aria-label') || b.textContent || ''),
  );
  const indicator = nav.querySelector('.astryx-tab-indicator');
  const hr = header.getBoundingClientRect();
  const ir = inner.getBoundingClientRect();
  const nr = nav.getBoundingClientRect();
  const fr = first.getBoundingClientRect();
  const gr = ghost.getBoundingClientRect();
  const ics = getComputedStyle(inner);
  const hcs = getComputedStyle(header);
  const padStart = parseFloat(ics.paddingLeft) || 0;
  const firstPad = parseFloat(getComputedStyle(first).paddingLeft) || 0;
  const dividerY = hr.bottom - (parseFloat(hcs.borderBottomWidth) || 0);
  const underlineY = indicator
    ? indicator.getBoundingClientRect().bottom
    : nr.bottom;

  const insetX = ir.left + padStart;
  const labelX = fr.left + firstPad;
  const n = v => Math.round(v * 100) / 100;

  const root = document.createElement('div');
  root.className = 'r16c-guides';
  root.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:600 11px/1.2 ui-monospace,Menlo,monospace';
  const add = css => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;${css}`;
    root.appendChild(d);
    return d;
  };
  const tag = (text, css) => {
    const d = add(
      `background:#e5007a;color:#fff;padding:2px 5px;border-radius:3px;white-space:nowrap;${css}`,
    );
    d.textContent = text;
    return d;
  };

  // Header content inset (magenta) and header divider (red).
  add(`left:${insetX}px;top:0;width:1px;height:${hr.bottom + 40}px;background:#e5007a`);
  add(`left:0;right:0;top:${dividerY}px;height:1px;background:#ff2d2d`);

  // (a) first label vs content inset
  const aDelta = n(labelX - insetX);
  // Sits below the divider, in the content gutter, so it never covers the
  // metadata row when the arm moves the tab row up.
  tag(`(a) first label vs content inset: ${aDelta.toFixed(2)}px`, `left:${insetX + 6}px;top:${dividerY + 8}px`);
  // (b) underline to divider
  const bDelta = n(dividerY - underlineY);
  tag(`(b) underline → divider: ${bDelta.toFixed(2)}px`, `left:${insetX + 350}px;top:${dividerY - 26}px;background:#ff2d2d`);
  // (c) ghost vs tab-row vertical centre
  const cDelta = n(gr.top + gr.height / 2 - (nr.top + nr.height / 2));
  add(`left:${gr.left - 8}px;top:${gr.top + gr.height / 2}px;width:${gr.width + 16}px;height:1px;background:#00b3ff`);
  add(`left:${gr.left - 330}px;top:${nr.top + nr.height / 2}px;width:${gr.left - 330 < nr.left ? nr.width : gr.left + gr.width + 8 - (gr.left - 330)}px;height:1px;background:#00b3ff`);
  tag(`(c) ghost vs tab-row centre: ${cDelta.toFixed(2)}px`, `left:${gr.left - 300}px;top:${gr.top - 24}px;background:#0072b3`);

  document.body.appendChild(root);
  return {a: aDelta, b: bDelta, c: cDelta};
};

async function captureArm({arm, sha, out, buildRoot, title}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: {width: 1440, height: 1000},
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}${ROUTE}`, {waitUntil: 'load'});
  await page.waitForFunction(
    () => {
      const s = document.querySelector('.astryx-tab-strip');
      return (
        !!s && s.querySelectorAll('[data-tab-value],[data-tab-menu]').length >= 4
      );
    },
    null,
    {timeout: 30000},
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  const metrics = await page.evaluate(MEASURE, 'ltr');
  const deltas = await page.evaluate(drawGuides);
  await page.evaluate(
    () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
  );

  const receipt = await captureWithSensors(page, `${out}/${arm}-header.png`, {
    label: `${title} — detail-page header`,
    buildRoot,
    expectedSha: sha,
    story: ROUTE,
    target: '.astryx-tab-list',
    surface: '.astryx-layout-header',
    expected: {
      globals: {},
      themeAttr: 'neutral',
      colorMode: 'light dark',
      direction: 'ltr',
      viewport: {width: 1440, height: 1000, dpr: 2},
      media: {
        forcedColors: false,
        reducedMotion: false,
        coarsePointer: false,
        hover: true,
      },
      targetCount: 1,
      state: {tabs: 4, active: 'Details', ghost: 'present'},
    },
    readState: async p =>
      p.evaluate(() => {
        const strip = document.querySelector('.astryx-tab-strip');
        const stops = [
          ...strip.querySelectorAll('[data-tab-value],[data-tab-menu]'),
        ];
        const active = stops.find(
          s => s.getAttribute('aria-selected') === 'true' || s.dataset.selected != null,
        );
        const ghost = [...document.querySelectorAll('button')].find(b =>
          /panel/i.test(b.getAttribute('aria-label') || ''),
        );
        return {
          tabs: stops.length,
          active: active ? active.innerText.trim() : null,
          ghost: ghost ? 'present' : 'absent',
        };
      }),
    sensorErrors: errors,
    screenshot: {clip: CLIP},
  });
  await browser.close();
  return {arm, sha, metrics, deltas, receipt: `${out}/${arm}-header.png.sensors.json`};
}

module.exports = {captureArm, CLIP};
