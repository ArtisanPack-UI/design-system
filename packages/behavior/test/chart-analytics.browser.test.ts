/**
 * The Chart controller's 1.1 additions in Chromium, through the Alpine
 * adapter and the reference markup (#164 to #168): tooltip rows for the
 * comparison, horizontal bars anchored on their own box, annotation and
 * unusual-day markers as buttons that dispatch select events, and arrow-key
 * movement between heatmap cells with one tab stop.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from 'playwright';

import { close, open, settle } from './browser';
import { chartMarkup } from './chart-markup';

const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/chart.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

const page = (body: string, dir = 'ltr') =>
  open(`<style>${css}</style><div style="inline-size: 640px">${body}</div>`, { dir });

const tooltip = (p: Page) =>
  p.$eval('[data-part="tooltip"]', (el) => ({
    hidden: (el as HTMLElement).hidden,
    text: el.textContent,
    rows: [...el.querySelectorAll('[data-part="tooltipRow"]')].map((row) => ({
      key:
        row.querySelector('[data-part="swatch"]')?.getAttribute('data-series') ??
        (row.querySelector('[data-comparison]') ? 'comparison' : null),
      change: row.hasAttribute('data-change'),
      text: row.textContent,
    })),
  }));

/** Records the chart's select events on window.events. */
const listen = (p: Page) =>
  p.evaluate(() => {
    const events: unknown[] = [];
    (window as unknown as { events: unknown[] }).events = events;
    for (const name of ['annotation-select', 'anomaly-select']) {
      document.addEventListener(name, (event) =>
        events.push({ name, detail: (event as CustomEvent).detail }),
      );
    }
  });
const events = (p: Page) => p.evaluate(() => (window as unknown as { events: unknown[] }).events);

afterAll(close);

describe('comparison tooltip rows (#164)', () => {
  it('shows a keyed row per series, a dashed comparison key and a change row', async () => {
    const { page: p, errors } = await page(
      chartMarkup(
        [
          { name: '1 – 5 Dec', data: [10, 20, 30] },
          {
            name: '24 – 28 Nov',
            data: [12, 0, 25],
            comparison: true,
            labels: ['Mon 24', 'Tue 25', 'Wed 26'],
          },
        ],
        { type: 'line', labels: ['Mon 1', 'Tue 2', 'Wed 3'], title: 'Visitors' },
      ),
    );
    await p.focus('[data-part="mark"][data-index="2"]');
    await settle(p);
    expect(await tooltip(p)).toEqual({
      hidden: false,
      text: '3 of 3Wed 330Wed 2625Change+20.0%',
      rows: [
        { key: '1', change: false, text: 'Wed 330' },
        { key: 'comparison', change: false, text: 'Wed 2625' },
        { key: null, change: true, text: 'Change+20.0%' },
      ],
    });
    // The comparison's dot shows with the category's point.
    expect(await p.getAttribute('[data-part="point"][data-index="2"]', 'visibility')).toBe(
      'visible',
    );
    expect(errors).toEqual([]);
  });

  it('falls back to the body when no row is usable', async () => {
    const { page: p } = await page(chartMarkup([1, 2], { title: 'T' }));
    await p.$eval('[data-part="mark"]', (el) => el.setAttribute('data-tooltip-rows', '[null]'));
    await p.focus('[data-part="mark"]');
    await settle(p);
    expect((await tooltip(p)).text).toBe('1');
  });

  it('falls back to the body when the rows are not a list', async () => {
    const { page: p } = await page(chartMarkup([1, 2], { title: 'T' }));
    await p.$eval('[data-part="mark"]', (el) => el.setAttribute('data-tooltip-rows', '{"bad":'));
    await p.focus('[data-part="mark"]');
    await settle(p);
    expect((await tooltip(p)).rows).toEqual([]);
    expect((await tooltip(p)).text).toBe('1');
  });
});

describe('horizontal bars (#166)', () => {
  it('anchors the tooltip above the hovered row, in LTR and RTL', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const { page: p } = await page(
        chartMarkup([{ name: 'Visitors', data: [6912, 4105, 2388] }], {
          type: 'bar',
          orientation: 'horizontal',
          labels: ['google.com', 'Direct', 'newsletter'],
          title: 'Top sources',
        }),
        dir,
      );
      for (const index of ['0', '2']) {
        await p.focus(`[data-part="mark"][data-index="${index}"]`);
        await settle(p);
        const placed = await p.evaluate((i) => {
          const bar = document
            .querySelector(`[data-part="mark"][data-index="${i}"]`)!
            .getBoundingClientRect();
          const tip = document.querySelector('[data-part="tooltip"]')!.getBoundingClientRect();
          return {
            center: tip.left + tip.width / 2 - (bar.left + bar.width / 2),
            above: bar.top - tip.bottom,
            below: tip.top - bar.bottom,
          };
        }, index);
        // Centered on the bar, 8px clear of it above or below, never over it.
        expect(Math.abs(placed.center)).toBeLessThan(1);
        expect([Math.round(placed.above), Math.round(placed.below)]).toContain(8);
      }
      expect((await tooltip(p)).text).toBe('newsletter2,388');
    }
  });
});

describe('annotation and unusual-day markers (#165)', () => {
  const markup = chartMarkup([{ name: 'Sessions', data: [900, 920, 1412, 940, 930] }], {
    type: 'line',
    title: 'Sessions',
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    annotations: [
      { id: 'deploy', at: 1, title: 'Deploy 2.4', kind: 'deploy' },
      { id: 'goal', at: 4, title: 'Goal edited' },
    ],
    anomalies: [{ id: 'spike', at: 'Wed' }],
    expected: { low: [780, 780, 780, 780, 780], high: [960, 960, 960, 960, 960] },
  });

  it('shows the annotation on hover and focus, and selects it by click, Enter or Space', async () => {
    const { page: p, errors } = await page(markup);
    await listen(p);
    const marker = `[data-part="annotation"][data-ids='["deploy"]']`;
    await p.hover(marker);
    await settle(p);
    expect((await tooltip(p)).text).toBe('TueDeploy 2.4');
    await p.click(marker);
    await p.focus(`[data-part="annotation"][data-ids='["goal"]']`);
    await p.keyboard.press('Enter');
    await p.keyboard.press('Space');
    expect(await events(p)).toEqual([
      { name: 'annotation-select', detail: { ids: ['deploy'] } },
      { name: 'annotation-select', detail: { ids: ['goal'] } },
      { name: 'annotation-select', detail: { ids: ['goal'] } },
    ]);
    expect(errors).toEqual([]);
  });

  it('names the unusual day, opens its point and selects it', async () => {
    const { page: p } = await page(markup);
    await listen(p);
    const marker = '[data-part="anomaly"]';
    expect(await p.getAttribute(marker, 'aria-label')).toBe(
      'Unusual: 1,412 on Wed. The usual range is 780 to 960.',
    );
    await p.focus(marker);
    await settle(p);
    expect((await tooltip(p)).text).toBe(
      'UnusualUnusual: 1,412 on Wed. The usual range is 780 to 960.',
    );
    expect(await p.getAttribute('[data-part="point"][data-index="2"]', 'visibility')).toBe(
      'visible',
    );
    await p.keyboard.press('Enter');
    expect(await events(p)).toEqual([
      { name: 'anomaly-select', detail: { id: 'spike', index: 2, ids: ['spike'] } },
    ]);
    await p.keyboard.press('Escape');
    expect((await tooltip(p)).hidden).toBe(true);
  });

  it('selects every unusual day of a cluster too many to draw apart (CHART-8)', async () => {
    const { page: p, errors } = await page(
      chartMarkup([{ name: 'V', data: [1, 2, 3, 4, 5] }], {
        type: 'line',
        width: 160,
        title: 'T',
        anomalies: [
          { id: 'a', at: 0 },
          { id: 'b', at: 4 },
          { id: 'c', at: 4 },
          { id: 'd', at: 4 },
          { id: 'e', at: 3 },
          { id: 'f', at: 2 },
          { id: 'g', at: 1 },
        ],
      }),
    );
    await listen(p);
    await p.focus('[data-part="anomaly"][data-cluster]');
    await p.keyboard.press('Enter');
    expect(await events(p)).toEqual([
      { name: 'anomaly-select', detail: { id: 'b', index: 4, ids: ['b', 'c', 'd'] } },
    ]);
    expect(errors).toEqual([]);
  });

  it("doesn't select a marker by other keys or select marks", async () => {
    const { page: p } = await page(markup);
    await listen(p);
    await p.focus('[data-part="annotation"]');
    await p.keyboard.press('ArrowRight');
    await p.click('[data-part="mark"][data-index="0"]', { force: true });
    expect(await events(p)).toEqual([]);
  });
});

describe('heatmap (#168)', () => {
  const week = ['Mon', 'Tue', 'Wed'].map((name, row) => ({
    name,
    data: [1, 2, 3, 4].map((hour) => hour * (row + 1)),
  }));

  it('keeps one tab stop and moves it with the arrows, Home and End', async () => {
    const { page: p, errors } = await page(
      chartMarkup(week, { type: 'heatmap', labels: ['0', '1', '2', '3'], title: 'When' }),
    );
    const focused = () =>
      p.evaluate(() => {
        const el = document.activeElement!;
        return `${el.getAttribute('data-row')},${el.getAttribute('data-index')}`;
      });
    const stops = () =>
      p.$$eval('[data-part="mark"][tabindex="0"]', (cells) =>
        cells.map((cell) => `${cell.getAttribute('data-row')},${cell.getAttribute('data-index')}`),
      );
    expect(await stops()).toEqual(['0,0']);
    await p.focus('[data-part="mark"][data-row="0"][data-index="0"]');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('ArrowDown');
    expect(await focused()).toBe('1,1');
    expect(await stops()).toEqual(['1,1']);
    await p.keyboard.press('End');
    expect(await focused()).toBe('1,3');
    await p.keyboard.press('ArrowRight');
    expect(await focused()).toBe('1,3');
    await p.keyboard.press('Home');
    await p.keyboard.press('ArrowUp');
    await p.keyboard.press('ArrowUp');
    expect(await focused()).toBe('0,0');
    await settle(p);
    expect((await tooltip(p)).text).toBe('Mon, 01');
    expect(errors).toEqual([]);
  });
});

describe('review fixes', () => {
  it('passes ids holding spaces whole, and still reads space-separated ids', async () => {
    const { page: p } = await page(
      chartMarkup([{ name: 'V', data: [1, 2] }], {
        type: 'line',
        title: 'T',
        annotations: [{ id: 'launch day', at: 0, title: 'Launch' }],
      }),
    );
    await listen(p);
    await p.click('[data-part="annotation"]');
    await p.$eval('[data-part="annotation"]', (el) => el.setAttribute('data-ids', 'a b'));
    await p.click('[data-part="annotation"]');
    expect(await events(p)).toEqual([
      { name: 'annotation-select', detail: { ids: ['launch day'] } },
      { name: 'annotation-select', detail: { ids: ['a', 'b'] } },
    ]);
  });

  it('moves the heatmap tab stop to a clicked cell', async () => {
    const { page: p } = await page(
      chartMarkup([{ name: 'Mon', data: [1, 2, 3] }], {
        type: 'heatmap',
        labels: ['0', '1', '2'],
        title: 'H',
      }),
    );
    await p.click('[data-part="mark"][data-index="2"]');
    expect(
      await p.$$eval('[data-part="mark"][tabindex="0"]', (cells) =>
        cells.map((c) => c.getAttribute('data-index')),
      ),
    ).toEqual(['2']);
  });
});

describe('1.1 release review fixes', () => {
  const markup = (options: Record<string, unknown> = {}) =>
    chartMarkup([{ name: 'Sessions', data: [900, 920, 1412, 940, 930] }], {
      type: 'line',
      title: 'Sessions',
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      annotations: [
        { id: 'deploy', at: 1, title: 'Deploy 2.4' },
        { id: 'goal', at: 4, title: 'Goal edited' },
      ],
      anomalies: [{ id: 'spike', at: 'Wed' }],
      ...options,
    });

  it('keeps marker targets at least 24px in a 320px card, scrolling the plot (CHART-1)', async () => {
    const { page: p } = await open(
      `<style>${css}</style><div style="inline-size: 320px">${markup()}</div>`,
    );
    const widths = await p.$$eval('[data-part="hit"]', (hits) =>
      hits.map((hit) => hit.getBoundingClientRect().width),
    );
    expect(widths).toHaveLength(3);
    for (const width of widths) expect(width).toBeGreaterThanOrEqual(24);
    expect(await p.$eval('[data-part="body"]', (body) => body.scrollWidth > body.clientWidth)).toBe(
      true,
    );
    // Scrolled to the end, the last marker's tooltip is still above it, inside the body.
    await p.$eval('[data-part="body"]', (body) => (body.scrollLeft = body.scrollWidth));
    await p.focus(`[data-part="annotation"][data-ids='["goal"]']`);
    await settle(p);
    const placed = await p.evaluate(() => {
      const body = document.querySelector('[data-part="body"]')!.getBoundingClientRect();
      const tip = document.querySelector('[data-part="tooltip"]')!.getBoundingClientRect();
      return { left: tip.left - body.left, right: body.right - tip.right };
    });
    expect(placed.left).toBeGreaterThanOrEqual(-0.5);
    expect(placed.right).toBeGreaterThanOrEqual(-0.5);
  });

  it('leaves a chart without buttons at the card width', async () => {
    const { page: p } = await open(
      `<style>${css}</style><div style="inline-size: 320px">${chartMarkup([1, 2, 3], { type: 'line', labels: ['a', 'b', 'c'] })}</div>`,
    );
    expect(
      await p.$eval('[data-part="plot"]', (plot) => plot.getBoundingClientRect().width),
    ).toBeLessThanOrEqual(320);
  });

  it('keeps the tooltip while the pointer moves onto it, and hides when it leaves (CHART-3)', async () => {
    const { page: p } = await page(markup());
    const marker = `[data-part="annotation"][data-ids='["deploy"]']`;
    await p.hover(marker);
    await settle(p);
    expect((await tooltip(p)).hidden).toBe(false);
    const box = await p.$eval('[data-part="tooltip"]', (el) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom };
    });
    // The tooltip never covers its marker: the marker stays clickable.
    const hit = await p.$eval(marker, (el) => {
      const rect = el.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    });
    expect(box.bottom <= hit.top + 0.5 || box.top >= hit.bottom - 0.5).toBe(true);
    await p.mouse.move(box.x, (box.top + box.bottom) / 2, { steps: 4 });
    expect((await tooltip(p)).hidden).toBe(false);
    expect(await p.$eval(marker, (el) => el.getAttribute('data-state'))).toBe('active');
    await p.mouse.move(box.x, 600);
    expect((await tooltip(p)).hidden).toBe(true);
    const kept = await p.evaluate(() => {
      const tip = document.querySelector('[data-part="tooltip"]') as HTMLElement;
      const mark = document.querySelector('[data-part="mark"][data-index="2"]')!;
      mark.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      mark.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: tip }));
      const after = tip.hidden;
      tip.dispatchEvent(
        new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }),
      );
      return [after, tip.hidden];
    });
    expect(kept).toEqual([false, true]);
  });

  it('selects a marker once for a held or modified Enter (CHART-12)', async () => {
    const { page: p } = await page(markup());
    await listen(p);
    await p.$eval(`[data-part="annotation"][data-ids='["goal"]']`, (el) => {
      for (const init of [
        { repeat: true },
        { ctrlKey: true },
        { metaKey: true },
        { altKey: true },
      ]) {
        el.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }),
        );
      }
    });
    expect(await events(p)).toEqual([]);
    await p.focus(`[data-part="annotation"][data-ids='["goal"]']`);
    await p.keyboard.press('Enter');
    expect(await events(p)).toEqual([{ name: 'annotation-select', detail: { ids: ['goal'] } }]);
  });
});
