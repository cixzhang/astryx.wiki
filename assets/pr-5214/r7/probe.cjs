// Exact-arm visual evidence for PR #5214 round 7.
//
// Usage:
//   ARM=before SHA=42ae22f... CASES=sizes,themed,sizing SB_PORT=65214 \
//     OUT=<dir> BUILD_ROOT=<worktree> node r7-spinner-frames.cjs
//
// `before` is the previously reviewed head; `after` is d673c7d; `main` is the
// current warm-main baseline. The temporary sizing story is identical on the
// before/after arms and its exact diff is banked beside the frames.
const fs = require('fs');
const path = require('path');
const {openStory, captureWithSensors} = require(
  process.env.HOME + '/astryx/probe-kit/lib.cjs',
);

const PORT = Number(process.env.SB_PORT || 65214);
const ARM = process.env.ARM;
const SHA = process.env.SHA;
const OUT = process.env.OUT;
const ROOT = process.env.BUILD_ROOT;
const REQUESTED = new Set((process.env.CASES || 'sizes,themed,sizing').split(','));

if (!ARM || !SHA || !OUT || !ROOT) {
  throw new Error('ARM, SHA, OUT, and BUILD_ROOT are required');
}
fs.mkdirSync(OUT, {recursive: true});

const defaultRings = [
  {box: 14, r: 5, strokeWidth: 2},
  {box: 20, r: 7, strokeWidth: 3},
  {box: 24, r: 9, strokeWidth: 3},
  {box: 36, r: 14, strokeWidth: 4},
];
const themedRings = [
  {box: 20, r: 8, strokeWidth: 2},
  {box: 32, r: 12, strokeWidth: 4},
  {box: 42, r: 16, strokeWidth: 5},
  {box: 52, r: 20, strokeWidth: 6},
];

function decorate(rings, kind) {
  const old = ARM === 'before';
  const main = ARM === 'main';
  const authoredStrokeValues =
    kind === 'themed'
      ? ['0.125rem', '0.25rem', '0.3125rem', '0.375rem']
      : rings.map(ring => `${ring.strokeWidth}px`);
  return rings.map((ring, index) => ({
    ...ring,
    hasPathLength: old,
    arcDegrees: 135,
    railVar: old ? authoredStrokeValues[index] : '',
    strokeVar: main || old ? '' : authoredStrokeValues[index],
    transform: 'matrix(1, 0, 0, 1, 0, 0)',
  }));
}

const cases = {
  sizes: {
    story: 'core-spinner--sizes',
    label: 'default sizes at frozen rotation origin',
    targetCount: 4,
    themeAttr: 'neutral',
    state: {
      roles: ['Loading', 'Loading', 'Loading', 'Loading'],
      rings: decorate(defaultRings, 'sizes'),
    },
  },
  themed: {
    story: 'core-spinner--themed-geometry',
    label: 'themed geometry at frozen rotation origin',
    targetCount: 4,
    themeAttr: 'spinner-themed-geometry',
    state: {
      roles: ['Loading', 'Loading', 'Loading', 'Loading'],
      rings: decorate(themedRings, 'themed'),
    },
  },
  hairline: {
    story:
      ARM === 'before'
        ? 'core-spinner--themed-hairline-rail'
        : 'core-spinner--themed-hairline-stroke',
    label: 'one-pixel stroke over a transparent track',
    targetCount: 1,
    themeAttr: 'spinner-themed-hairline',
    state: {
      roles: ['Loading'],
      rings: [
        {
          box: 30,
          r: 14,
          strokeWidth: 1,
          hasPathLength: ARM === 'before',
          arcDegrees: 135,
          railVar: ARM === 'before' ? '1px' : '',
          strokeVar: ARM === 'after' ? '1px' : '',
          transform: 'matrix(1, 0, 0, 1, 0, 0)',
        },
      ],
    },
  },
  label: {
    story: 'core-spinner--review-label-theme-seam',
    label: 'themed geometry inherited through the labelled wrapper',
    targetCount: 1,
    themeAttr: 'spinner-themed-geometry',
    state: {
      roles: ['Fetching data'],
      rings: [
        {
          box: 52,
          r: 20,
          strokeWidth: 6,
          hasPathLength: ARM === 'before',
          arcDegrees: 135,
          railVar: ARM === 'before' ? '0.375rem' : '',
          strokeVar: ARM === 'after' ? '0.375rem' : '',
          transform: 'matrix(1, 0, 0, 1, 0, 0)',
        },
      ],
    },
  },
  sizing: {
    story: 'core-spinner--review-sizing-precedence',
    label: 'caller inline size versus Spinner-owned box size',
    targetCount: 1,
    themeAttr: 'neutral',
    state: {
      roles: ['Loading'],
      rings: [
        {
          box: ARM === 'before' ? 180 : 36,
          r: 14,
          strokeWidth: 4,
          hasPathLength: ARM === 'before',
          arcDegrees: 135,
          railVar: ARM === 'before' ? '4px' : '',
          strokeVar: ARM === 'after' ? '4px' : '',
          transform: 'matrix(1, 0, 0, 1, 0, 0)',
        },
      ],
      inline: {
        width:
          ARM === 'before' ? '180px' : 'var(--_spinner-box-size, 36px)',
        height:
          ARM === 'before' ? '180px' : 'var(--_spinner-box-size, 36px)',
        opacity: '0.5',
        marginTop: '7px',
      },
    },
  },
};

const round = n => Math.round(n * 1000) / 1000;

const readState = async (page, key) =>
  page.evaluate(({key}) => {
    const round = n => Math.round(n * 1000) / 1000;
    const roots = [...document.querySelectorAll('.astryx-spinner')];
    const rings = roots.map(root => {
      const circle = root.querySelector('circle[stroke-dasharray]');
      const cs = getComputedStyle(circle);
      const boxElement = root.matches('[role="status"]')
        ? root
        : root.querySelector('[role="status"]');
      const rect = boxElement.getBoundingClientRect();
      const publicStyle = getComputedStyle(root);
      const dash = cs.strokeDasharray
        .split(/[ ,]+/)
        .map(parseFloat)
        .filter(Number.isFinite);
      return {
        box: round(rect.width),
        r: round(parseFloat(cs.r)),
        strokeWidth: round(parseFloat(cs.strokeWidth)),
        hasPathLength: circle.hasAttribute('pathLength'),
        arcDegrees: round((dash[0] / (dash[0] + dash[1])) * 360),
        railVar: publicStyle
          .getPropertyValue('--spinner-rail-width')
          .trim(),
        strokeVar: publicStyle
          .getPropertyValue('--spinner-stroke-width')
          .trim(),
        transform: getComputedStyle(root.querySelector('svg')).transform,
      };
    });
    const out = {
      roles: [...document.querySelectorAll('[role="status"]')].map(el =>
        el.getAttribute('aria-label'),
      ),
      rings,
    };
    if (key === 'sizing') {
      const style = roots[0].style;
      out.inline = {
        width: style.width,
        height: style.height,
        opacity: style.opacity,
        marginTop: style.marginTop,
      };
    }
    return out;
  }, {key});

(async () => {
  for (const [key, c] of Object.entries(cases)) {
    if (!REQUESTED.has(key)) continue;
    if (ARM === 'main' && key !== 'sizes') continue;
    const ready =
      c.targetCount === 4
        ? () =>
            document.querySelectorAll('.astryx-spinner').length === 4 &&
            document.querySelectorAll('.astryx-spinner circle').length === 8
        : () =>
            document.querySelectorAll('.astryx-spinner').length === 1 &&
            document.querySelectorAll('.astryx-spinner circle').length === 2;
    const {browser, page, sensorErrors} = await openStory('chromium', c.story, {
      port: PORT,
      viewport: {width: 900, height: key === 'sizing' ? 460 : 400},
      waitUntil: 'domcontentloaded',
      gotoTimeout: 120000,
      ready,
    });
    // Freeze the unchanged rotation as test instrumentation. The CSS override is
    // identical on every arm, and the transform itself is a state sensor.
    await page.addStyleTag({
      content:
        '.astryx-spinner svg { animation: none !important; transform: rotate(0deg) !important; }',
    });
    await page.evaluate(() =>
      new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );

    await captureWithSensors(
      page,
      path.join(OUT, `${key}__${ARM}.png`),
      {
        label: `${c.label} — ${ARM}`,
        buildRoot: ROOT,
        expectedSha: SHA,
        story: c.story,
        target: '.astryx-spinner',
        surface: 'body',
        sensorErrors,
        expected: {
          globals: {},
          themeAttr: c.themeAttr,
          colorMode: 'light',
          direction: 'ltr',
          viewport: {
            width: 900,
            height: key === 'sizing' ? 460 : 400,
            dpr: 1,
          },
          media: {
            forcedColors: false,
            reducedMotion: false,
            coarsePointer: false,
            hover: true,
          },
          targetCount: c.targetCount,
          runningAnimations: 0,
          state: c.state,
        },
        readState: page => readState(page, key),
      },
    );

    const roots = await page.$$('.astryx-spinner');
    for (let i = 0; i < roots.length; i++) {
      await roots[i].screenshot({
        path: path.join(OUT, `${key}__${ARM}__spinner-${i}.png`),
      });
    }
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
