/**
 * Chart 1.1 and FunnelChart (#164 to #168) in a real browser (Chromium),
 * rendered through the reference markup: the comparison's dashed line, key
 * and outline, horizontal bars and funnels mirroring in RTL while plots stay
 * LTR, the Other row, hatching, the markers, the heatmap's ramp, and the
 * funnel's step rows, drop-off target and stacked layout.
 */
import { chromium, type Browser, type Page } from 'playwright';

import { chartMarkup, funnelMarkup } from '../../behavior/test/chart-markup';
import { bundle } from '../build.mjs';

const apui = bundle();
let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

async function open(body: string, htmlAttributes = 'data-theme="light"'): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin: 0">${body}</body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string) =>
  page.$eval(
    selector,
    (element, prop) => getComputedStyle(element).getPropertyValue(prop).trim(),
    property,
  );

/** A token resolved to the rgb() the browser computes for it. */
const rgb = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('i');
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);

const box = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top };
  });

const wrap = (inner: string, width = 640) => `<div style="inline-size: ${width}px">${inner}</div>`;

describe('comparison (#164)', () => {
  const markup = chartMarkup(
    [
      { name: 'This period', data: [10, 20, 30] },
      { name: 'Previous', data: [12, 18, 25], comparison: true },
    ],
    { type: 'line', labels: ['a', 'b', 'c'], title: 'Visitors', alpine: false },
  );

  it('draws the comparison dashed and grey, with a dashed key and hollow dots', async () => {
    const page = await open(wrap(markup));
    const line = 'path[data-part="comparison"]';
    expect(await style(page, line, 'stroke')).toBe(await rgb(page, '--apui-chart-comparison'));
    expect(await style(page, line, 'stroke-dasharray')).toBe('4px, 3px');
    expect(await style(page, line, 'fill')).toBe('none');
    const key = '[data-part="swatch"][data-comparison]';
    expect(await style(page, key, 'border-top-style')).toBe('dashed');
    expect(await style(page, key, 'background-color')).toBe('rgba(0, 0, 0, 0)');
    expect(await style(page, '[data-part="dot"][data-comparison]', 'fill')).toBe(
      await rgb(page, '--apui-surface-default'),
    );
  });

  it('uses the new tokens in every theme', async () => {
    for (const theme of ['light', 'dark', 'high-contrast']) {
      const page = await open(wrap(markup), `data-theme="${theme}"`);
      for (const token of [
        '--apui-chart-comparison',
        '--apui-chart-other',
        '--apui-chart-hatch',
        '--apui-chart-sequential-1',
        '--apui-chart-sequential-5',
        '--apui-chart-diverging-1',
        '--apui-chart-diverging-3',
        '--apui-chart-diverging-5',
      ]) {
        expect(await rgb(page, token), `${token} in ${theme}`).toMatch(/^rgb\(/);
      }
    }
  });
});

describe('horizontal bars (#166)', () => {
  const markup = chartMarkup(
    [
      { name: 'Visitors', data: [6912, 4105, 2388, 1640, 1204, 1991] },
      { name: 'Previous', data: [5840, 3950, 0, 1745, 1180, 1870], comparison: true },
    ],
    {
      type: 'bar',
      orientation: 'horizontal',
      labels: ['google.com', 'Direct', 'newsletter', 'linkedin.com', 'github.com', 'Other (14)'],
      other: true,
      title: 'Top sources',
      alpine: false,
    },
  );

  it('grows bars from the inline start, with the value at the end, and mirrors in RTL', async () => {
    const ltr = await open(wrap(markup));
    const track = await box(ltr, '[data-part="row"] [data-part="track"]');
    const bar = await box(ltr, '[data-part="row"] [data-part="bar"]');
    expect(bar.left).toBeCloseTo(track.left, 0);
    expect(bar.width).toBeCloseTo(track.width, 0);
    const second = await box(ltr, '[data-part="row"]:nth-child(2) [data-part="bar"]');
    expect(second.width / track.width).toBeCloseTo(4105 / 6912, 2);

    const rtl = await open(wrap(markup), 'data-theme="light" dir="rtl"');
    const rtlTrack = await box(rtl, '[data-part="row"]:nth-child(2) [data-part="track"]');
    const rtlBar = await box(rtl, '[data-part="row"]:nth-child(2) [data-part="bar"]');
    const rtlLabel = await box(rtl, '[data-part="row"]:nth-child(2) [data-part="rowLabel"]');
    const rtlValue = await box(rtl, '[data-part="row"]:nth-child(2) [data-part="value"]');
    expect(rtlBar.right).toBeCloseTo(rtlTrack.right, 0);
    expect(rtlLabel.left).toBeGreaterThan(rtlTrack.right);
    expect(rtlValue.right).toBeLessThan(rtlTrack.left);
  });

  it('greys the Other row and outlines the comparison dashed in the same track', async () => {
    const page = await open(wrap(markup));
    expect(await style(page, '[data-other] [data-part="bar"]', 'background-color')).toBe(
      await rgb(page, '--apui-chart-other'),
    );
    expect(await style(page, '[data-part="row"] [data-part="bar"]', 'background-color')).toBe(
      await rgb(page, '--apui-chart-1'),
    );
    const outline = '[data-part="row"] [data-part="comparison"]';
    expect(await style(page, outline, 'border-top-style')).toBe('dashed');
    const track = await box(page, '[data-part="row"] [data-part="track"]');
    expect((await box(page, outline)).width / track.width).toBeCloseTo(5840 / 6912, 2);
  });
});

describe('annotations, gaps and unusual days (#165)', () => {
  const markup = chartMarkup([{ name: 'Sessions', data: [900, 920, null, 940, 930, 950] }], {
    type: 'line',
    title: 'Sessions',
    labels: ['1', '2', '3', '4', '5', '6'],
    annotations: [
      { at: 0, end: 1, title: 'Campaign' },
      { at: 3, title: 'Deploy' },
    ],
    gaps: [{ start: 2 }],
    processing: 5,
    anomalies: [{ at: 4 }],
    expected: { low: [800, 800, 800, 800, 800, 800], high: [960, 960, 960, 960, 960, 960] },
    alpine: false,
    id: 'sessions',
  });

  it('hatches gaps and the processing band from the pattern, and dots the tail', async () => {
    const page = await open(wrap(markup));
    expect(await style(page, '[data-part="hatch"] line', 'stroke')).toBe(
      await rgb(page, '--apui-chart-hatch'),
    );
    expect(await page.getAttribute('[data-part="gap"]', 'fill')).toBe('url(#sessions-hatch)');
    expect(await style(page, '[data-part="tail"]', 'stroke-dasharray')).toBe('1px, 4px');
    expect(await style(page, '[data-part="annotationLine"]', 'stroke-dasharray')).toBe('2px, 3px');
  });

  it('draws numbered circles, a warning diamond with "!" and its ring', async () => {
    const page = await open(wrap(markup));
    expect(
      await style(page, '[data-part="annotation"] > circle:not([data-part="hit"])', 'fill'),
    ).toBe(await rgb(page, '--apui-surface-default'));
    expect(await style(page, '[data-part="anomaly"] > path', 'fill')).toBe(
      await rgb(page, '--apui-color-warning'),
    );
    expect(await page.textContent('[data-part="anomaly"] > text')).toBe('!');
    expect(await style(page, '[data-part="ring"]', 'stroke')).toBe(
      await rgb(page, '--apui-color-warning-border'),
    );
    await page.focus('[data-part="anomaly"]');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await style(page, '[data-part="anomaly"] > path', 'stroke')).toBe(
      await rgb(page, '--apui-focus-ring-color'),
    );
  });

  it('keeps the plot LTR in an RTL page', async () => {
    const page = await open(wrap(markup), 'data-theme="light" dir="rtl"');
    expect(await style(page, '[data-part="plot"]', 'direction')).toBe('ltr');
  });
});

describe('heatmap (#168)', () => {
  const markup = chartMarkup(
    [
      { name: 'Mon', data: [1, 5, 10, null] },
      { name: 'Tue', data: [2, 4, 6, 8] },
    ],
    { type: 'heatmap', labels: ['0', '1', '2', '3'], title: 'When', alpine: false },
  );

  it('fills cells from the sequential ramp by step, and a missing value from the sunken surface', async () => {
    for (const theme of ['light', 'dark']) {
      const page = await open(wrap(markup), `data-theme="${theme}"`);
      for (const step of [1, 3, 5]) {
        expect(await style(page, `[data-part="mark"][data-step="${step}"]`, 'fill')).toBe(
          await rgb(page, `--apui-chart-sequential-${step}`),
        );
      }
      expect(await style(page, '[data-part="mark"][data-step="0"]', 'fill')).toBe(
        await rgb(page, '--apui-surface-sunken'),
      );
      expect(await style(page, '[data-part="scaleStep"][data-step="5"]', 'background-color')).toBe(
        await rgb(page, '--apui-chart-sequential-5'),
      );
    }
  });
});

describe('FunnelChart (#167)', () => {
  const steps = [
    { label: 'Viewed pricing', value: 4820, description: 'Page view', time: '4 min' },
    { label: 'Started signup', value: 1930, coverage: '62%', coverageLabel: 'Details' },
    { label: 'Verified email', value: 1210 },
    { label: 'Signup', value: 604 },
  ];

  it('draws stepped bars against step 1 with the hatched cap above, mirrored in RTL', async () => {
    const page = await open(wrap(funnelMarkup(steps, { layout: 'bars', title: 'Signup' })));
    const column = await box(page, '[data-part="step"]:nth-child(2) [data-part="column"]');
    const bar = await box(page, '[data-part="step"]:nth-child(2) [data-part="bar"]');
    const lost = await box(page, '[data-part="step"]:nth-child(2) [data-part="lost"]');
    expect(column.height).toBe(160);
    expect(bar.height).toBeCloseTo(64, 0);
    expect(lost.height).toBeCloseTo(96, 0);
    expect(lost.top + lost.height).toBeCloseTo(bar.top, 0);
    expect(await style(page, '[data-part="lost"]', 'background-image')).toContain(
      'repeating-linear-gradient',
    );
    const first = await box(page, '[data-part="step"]:nth-child(1)');
    const last = await box(page, '[data-part="step"]:nth-child(4)');
    expect(first.left).toBeLessThan(last.left);
    const rtl = await open(
      wrap(funnelMarkup(steps, { layout: 'bars', title: 'Signup' })),
      'data-theme="light" dir="rtl"',
    );
    expect((await box(rtl, '[data-part="step"]:nth-child(1)')).left).toBeGreaterThan(
      (await box(rtl, '[data-part="step"]:nth-child(4)')).left,
    );
  });

  it('draws step rows with a 24px drop-off button, sized against step 1', async () => {
    const page = await open(wrap(funnelMarkup(steps, { title: 'Signup' }), 900));
    const track = await box(page, 'tbody tr:nth-child(1) [data-part="track"]');
    const continued = await box(page, 'tbody tr:nth-child(1) [data-part="continued"]');
    const drop = await box(page, 'tbody tr:nth-child(1) [data-part="dropoff"]');
    expect(drop.height).toBe(24);
    expect(continued.width / track.width).toBeCloseTo(0.4, 2);
    expect(drop.width / track.width).toBeCloseTo(0.6, 2);
    expect(drop.left).toBeCloseTo(continued.right, 0);
    expect(
      await page.getAttribute('tbody tr:nth-child(1) [data-part="dropoff"]', 'aria-label'),
    ).toBe('2,890 dropped off after step 1, Viewed pricing');
    await page.focus('tbody tr:nth-child(2) [data-part="dropoff"]');
    expect(await style(page, 'tbody tr:nth-child(2) [data-part="dropoff"]', 'outline-style')).toBe(
      'solid',
    );
    // The last step has no drop-off.
    expect(await page.$('tbody tr:nth-child(4) [data-part="dropoff"]')).toBeNull();
  });

  it('stacks the rows under 36rem, each number with its column name', async () => {
    const page = await open(wrap(funnelMarkup(steps, { title: 'Signup' }), 380));
    expect(await style(page, 'tbody tr', 'display')).toBe('grid');
    expect(await style(page, 'thead', 'position')).toBe('absolute');
    // Shown, with empty alt text: the column header already names the cell (CHART-14).
    expect(
      await page.$eval(
        'tbody tr:nth-child(2) [data-part="cell"][data-label="From start"]',
        (el) => getComputedStyle(el, '::before').content,
      ),
    ).toBe('"From start" / ""');
    const track = await box(page, 'tbody tr:nth-child(1) [data-part="track"]');
    expect(track.width).toBeGreaterThan(300);
  });

  it('lines up small multiples by step, with group buttons in the header', async () => {
    const page = await open(
      wrap(
        funnelMarkup(steps, {
          title: 'Funnel by device',
          groups: [
            { name: 'Desktop', values: [2650, 1190, 790, 430] },
            { name: 'Mobile', values: [1960, 660, 370, 150] },
          ],
        }),
        900,
      ),
    );
    expect(
      await page.$$eval('[data-part="group"]', (buttons) => buttons.map((b) => b.textContent)),
    ).toEqual(['Desktop', 'Mobile']);
    const desktop = await box(page, 'tbody tr:nth-child(2) td:nth-of-type(1)');
    const mobile = await box(page, 'tbody tr:nth-child(2) td:nth-of-type(2)');
    expect(desktop.top).toBeCloseTo(mobile.top, 0);
    expect(
      await page.textContent('tbody tr:nth-child(2) td:nth-of-type(1) [data-part="cell"]'),
    ).toBe('44.9% · 1,190');
  });
});

describe('values in RTL', () => {
  /** Whether a node's text reads left to right on screen, and where it sits in its cell. */
  const reading = (page: Page, selector: string) =>
    page.$eval(selector, (el) => {
      const text =
        [...el.childNodes].find((node) => node.nodeType === 3 && node.textContent!.trim()) ??
        el.querySelector('bdi')!.firstChild!;
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, 1);
      const first = range.getBoundingClientRect().left;
      range.setStart(text, text.textContent!.length - 1);
      range.setEnd(text, text.textContent!.length);
      const last = range.getBoundingClientRect().left;
      const cell = el.getBoundingClientRect();
      const whole = document.createRange();
      whole.selectNodeContents(el);
      const box = whole.getBoundingClientRect();
      return { ltr: first < last, nearLeft: box.left - cell.left < cell.right - box.right };
    });

  it('keeps signs and units reading left to right, at the inline end of their cells', async () => {
    const page = await open(
      wrap(
        chartMarkup(
          [
            { name: 'Visitors', data: [1640, 2388] },
            { name: 'Previous', data: [1745, 0], comparison: true },
          ],
          {
            type: 'bar',
            orientation: 'horizontal',
            labels: ['a', 'b'],
            title: 'T',
            tabular: true,
            alpine: false,
          },
        ) +
          funnelMarkup(
            [
              { label: 'A', value: 10, time: '4 min' },
              { label: 'B', value: 5 },
            ],
            { title: 'F' },
          ),
        900,
      ),
      'data-theme="light" dir="rtl"',
    );
    // "-6.0%" in the Change column.
    expect(
      await reading(page, '[data-part="table"] tbody tr:nth-child(1) td:nth-of-type(3)'),
    ).toEqual({
      ltr: true,
      nearLeft: true,
    });
    expect(await reading(page, '[data-part="cell"][data-label="Median to next"]')).toEqual({
      ltr: true,
      nearLeft: true,
    });
    expect(await style(page, '[data-part="row"] [data-part="value"]', 'unicode-bidi')).toBe(
      'plaintext',
    );
  });
});

describe('forced colors', () => {
  it('draws hollow comparison dots and empty heatmap cells in system colors, fully opaque', async () => {
    const page = await open(
      wrap(
        chartMarkup(
          [
            { name: 'Now', data: [1, 2] },
            { name: 'Before', data: [2, 1], comparison: true },
          ],
          { type: 'line', labels: ['a', 'b'], title: 'T', alpine: false },
        ) +
          chartMarkup([{ name: 'Mon', data: [1, null] }], {
            type: 'heatmap',
            labels: ['0', '1'],
            title: 'H',
            alpine: false,
            id: 'heat',
          }),
      ),
    );
    await page.emulateMedia({ forcedColors: 'active' });
    const system = (name: string) =>
      page.evaluate((n) => {
        const probe = document.createElement('i');
        probe.style.color = n;
        document.body.append(probe);
        return getComputedStyle(probe).color;
      }, name);
    const dot = '[data-part="dot"][data-comparison]';
    expect(await style(page, dot, 'fill')).toBe(await system('Canvas'));
    expect(await style(page, dot, 'stroke')).toBe(await system('CanvasText'));
    expect(await style(page, '#heat [data-part="mark"][data-step="0"]', 'opacity')).toBe('1');
  });
});

describe('targets', () => {
  it('gives markers a 24-unit target and comparison-only bars a transparent one', async () => {
    const page = await open(
      wrap(
        chartMarkup(
          [
            { name: 'Now', data: [null, 5] },
            { name: 'Before', data: [20, 4], comparison: true },
          ],
          {
            type: 'bar',
            labels: ['A', 'B'],
            title: 'T',
            annotations: [{ at: 1, title: 'Deploy' }],
            alpine: false,
          },
        ),
      ),
    );
    expect(await page.getAttribute('[data-part="annotation"] [data-part="hit"]', 'r')).toBe('12');
    expect(await style(page, '[data-part="hit"]', 'fill')).toBe('rgba(0, 0, 0, 0)');
    expect(await style(page, '[data-part="mark"][data-empty]', 'fill')).toBe('rgba(0, 0, 0, 0)');
  });

  it('keeps a whole-track target on a horizontal row whose bar is empty', async () => {
    const page = await open(
      wrap(
        chartMarkup(
          [
            { name: 'Now', data: [10, 0] },
            { name: 'Before', data: [8, 6], comparison: true },
          ],
          { type: 'bar', orientation: 'horizontal', labels: ['a', 'b'], title: 'T', alpine: false },
        ),
      ),
    );
    const track = await box(page, '[data-part="row"]:nth-child(2) [data-part="track"]');
    const mark = await box(page, '[data-part="row"]:nth-child(2) [data-part="mark"]');
    expect(mark.width).toBeCloseTo(track.width, 0);
    expect((await box(page, '[data-part="row"]:nth-child(2) [data-part="bar"]')).width).toBe(0);
    expect(await style(page, '[data-part="row"] [data-part="comparison"]', 'pointer-events')).toBe(
      'none',
    );
  });

  it('keeps a drop-off too small to draw selectable', async () => {
    const page = await open(
      wrap(
        funnelMarkup(
          [
            { label: 'A', value: 10000 },
            { label: 'B', value: 9999 },
          ],
          { title: 'F' },
        ),
        900,
      ),
    );
    const width = await page.$eval('button[data-part="dropoff"]', (el) =>
      parseFloat(getComputedStyle(el, '::after').width),
    );
    expect(width).toBeGreaterThanOrEqual(12);
  });

  it('matches the forced-colors scale to the cells by opacity', async () => {
    const page = await open(
      wrap(
        chartMarkup([{ name: 'Mon', data: [1, 5] }], {
          type: 'heatmap',
          labels: ['0', '1'],
          title: 'H',
          alpine: false,
        }),
      ),
    );
    await page.emulateMedia({ forcedColors: 'active' });
    // Marks ease their opacity; let the switch settle.
    await page.waitForTimeout(400);
    expect(await style(page, '[data-part="scaleStep"][data-step="1"]', 'opacity')).toBe(
      await style(page, '[data-part="mark"][data-step="1"]', 'opacity'),
    );
  });
});
