const fs = require('fs');
const {
  playwright,
  storyUrl,
  openStory,
  captureWithSensors,
} = require(process.env.ASTRYX_PROBE_LIB || `${process.env.HOME}/astryx/probe-kit/lib.cjs`);

const HEAD_PORT = 6317;
const MAIN_PORT = 6100;
const HEAD_SHA = '0720144f9b57eccb2ebeca10f6ebe950b7b715f9';
const MAIN_SHA = 'f4aab4c2532b3cbf2c80ca7f46eb3a36c3b82663';
const HEAD_ROOT = '<HEAD_WORKTREE>';
const MAIN_ROOT = '<MAIN_WORKTREE>';
const OUT = '/tmp/pr-5567-evidence';
fs.mkdirSync(OUT, {recursive: true});

async function captureEndpoint({label, port, root, sha}) {
  const story = 'core-collapsible--single-mode';
  const {browser, page, sensorErrors} = await openStory('chromium', story, {
    port,
    viewport: {width: 640, height: 520},
    waitUntil: port === HEAD_PORT ? 'domcontentloaded' : 'networkidle',
    gotoTimeout: 60000,
    ready: () => document.querySelectorAll('button[aria-expanded]').length === 3,
  });
  await page.waitForTimeout(900);
  const screenshotPath = `${OUT}/${label}.png`;
  const receipt = await captureWithSensors(page, screenshotPath, {
    label,
    buildRoot: root,
    expectedSha: sha,
    story,
    target: '#storybook-root',
    surface: '[data-astryx-theme]',
    expected: {
      globals: {},
      themeAttr: 'neutral',
      colorMode: 'light',
      direction: 'ltr',
      viewport: {width: 640, height: 520, dpr: 1},
      media: {forcedColors: false, reducedMotion: false, coarsePointer: false, hover: true},
      targetCount: 1,
      state: {buttons: 3, expanded: ['true', 'false', 'false']},
      runningAnimations: 0,
    },
    readState: async pg => pg.evaluate(() => {
      const buttons = [...document.querySelectorAll('button[aria-expanded]')];
      return {buttons: buttons.length, expanded: buttons.map(b => b.getAttribute('aria-expanded'))};
    }),
    sensorErrors,
    screenshot: {},
  });
  const metrics = await page.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')].map(b => ({
    text: b.innerText.trim(),
    height: +b.getBoundingClientRect().height.toFixed(2),
    minHeight: getComputedStyle(b).minHeight,
  })));
  await browser.close();
  return {metrics, receipt: receipt.image.path};
}

async function newInstrumentedPage(port, story, {reducedMotion = 'no-preference'} = {}) {
  const browser = await playwright.chromium.launch({});
  const context = await browser.newContext({viewport: {width: 900, height: 700}, reducedMotion});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror:${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console:${m.text()}`); });
  await page.addInitScript(() => {
    window.__probe = {commits: [], adds: {}, removes: {}, active: {}};
    let rendererId = 0;
    Object.defineProperty(window, '__REACT_DEVTOOLS_GLOBAL_HOOK__', {
      configurable: true,
      value: {
        supportsFiber: true,
        renderers: new Map(),
        inject(renderer) { rendererId += 1; this.renderers.set(rendererId, renderer); return rendererId; },
        onCommitFiberRoot() { window.__probe.commits.push(performance.now()); },
        onCommitFiberUnmount() {},
        onPostCommitFiberRoot() {},
      },
    });
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    const tracked = new WeakMap();
    function mark(target, type, listener, adding) {
      if (type !== 'beforematch' && type !== 'transitionend') return;
      let byType = tracked.get(target);
      if (!byType) tracked.set(target, byType = new Map());
      let listeners = byType.get(type);
      if (!listeners) byType.set(type, listeners = new Set());
      if (adding) {
        if (!listeners.has(listener)) {
          listeners.add(listener);
          window.__probe.adds[type] = (window.__probe.adds[type] || 0) + 1;
          window.__probe.active[type] = (window.__probe.active[type] || 0) + 1;
        }
      } else if (listeners.delete(listener)) {
        window.__probe.removes[type] = (window.__probe.removes[type] || 0) + 1;
        window.__probe.active[type] = (window.__probe.active[type] || 0) - 1;
      }
    }
    EventTarget.prototype.addEventListener = function(type, listener, options) {
      mark(this, type, listener, true);
      return add.call(this, type, listener, options);
    };
    EventTarget.prototype.removeEventListener = function(type, listener, options) {
      mark(this, type, listener, false);
      return remove.call(this, type, listener, options);
    };
  });
  await page.goto(storyUrl(story, port), {waitUntil: port === HEAD_PORT ? 'domcontentloaded' : 'networkidle', timeout: 60000});
  await page.waitForFunction(() => document.querySelectorAll('button[aria-expanded]').length > 0, null, {timeout: 20000});
  await page.waitForTimeout(900);
  return {browser, context, page, errors};
}

async function traceToggle(port, story, index, label) {
  const {browser, context, page, errors} = await newInstrumentedPage(port, story);
  const session = await context.newCDPSession(page);
  await page.evaluate(() => { window.__probe.commits = []; window.__probe.adds = {}; window.__probe.removes = {}; });
  const complete = new Promise(resolve => session.once('Tracing.tracingComplete', resolve));
  await session.send('Tracing.start', {categories: 'devtools.timeline', transferMode: 'ReturnAsStream'});
  await page.locator('button[aria-expanded]').nth(index).click();
  await page.waitForTimeout(700);
  await session.send('Tracing.end');
  const {stream} = await complete;
  let trace = '';
  while (true) {
    const chunk = await session.send('IO.read', {handle: stream});
    trace += chunk.data;
    if (chunk.eof) break;
  }
  await session.send('IO.close', {handle: stream});
  const events = JSON.parse(trace).traceEvents;
  const names = ['Layout', 'UpdateLayoutTree', 'Paint', 'CompositeLayers', 'FireAnimationFrame'];
  const counts = Object.fromEntries(names.map(name => [name, events.filter(e => e.name === name).length]));
  const state = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button[aria-expanded]')];
    const panels = buttons.map(b => document.getElementById(b.getAttribute('aria-controls')));
    return {
      commits: window.__probe.commits.length,
      adds: window.__probe.adds,
      removes: window.__probe.removes,
      active: window.__probe.active,
      expanded: buttons.map(b => b.getAttribute('aria-expanded')),
      panels: panels.map(p => ({hidden: p.getAttribute('hidden'), inert: p.hasAttribute('inert'), h: +p.getBoundingClientRect().height.toFixed(2)})),
      supportsInterpolateSize: CSS.supports('interpolate-size', 'allow-keywords'),
    };
  });
  await browser.close();
  return {label, counts, state, errors};
}

async function listenerScale(story, label) {
  const {browser, page, errors} = await newInstrumentedPage(HEAD_PORT, story);
  const value = await page.evaluate(() => ({
    collapsibles: document.querySelectorAll('button[aria-expanded]').length,
    active: window.__probe.active,
    adds: window.__probe.adds,
  }));
  await browser.close();
  return {label, ...value, errors};
}

async function actualFindPaths() {
  const story = 'core-collapsible--faq';
  const {browser, page, errors} = await newInstrumentedPage(HEAD_PORT, story);
  const targetText = 'Account deletion is permanent';
  const before = await page.evaluate(text => {
    const panel = [...document.querySelectorAll('.astryx-collapsible-content')].find(p => p.textContent.includes(text));
    const button = document.querySelector(`button[aria-controls="${panel.id}"]`);
    return {expanded: button.getAttribute('aria-expanded'), hidden: panel.getAttribute('hidden'), inert: panel.hasAttribute('inert'), display: getComputedStyle(panel).display, contentVisibility: getComputedStyle(panel).contentVisibility};
  }, targetText);
  const windowFindReturned = await page.evaluate(text => window.find(text), targetText);
  await page.waitForTimeout(700);
  const afterWindowFind = await page.evaluate(text => {
    const panel = [...document.querySelectorAll('.astryx-collapsible-content')].find(p => p.textContent.includes(text));
    const button = document.querySelector(`button[aria-controls="${panel.id}"]`);
    return {expanded: button.getAttribute('aria-expanded'), hidden: panel.getAttribute('hidden'), inert: panel.hasAttribute('inert'), height: +panel.getBoundingClientRect().height.toFixed(2)};
  }, targetText);
  await browser.close();

  const b2 = await playwright.chromium.launch({});
  const p2 = await b2.newPage({viewport: {width: 900, height: 700}});
  const url = `${storyUrl(story, HEAD_PORT)}#:~:text=${encodeURIComponent(targetText)}`;
  await p2.goto(url, {waitUntil: 'domcontentloaded', timeout: 60000});
  await p2.waitForFunction(() => document.querySelectorAll('button[aria-expanded]').length === 4, null, {timeout: 20000});
  await p2.waitForTimeout(1000);
  const afterTextFragment = await p2.evaluate(text => {
    const panel = [...document.querySelectorAll('.astryx-collapsible-content')].find(p => p.textContent.includes(text));
    const button = document.querySelector(`button[aria-controls="${panel.id}"]`);
    return {expanded: button.getAttribute('aria-expanded'), hidden: panel.getAttribute('hidden'), inert: panel.hasAttribute('inert'), height: +panel.getBoundingClientRect().height.toFixed(2), hash: location.hash};
  }, targetText);
  await b2.close();
  return {before, windowFindReturned, afterWindowFind, afterTextFragment, errors};
}

async function rapidAndReduced() {
  const story = 'core-collapsible--standalone-collapsible';
  const {browser, page, errors} = await newInstrumentedPage(HEAD_PORT, story);
  const button = page.locator('button[aria-expanded]').first();
  await button.click();
  await page.waitForTimeout(20);
  await button.click();
  await page.waitForTimeout(20);
  await button.click();
  await page.waitForTimeout(1700);
  const rapid = await page.evaluate(() => {
    const b = document.querySelector('button[aria-expanded]');
    const p = document.getElementById(b.getAttribute('aria-controls'));
    return {expanded: b.getAttribute('aria-expanded'), hidden: p.getAttribute('hidden'), inert: p.hasAttribute('inert'), h: +p.getBoundingClientRect().height.toFixed(2), active: window.__probe.active};
  });
  await browser.close();

  const reducedPage = await newInstrumentedPage(HEAD_PORT, story, {reducedMotion: 'reduce'});
  const rb = reducedPage.page.locator('button[aria-expanded]').first();
  const t0 = Date.now();
  await rb.click();
  await reducedPage.page.waitForFunction(() => {
    const b = document.querySelector('button[aria-expanded]');
    const p = document.getElementById(b.getAttribute('aria-controls'));
    return p.getAttribute('hidden') === 'until-found';
  }, null, {timeout: 2000});
  const reduced = await reducedPage.page.evaluate(() => {
    const b = document.querySelector('button[aria-expanded]');
    const p = document.getElementById(b.getAttribute('aria-controls'));
    return {duration: getComputedStyle(p).transitionDuration, expanded: b.getAttribute('aria-expanded'), hidden: p.getAttribute('hidden'), animations: document.getAnimations().filter(a => a.playState === 'running').length};
  });
  reduced.elapsedMs = Date.now() - t0;
  await reducedPage.browser.close();
  return {rapid, rapidErrors: errors, reduced, reducedErrors: reducedPage.errors};
}

async function themeTargetAndFocusClip() {
  const story = 'core-collapsible--single-mode';
  const {browser, page, sensorErrors} = await openStory('chromium', story, {
    port: HEAD_PORT,
    viewport: {width: 640, height: 520},
    waitUntil: 'domcontentloaded',
    gotoTimeout: 60000,
    ready: () => document.querySelectorAll('button[aria-expanded]').length === 3,
  });
  await page.waitForTimeout(900);
  await page.addStyleTag({content: `
    .astryx-collapsible-content { padding-block: 16px !important; }
    .pr5567-focus-probe:focus { outline: 2px solid rgb(255, 0, 0); outline-offset: 3px; }
  `});
  await page.evaluate(() => {
    const firstButton = document.querySelector('button[aria-expanded="true"]');
    const panel = document.getElementById(firstButton.getAttribute('aria-controls'));
    const inner = panel.firstElementChild;
    const a = document.createElement('a');
    a.href = '#probe';
    a.className = 'pr5567-focus-probe';
    a.textContent = 'Focusable last child';
    a.style.display = 'inline-block';
    inner.appendChild(a);
    a.focus();
  });
  await page.waitForTimeout(200);
  const state = await page.evaluate(() => {
    const b = document.querySelector('button[aria-expanded="true"]');
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    const inner = panel.firstElementChild;
    const link = inner.querySelector('.pr5567-focus-probe');
    const cs = getComputedStyle(panel);
    const ls = getComputedStyle(link);
    const pr = panel.getBoundingClientRect();
    const lr = link.getBoundingClientRect();
    const ringBottom = lr.bottom + parseFloat(ls.outlineOffset) + parseFloat(ls.outlineWidth);
    return {
      targetPaddingBlockStart: cs.paddingBlockStart,
      targetPaddingBlockEnd: cs.paddingBlockEnd,
      trackOverflow: cs.overflow,
      focused: document.activeElement === link,
      ringExtendsBelowTrack: ringBottom > pr.bottom + 0.5,
      clippedPx: +(ringBottom - pr.bottom).toFixed(2),
    };
  });
  fs.writeFileSync(`${OUT}/mutated-arm.css`, `.astryx-collapsible-content { padding-block: 16px !important; }\n.pr5567-focus-probe:focus { outline: 2px solid rgb(255, 0, 0); outline-offset: 3px; }\n`);
  const shot = `${OUT}/head-theme-target-focus-clip.png`;
  const receipt = await captureWithSensors(page, shot, {
    label: 'exact-head theme-target padding and focused-child clipping arm',
    buildRoot: HEAD_ROOT,
    expectedSha: HEAD_SHA,
    story,
    target: '.astryx-collapsible-content',
    surface: '[data-astryx-theme]',
    expected: {
      globals: {}, themeAttr: 'neutral', colorMode: 'light', direction: 'ltr',
      viewport: {width: 640, height: 520, dpr: 1},
      media: {forcedColors: false, reducedMotion: false, coarsePointer: false, hover: true},
      targetCount: 3,
      state,
      runningAnimations: 0,
    },
    readState: async pg => pg.evaluate(() => {
      const b = document.querySelector('button[aria-expanded="true"]');
      const panel = document.getElementById(b.getAttribute('aria-controls'));
      const inner = panel.firstElementChild;
      const link = inner.querySelector('.pr5567-focus-probe');
      const cs = getComputedStyle(panel);
      const ls = getComputedStyle(link);
      const pr = panel.getBoundingClientRect();
      const lr = link.getBoundingClientRect();
      const ringBottom = lr.bottom + parseFloat(ls.outlineOffset) + parseFloat(ls.outlineWidth);
      return {targetPaddingBlockStart: cs.paddingBlockStart, targetPaddingBlockEnd: cs.paddingBlockEnd, trackOverflow: cs.overflow, focused: document.activeElement === link, ringExtendsBelowTrack: ringBottom > pr.bottom + 0.5, clippedPx: +(ringBottom - pr.bottom).toFixed(2)};
    }),
    sensorErrors,
    screenshot: {},
  });
  await browser.close();
  return {state, shot: receipt.image.path};
}

(async () => {
  const result = {};
  result.endpointMain = await captureEndpoint({label: 'main-single-mode', port: MAIN_PORT, root: MAIN_ROOT, sha: MAIN_SHA});
  result.endpointHead = await captureEndpoint({label: 'head-single-mode', port: HEAD_PORT, root: HEAD_ROOT, sha: HEAD_SHA});
  result.toggleMain = await traceToggle(MAIN_PORT, 'core-collapsible--single-mode', 1, 'main N=3 group toggle');
  result.toggleHead = await traceToggle(HEAD_PORT, 'core-collapsible--single-mode', 1, 'head N=3 group toggle');
  result.scale2 = await listenerScale('core-collapsible--standalone-collapsible', 'head N=2');
  result.scale4 = await listenerScale('core-collapsible--faq', 'head N=4');
  result.scale6 = await listenerScale('core-collapsible--dividers-density', 'head N=6');
  result.find = await actualFindPaths();
  result.rapidReduced = await rapidAndReduced();
  result.themeTargetAndFocusClip = await themeTargetAndFocusClip();
  fs.writeFileSync(`${OUT}/results.json`, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
