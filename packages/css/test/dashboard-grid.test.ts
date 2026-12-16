/**
 * DashboardGrid (#153) in a real browser (Chromium): the column count per
 * container width, the stored cells in the widest grid and reading-order
 * flow in narrower ones, density, the edit tools' sizes, the held and
 * dragged looks, reduced motion, the states and RTL.
 */
import { chromium, type Browser, type Page } from 'playwright';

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
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body>${body}</body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string) =>
  page.$eval(
    selector,
    (element, prop) => getComputedStyle(element).getPropertyValue(prop).trim(),
    property,
  );

const box = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
  });

const widget = (id: string, col: number, row: number, w: number, h: number, extra = '') => `
  <div class="apui-dashboard-widget" data-scope="dashboard-widget" data-part="root" role="listitem"
    id="${id}" style="--apui-_col:${col};--apui-_row:${row};--apui-_w:${w};--apui-_h:${h}" ${extra}>
    <div data-scope="dashboard-widget" data-part="header">
      <button type="button" data-scope="dashboard-widget" data-part="grip" aria-label="Move ${id}"></button>
      <div data-scope="dashboard-widget" data-part="titleGroup"><h3 data-scope="dashboard-widget" data-part="title">${id}</h3></div>
      <span data-scope="dashboard-widget" data-part="sizeChip">Medium</span>
      <button type="button" data-scope="dashboard-widget" data-part="remove" aria-label="Remove ${id}"></button>
    </div>
    <div data-scope="dashboard-widget" data-part="body">Body</div>
    <span data-scope="dashboard-widget" data-part="resize" aria-hidden="true"></span>
  </div>`;

/** Two 4×2 widgets at columns 5 and 1 of row 1, in DOM order a, b. */
const grid = (width: number, attrs = '', placed = '') => `
  <div class="apui-dashboard-grid" data-scope="dashboard-grid" data-part="root" ${attrs}
    style="inline-size:${width}px;--apui-dashboard-row:40px;--apui-dashboard-gap:8px">
    <div data-scope="dashboard-grid" data-part="grid" role="list" ${placed}>
      ${widget('a', 5, 1, 4, 2)}${widget('b', 1, 1, 4, 2)}
      <div data-scope="dashboard-grid" data-part="preview" aria-hidden="true" hidden></div>
    </div>
  </div>`;

const columns = (page: Page) =>
  page.$eval(
    '[data-part="grid"]',
    (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
  );

describe('grid', () => {
  it.each([
    [1200, 12],
    [800, 6],
    [400, 1],
  ])('shows %ipx as %i columns, from the container width', async (width, count) => {
    const page = await open(grid(width));
    expect(await columns(page)).toBe(count);
    await page.close();
  });

  it('places widgets at their stored cells in the widest grid', async () => {
    const page = await open(grid(1200));
    const a = await box(page, '#a');
    const b = await box(page, '#b');
    expect(b.x).toBeLessThan(a.x);
    expect(a.y).toBe(b.y);
    // Two 40px rows and an 8px gap.
    expect(a.height).toBe(88);
    await page.close();
  });

  it('flows them in DOM order in a narrower grid, each as wide as it allows', async () => {
    const page = await open(grid(400));
    const a = await box(page, '#a');
    const b = await box(page, '#b');
    expect(a.y).toBeLessThan(b.y);
    expect(a.width).toBe(400);
    await page.close();
  });

  it('uses the projected cells once the controller marks the grid placed', async () => {
    const page = await open(grid(400, '', 'data-placed'));
    // Both say row 1 here, so they share it: the controller writes real cells.
    expect((await box(page, '#a')).y).toBe((await box(page, '#b')).y);
    await page.close();
  });

  it('takes the column counts from the custom properties', async () => {
    const page = await open(
      `<style>.apui-dashboard-grid{--apui-dashboard-columns:16;--apui-dashboard-columns-md:8}</style>${grid(1200)}${grid(800).replace('apui-dashboard-grid"', 'apui-dashboard-grid" id="md"')}`,
    );
    const counts = await page.$$eval('[data-part="grid"]', (els) =>
      els.map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
    );
    expect(counts).toEqual([16, 8]);
    await page.close();
  });

  it('reads its size from component tokens, with the defaults the tokens package defines', async () => {
    const page = await open(
      grid(1200).replace('--apui-dashboard-row:40px;--apui-dashboard-gap:8px', ''),
    );
    const tokens = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return ['columns', 'columns-md', 'columns-sm', 'row', 'gap'].map((name) =>
        root.getPropertyValue(`--apui-dashboard-${name}`).trim(),
      );
    });
    expect(tokens.slice(0, 3)).toEqual(['12', '6', '1']);
    expect(tokens[3]).not.toBe('');
    expect(tokens[4]).not.toBe('');
    const [columns, rows] = await page.$eval('[data-part="grid"]', (el) => [
      getComputedStyle(el).gridTemplateColumns.split(' ').length,
      getComputedStyle(el).gridAutoRows,
    ]);
    expect(columns).toBe(12);
    expect(rows).toBe('64px');
    await page.close();
  });

  it('follows density in its gap and default row height', async () => {
    const page = await open(
      `<div data-density="compact">${grid(1200).replace('--apui-dashboard-row:40px;--apui-dashboard-gap:8px', '')}</div>
       <div data-density="comfortable">${grid(1200).replace('--apui-dashboard-row:40px;--apui-dashboard-gap:8px', '')}</div>`,
    );
    const gaps = await page.$$eval('[data-part="grid"]', (els) =>
      els.map((el) => [getComputedStyle(el).rowGap, getComputedStyle(el).gridAutoRows]),
    );
    expect(Number.parseFloat(gaps[0]![0]!)).toBeLessThan(Number.parseFloat(gaps[1]![0]!));
    expect(Number.parseFloat(gaps[0]![1]!)).toBeLessThan(Number.parseFloat(gaps[1]![1]!));
    await page.close();
  });
});

describe('widget', () => {
  it('has edit tools of at least 24px, and 44px in comfortable density', async () => {
    const page = await open(
      `${grid(1200, 'data-editing')}<div data-density="comfortable">${grid(1200, 'data-editing').replace(/id="([ab])"/g, 'id="c$1"')}</div>`,
    );
    for (const part of ['grip', 'remove', 'resize']) {
      const normal = await box(page, `#a [data-part="${part}"]`);
      const comfortable = await box(page, `#ca [data-part="${part}"]`);
      expect(Math.min(normal.width, normal.height)).toBeGreaterThanOrEqual(24);
      expect(Math.min(comfortable.width, comfortable.height)).toBeGreaterThanOrEqual(44);
    }
    await page.close();
  });

  it('marks a held widget with an outline off its edge, not color alone', async () => {
    const page = await open(grid(1200, 'data-editing').replace('id="a"', 'id="a" data-grabbed'));
    expect(await style(page, '#a', 'outline-style')).toBe('solid');
    expect(await style(page, '#a', 'outline-width')).toBe('2px');
    expect(await style(page, '#b', 'outline-style')).toBe('none');
    await page.close();
  });

  it('lifts and follows the pointer while dragged, and not with reduced motion', async () => {
    const markup = grid(1200, 'data-editing')
      .replace('id="a"', 'id="a" data-dragging data-grabbed')
      .replace('--apui-_col:5;', '--apui-_col:5;--apui-_dx:30px;--apui-_dy:10px;');
    const page = await open(markup);
    expect(await style(page, '#a', 'translate')).toBe('30px 10px');
    expect(await style(page, '#a', 'scale')).toBe('1.02');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await style(page, '#a', 'translate')).toBe('none');
    expect(await style(page, '#a', 'scale')).toBe('none');
    await page.close();
  });

  it('colors the error state and keeps the others muted', async () => {
    const page = await open(
      `<div class="apui-dashboard-widget" data-scope="dashboard-widget" data-part="root">
        <div data-scope="dashboard-widget" data-part="body">
          <div id="error" data-scope="dashboard-widget" data-part="state" data-state="error">Couldn't load.</div>
          <div id="empty" data-scope="dashboard-widget" data-part="state" data-state="empty">Nothing yet.</div>
        </div>
      </div>`,
    );
    expect(await style(page, '#error', 'color')).not.toBe(await style(page, '#empty', 'color'));
    await page.close();
  });

  it('puts the resize handle in the end corner, mirrored in RTL', async () => {
    const page = await open(grid(1200, 'data-editing'), 'data-theme="light" dir="rtl"');
    const frame = await box(page, '#a');
    const handle = await box(page, '#a [data-part="resize"]');
    expect(handle.x).toBe(frame.x + 1);
    expect(await style(page, '#a [data-part="resize"]', 'cursor')).toBe('nesw-resize');
    // Columns count from the right in RTL: b (column 1) is right of a (column 5).
    expect((await box(page, '#b')).x).toBeGreaterThan(frame.x);
    await page.close();
  });
});
