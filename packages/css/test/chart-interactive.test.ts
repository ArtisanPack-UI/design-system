/**
 * Chart 1.1, #169 and #170, in Chromium through the reference markup: pattern
 * fills over bars, slices and areas and on their legend keys, haloed direct
 * labels, pressed and clickable marks, and the threshold line, its label
 * after it in the reading direction, and the outlined band.
 */
import { chromium, type Browser, type Page } from 'playwright';

import { chartMarkup } from '../../behavior/test/chart-markup';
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

const rgb = (page: Page, value: string) =>
  page.evaluate((color) => {
    const probe = document.createElement('i');
    probe.style.color = color;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }, value);

const wrap = (inner: string, width = 640) => `<div style="inline-size: ${width}px">${inner}</div>`;

const BUCKETS = [
  '0–9',
  '10–19',
  '20–29',
  '30–39',
  '40–49',
  '50–59',
  '60–69',
  '70–79',
  '80–89',
  '90–99',
];
const SCORES = [
  { name: 'Sessions', data: [14200, 4100, 2300, 1500, 1100, 900, 412, 1310, 2900, 5660] },
];
const histogram = (dir = 'ltr') =>
  `<div dir="${dir}">${chartMarkup(SCORES, {
    type: 'bar',
    labels: BUCKETS,
    title: 'Score distribution',
    alpine: false,
    patterns: true,
    threshold: {
      at: '70–79',
      label: 'Threshold 70',
      below: 'Counted as human',
      above: 'Counted as bot',
    },
    band: { start: '60–69', label: 'Borderline 60–69' },
  })}</div>`;

describe('patterns (#170)', () => {
  it('overlays the surface-ink pattern on bars, letting the pointer through', async () => {
    const page = await open(wrap(histogram()));
    const fill = '[data-part="patternFill"]';
    expect(await style(page, fill, 'pointer-events')).toBe('none');
    expect(await page.getAttribute(fill, 'fill')).toBe('url(#chart-pattern-2)');
    const line = '[data-part="pattern"][data-pattern="2"] line';
    expect(await style(page, line, 'stroke')).toBe(await rgb(page, 'var(--apui-surface-default)'));
    expect(await style(page, line, 'opacity')).toBe('0.55');
  });

  it('draws an area chart’s pattern in the series color, and keys the legend with it', async () => {
    const page = await open(
      wrap(
        chartMarkup(
          [
            { name: 'Desktop', data: [3, 4, 5] },
            { name: 'Mobile', data: [2, 3, 4] },
          ],
          { type: 'area', labels: ['a', 'b', 'c'], title: 'T', alpine: false, patterns: true },
        ),
      ),
    );
    const line = '[data-part="pattern"][data-pattern="2"] line';
    expect(await style(page, line, 'stroke')).toBe(await rgb(page, 'var(--apui-chart-2)'));
    const swatch = '[data-part="swatch"][data-pattern="2"]';
    expect(await style(page, swatch, 'background-image')).toContain('repeating-linear-gradient');
    expect(await style(page, '[data-part="swatch"][data-series="1"]', 'background-image')).toBe(
      'none',
    );
  });

  it('keeps the patterns, in system colors, under forced colors', async () => {
    const page = await open(wrap(histogram()));
    await page.emulateMedia({ forcedColors: 'active' });
    const line = '[data-part="pattern"][data-pattern="2"] line';
    expect(await style(page, line, 'stroke')).toBe(await rgb(page, 'Canvas'));
    expect(await style(page, line, 'opacity')).toBe('1');
    expect(await style(page, '[data-part="threshold"]', 'stroke')).toBe(
      await rgb(page, 'CanvasText'),
    );
  });
});

describe('direct labels (#170)', () => {
  it('halos the labels in the surface', async () => {
    const page = await open(
      wrap(
        chartMarkup([{ name: 'A', data: [1, 2] }], {
          type: 'line',
          labels: ['a', 'b'],
          title: 'T',
          alpine: false,
          directLabels: true,
        }),
      ),
    );
    const label = '[data-part="directLabel"]';
    expect(await style(page, label, 'fill')).toBe(await rgb(page, 'var(--apui-text-default)'));
    expect(await style(page, label, 'stroke')).toBe(await rgb(page, 'var(--apui-surface-default)'));
    expect(await style(page, label, 'paint-order')).toBe('stroke');
  });
});

describe('interactive marks (#170)', () => {
  it('shows a pointer on filtering marks and outlines the pressed one', async () => {
    const page = await open(
      wrap(
        chartMarkup([{ name: 'Visitors', data: [8100, 5230] }], {
          labels: ['Chrome', 'Safari'],
          title: 'Browsers',
          alpine: false,
          dimension: 'Browser',
          selected: ['Safari'],
        }),
      ),
    );
    expect(await style(page, '[data-part="mark"][data-index="0"]', 'cursor')).toBe('pointer');
    expect(await style(page, '[data-part="mark"][data-index="0"]', 'stroke')).toBe('none');
    const pressed = '[data-part="mark"][aria-pressed="true"]';
    expect(await style(page, pressed, 'stroke')).toBe(await rgb(page, 'var(--apui-text-default)'));
    expect(await style(page, pressed, 'stroke-width')).toBe('2px');
  });

  it('leaves marks without a dimension with the default cursor', async () => {
    const page = await open(
      wrap(chartMarkup([1, 2], { labels: ['a', 'b'], title: 'T', alpine: false })),
    );
    expect(await style(page, '[data-part="mark"]', 'cursor')).toBe('auto');
  });
});

describe('threshold and band (#169)', () => {
  it('draws the line, its label after it, and the band as a warning outline', async () => {
    const page = await open(wrap(histogram()));
    expect(await style(page, '[data-part="threshold"]', 'stroke')).toBe(
      await rgb(page, 'var(--apui-text-default)'),
    );
    expect(await style(page, '[data-part="thresholdLabel"]', 'text-anchor')).toBe('start');
    const band = 'rect[data-part="band"]';
    expect(await style(page, band, 'fill')).toBe('none');
    expect(await style(page, band, 'stroke')).toBe(
      await rgb(page, 'var(--apui-color-warning-border)'),
    );
    const key = '[data-part="swatch"][data-band]';
    expect(await style(page, key, 'border-top-color')).toBe(
      await rgb(page, 'var(--apui-color-warning-border)'),
    );
  });

  it('moves the label to the line’s other side in RTL, and keeps the line and bars in place', async () => {
    const page = await open(wrap(histogram()) + wrap(histogram('rtl')));
    const labels = await page.$$eval('[data-part="thresholdLabel"]', (texts) =>
      texts.map((text) => {
        const line = (text as SVGTextElement).ownerSVGElement!.querySelector(
          '[data-part="threshold"]',
        )!;
        const own = text.getBoundingClientRect();
        const at = line.getBoundingClientRect();
        return { after: own.left >= at.left, before: own.right <= at.right };
      }),
    );
    expect(labels).toEqual([
      { after: true, before: false },
      { after: false, before: true },
    ]);
    const lines = await page.$$eval('[data-part="threshold"]', (all) =>
      all.map((line) => {
        const own = line.getBoundingClientRect();
        const svg = (line as SVGElement).ownerSVGElement!.getBoundingClientRect();
        return Math.round(own.left - svg.left);
      }),
    );
    expect(lines[0]).toBe(lines[1]);
  });
});
