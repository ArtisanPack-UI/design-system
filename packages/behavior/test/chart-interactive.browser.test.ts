/**
 * Interactive Chart marks in Chromium (#170, D-069), through the Alpine
 * adapter and the reference markup: one tab stop moved by the arrow keys,
 * Home and End, and `mark-select` from a click, Enter or Space, never from
 * the Other row or a chart without a dimension.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from 'playwright';

import { close, open } from './browser';
import { chartMarkup } from './chart-markup';

const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/chart.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

const page = (body: string, dir = 'ltr') =>
  open(`<style>${css}</style><div style="inline-size: 640px">${body}</div>`, { dir });

const listen = (p: Page) =>
  p.evaluate(() => {
    const events: unknown[] = [];
    (window as unknown as { events: unknown[] }).events = events;
    document.addEventListener('mark-select', (event) => events.push((event as CustomEvent).detail));
  });
const events = (p: Page) => p.evaluate(() => (window as unknown as { events: unknown[] }).events);
const focused = (p: Page) =>
  p.evaluate(() => document.activeElement?.getAttribute('data-index') ?? null);
const stops = (p: Page) =>
  p.$$eval('[data-part="mark"][tabindex="0"]', (marks) =>
    marks.map((mark) => mark.getAttribute('data-index')),
  );

const BROWSERS = ['Chrome', 'Safari', 'Firefox', 'Edge'];
const VISITORS = [{ name: 'Visitors', data: [8100, 5230, 1900, 1200] }];

afterAll(close);

describe('interactive bars (#170)', () => {
  const markup = chartMarkup(VISITORS, {
    labels: BROWSERS,
    title: 'Browsers',
    dimension: 'Browser',
    selected: ['Firefox'],
  });

  it('keeps one tab stop on the pressed bar and moves it with the arrows, Home and End', async () => {
    const { page: p, errors } = await page(markup);
    expect(await stops(p)).toEqual(['2']);
    expect(await p.getAttribute('[data-part="mark"][data-index="2"]', 'aria-pressed')).toBe('true');
    await p.focus('[data-part="mark"][data-index="2"]');
    await p.keyboard.press('ArrowLeft');
    expect(await focused(p)).toBe('1');
    expect(await stops(p)).toEqual(['1']);
    await p.keyboard.press('ArrowUp');
    expect(await focused(p)).toBe('0');
    await p.keyboard.press('ArrowLeft');
    expect(await focused(p)).toBe('0');
    await p.keyboard.press('End');
    expect(await focused(p)).toBe('3');
    await p.keyboard.press('ArrowDown');
    expect(await focused(p)).toBe('3');
    await p.keyboard.press('Home');
    await p.keyboard.press('ArrowRight');
    expect(await focused(p)).toBe('1');
    expect(errors).toEqual([]);
  });

  it('dispatches mark-select from a click, Enter or Space', async () => {
    const { page: p } = await page(markup);
    await listen(p);
    await p.click('[data-part="mark"][data-index="1"]');
    expect(await stops(p)).toEqual(['1']);
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
    await p.keyboard.press('Space');
    const safari = { dimension: 'Browser', value: 'Safari', index: 1, series: 1 };
    const firefox = { dimension: 'Browser', value: 'Firefox', index: 2, series: 1 };
    expect(await events(p)).toEqual([safari, firefox, firefox]);
  });

  it('ignores Enter with a modifier', async () => {
    const { page: p } = await page(markup);
    await listen(p);
    await p.focus('[data-part="mark"][data-index="2"]');
    await p.keyboard.press('Control+Enter');
    await p.keyboard.press('Meta+Enter');
    await p.keyboard.press('Alt+Enter');
    expect(await events(p)).toEqual([]);
  });

  it('selects nothing in a chart without a dimension', async () => {
    const { page: p } = await page(chartMarkup(VISITORS, { labels: BROWSERS, title: 'Browsers' }));
    await listen(p);
    await p.click('[data-part="mark"][data-index="1"]');
    await p.keyboard.press('Enter');
    await p.keyboard.press('ArrowRight');
    expect(await events(p)).toEqual([]);
    expect(await focused(p)).toBe('1');
  });
});

describe('interactive rows (#170)', () => {
  it('moves through every row, the Other row included, but never selects it', async () => {
    const { page: p, errors } = await page(
      chartMarkup([{ name: 'Visitors', data: [6912, 4105, 2388, 1640] }], {
        type: 'bar',
        orientation: 'horizontal',
        labels: ['google.com', 'Direct', 'newsletter', 'linkedin.com'],
        limit: 2,
        dimension: 'Source',
        title: 'Sources',
      }),
      'rtl',
    );
    await listen(p);
    await p.focus('[data-part="mark"][data-index="0"]');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    expect(await focused(p)).toBe('2');
    await p.keyboard.press('Enter');
    await p.click('[data-part="mark"][data-index="2"]');
    await p.keyboard.press('Home');
    await p.keyboard.press(' ');
    expect(await events(p)).toEqual([
      { dimension: 'Source', value: 'google.com', index: 0, series: 1 },
    ]);
    expect(errors).toEqual([]);
  });
});

describe('interactive donut (#170)', () => {
  it('names the slice with the hint and selects it', async () => {
    const { page: p } = await page(
      chartMarkup([7412, 9806, 1000], {
        type: 'donut',
        labels: ['Mobile', 'Desktop', 'Tablet'],
        dimension: 'Device',
        title: 'Devices',
        patterns: true,
      }),
    );
    await listen(p);
    expect(await p.getAttribute('[data-part="mark"][data-index="0"]', 'aria-label')).toBe(
      'Mobile: 7,412, 40.7%. Press Enter to filter by Device.',
    );
    // The pattern overlay lets the pointer through to the slice.
    expect(await p.$$eval('[data-part="patternFill"]', (fills) => fills.length)).toBe(2);
    // A point inside the slice, between its anchor on the outer edge and the center,
    // where its pattern overlay lies on top.
    const point = await p.$eval('[data-part="mark"][data-index="1"]', (mark) => {
      const svg = mark.closest('svg')!;
      const box = svg.getBoundingClientRect();
      const scale = box.width / svg.viewBox.baseVal.width;
      const x = Number(mark.getAttribute('data-anchor-x'));
      const y = Number(mark.getAttribute('data-anchor-y'));
      const inward = (value: number) => 80 + (value - 80) * 0.85;
      return { x: box.left + inward(x) * scale, y: box.top + inward(y) * scale };
    });
    await p.mouse.click(point.x, point.y);
    expect(await events(p)).toEqual([
      { dimension: 'Device', value: 'Desktop', index: 1, series: 2 },
    ]);
  });
});

describe('pressed rows (CHART-13)', () => {
  it('outlines a pressed row on its track, even when its bar is 0% wide', async () => {
    const { page: p } = await page(
      chartMarkup([{ name: 'Visitors', data: [6912, 4105, 0] }], {
        type: 'bar',
        orientation: 'horizontal',
        labels: ['google.com', 'Direct', 'newsletter'],
        dimension: 'Source',
        selected: ['newsletter'],
        title: 'Sources',
      }),
    );
    const style = (selector: string) =>
      p.$eval(selector, (el) => {
        const computed = getComputedStyle(el);
        return { style: computed.outlineStyle, width: el.getBoundingClientRect().width };
      });
    const pressed = '[data-part="mark"][aria-pressed="true"]';
    expect(await p.getAttribute(pressed, 'data-index')).toBe('2');
    expect(await style(pressed)).toMatchObject({ style: 'solid' });
    expect((await style(pressed)).width).toBeGreaterThan(0);
    expect((await style('[data-part="mark"][aria-pressed="false"]')).style).toBe('none');
    // Focused, the focus ring takes over, in its own color.
    const color = () => p.$eval(pressed, (el) => getComputedStyle(el).outlineColor);
    const unfocused = await color();
    await p.focus(pressed);
    await p.keyboard.press('ArrowUp');
    await p.keyboard.press('ArrowDown');
    expect(await p.evaluate(() => document.activeElement?.matches(':focus-visible'))).toBe(true);
    expect(await color()).not.toBe(unfocused);
  });
});
