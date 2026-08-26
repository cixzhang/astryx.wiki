const fs = require('fs');
const {playwright, storyUrl, openStory, captureWithSensors} = require(process.env.ASTRYX_PROBE_LIB || `${process.env.HOME}/astryx/probe-kit/lib.cjs`);
const OUT = '/tmp/pr-5567-evidence';
const STORY = 'core-collapsible--single-mode';
const arms = [
  {label: 'main', port: 6100, root: '<MAIN_WORKTREE>', sha: 'f4aab4c2532b3cbf2c80ca7f46eb3a36c3b82663', waitUntil: 'networkidle'},
  {label: 'head', port: 6317, root: '<HEAD_WORKTREE>', sha: '0720144f9b57eccb2ebeca10f6ebe950b7b715f9', waitUntil: 'domcontentloaded'},
];

const common = {
  globals: {}, themeAttr: 'neutral', colorMode: 'light', direction: 'ltr',
  viewport: {width: 640, height: 520, dpr: 1},
  media: {forcedColors: false, reducedMotion: false, coarsePointer: false, hover: true},
  targetCount: 3, runningAnimations: 0,
};

async function themeArm(arm) {
  const {browser, page, sensorErrors} = await openStory('chromium', STORY, {
    port: arm.port, viewport: {width: 640, height: 520}, waitUntil: arm.waitUntil,
    gotoTimeout: 60000,
    ready: () => document.querySelectorAll('button[aria-expanded]').length === 3,
  });
  await page.waitForTimeout(900);
  await page.addStyleTag({content: '.astryx-collapsible-content { padding-block: 16px !important; }'});
  await page.waitForTimeout(100);
  const inputState = {expanded: ['true', 'false', 'false'], themeOverride: 'padding-block:16px'};
  await captureWithSensors(page, `${OUT}/${arm.label}-theme-padding.png`, {
    label: `${arm.label} released collapsible-content target with padding override`,
    buildRoot: arm.root, expectedSha: arm.sha, story: STORY,
    target: '.astryx-collapsible-content', surface: '[data-astryx-theme]',
    expected: {...common, state: inputState}, sensorErrors,
    readState: async pg => pg.evaluate(() => ({
      expanded: [...document.querySelectorAll('button[aria-expanded]')].map(b => b.getAttribute('aria-expanded')),
      themeOverride: 'padding-block:16px',
    })),
  });
  const output = await page.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')].map(b => {
    const p = document.getElementById(b.getAttribute('aria-controls'));
    const s = getComputedStyle(p);
    return {expanded: b.getAttribute('aria-expanded'), height: +p.getBoundingClientRect().height.toFixed(2), display: s.display, paddingBlockStart: s.paddingBlockStart, paddingBlockEnd: s.paddingBlockEnd, targetElementChildren: p.children.length};
  }));
  await browser.close();
  return output;
}

async function focusArm(arm) {
  const {browser, page, sensorErrors} = await openStory('chromium', STORY, {
    port: arm.port, viewport: {width: 640, height: 520}, waitUntil: arm.waitUntil,
    gotoTimeout: 60000,
    ready: () => document.querySelectorAll('button[aria-expanded]').length === 3,
  });
  await page.waitForTimeout(900);
  await page.addStyleTag({content: '.pr5567-focus-probe:focus { outline: 2px solid rgb(255, 0, 0); outline-offset: 3px; }'});
  await page.evaluate(() => {
    const b = document.querySelector('button[aria-expanded="true"]');
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    const content = panel.firstElementChild || panel;
    const a = document.createElement('a');
    a.href = '#probe';
    a.className = 'pr5567-focus-probe';
    a.textContent = 'Focusable last child';
    a.style.display = 'inline-block';
    content.appendChild(a);
    a.focus();
  });
  await page.waitForTimeout(100);
  const inputState = {expanded: 'true', focusedChild: true, outline: '2px + 3px offset'};
  await captureWithSensors(page, `${OUT}/${arm.label}-focus-child.png`, {
    label: `${arm.label} focused last child inside open Collapsible`,
    buildRoot: arm.root, expectedSha: arm.sha, story: STORY,
    target: '.astryx-collapsible-content', surface: '[data-astryx-theme]',
    expected: {...common, state: inputState}, sensorErrors,
    readState: async pg => pg.evaluate(() => {
      const b = document.querySelector('button[aria-expanded="true"]');
      const p = document.getElementById(b.getAttribute('aria-controls'));
      return {expanded: b.getAttribute('aria-expanded'), focusedChild: document.activeElement?.classList.contains('pr5567-focus-probe') || false, outline: '2px + 3px offset'};
    }),
  });
  const output = await page.evaluate(() => {
    const b = document.querySelector('button[aria-expanded="true"]');
    const p = document.getElementById(b.getAttribute('aria-controls'));
    const a = p.querySelector('.pr5567-focus-probe');
    const ps = getComputedStyle(p), as = getComputedStyle(a);
    const pr = p.getBoundingClientRect(), ar = a.getBoundingClientRect();
    const ringBottom = ar.bottom + parseFloat(as.outlineOffset) + parseFloat(as.outlineWidth);
    return {overflow: ps.overflow, panelBottom: +pr.bottom.toFixed(2), linkBottom: +ar.bottom.toFixed(2), ringBottom: +ringBottom.toFixed(2), ringBeyondPanelPx: +(ringBottom-pr.bottom).toFixed(2), clippedByOverflow: ps.overflow !== 'visible' && ringBottom > pr.bottom + 0.5};
  });
  await browser.close();
  return output;
}

async function browserFindUI() {
  const browser = await playwright.chromium.launch({headless: false});
  const page = await browser.newPage({viewport: {width: 900, height: 700}});
  await page.goto(storyUrl('core-collapsible--faq', 6317), {waitUntil: 'domcontentloaded', timeout: 60000});
  await page.waitForFunction(() => document.querySelectorAll('button[aria-expanded]').length === 4, null, {timeout: 20000});
  await page.waitForTimeout(700);
  await page.keyboard.press('Meta+f');
  await page.keyboard.type('Account deletion is permanent');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1000);
  const state = await page.evaluate(() => {
    const text = 'Account deletion is permanent';
    const p = [...document.querySelectorAll('.astryx-collapsible-content')].find(x => x.textContent.includes(text));
    const b = document.querySelector(`button[aria-controls="${p.id}"]`);
    return {expanded: b.getAttribute('aria-expanded'), hidden: p.getAttribute('hidden'), inert: p.hasAttribute('inert'), height: +p.getBoundingClientRect().height.toFixed(2)};
  });
  await page.keyboard.press('Escape');
  await browser.close();
  return state;
}

(async () => {
  fs.writeFileSync(`${OUT}/theme-padding-arm.css`, '.astryx-collapsible-content { padding-block: 16px !important; }\n');
  fs.writeFileSync(`${OUT}/focus-child-arm.txt`, 'Append one final focusable anchor to the open content and apply outline: 2px solid red; outline-offset: 3px.\n');
  const result = {theme: {}, focus: {}};
  for (const arm of arms) result.theme[arm.label] = await themeArm(arm);
  for (const arm of arms) result.focus[arm.label] = await focusArm(arm);
  result.browserFindUI = await browserFindUI();
  fs.writeFileSync(`${OUT}/visual-results.json`, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
})().catch(e => { console.error(e); process.exitCode = 1; });
