/**
 * DashboardGrid (#153) in Chromium, through the Alpine component: the
 * projection lands where CSS alone puts the widgets, and mouse, touch and
 * keyboard all move and resize them, with announcements, focus and the
 * controlled layout.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from 'playwright';

import { close, data, open, settle } from './browser';

const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/dashboard-grid.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

interface Item {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  size?: string;
}

const LAYOUT: Item[] = [
  { id: 'revenue', x: 0, y: 0, w: 4, h: 2, size: 'm' },
  { id: 'orders', x: 4, y: 0, w: 4, h: 2, size: 'm' },
  { id: 'visitors', x: 8, y: 0, w: 4, h: 2, size: 'm' },
  { id: 'chart', x: 0, y: 2, w: 12, h: 2, size: 'xl' },
];

const SIZES = [
  { name: 's', w: 2, h: 1, label: 'Small' },
  { name: 'm', w: 4, h: 2, label: 'Medium' },
  { name: 'l', w: 6, h: 2, label: 'Large' },
  { name: 'xl', w: 12, h: 2, label: 'Extra large' },
];

const title = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

/** A widget as a server renders it: wide cells, in reading order. */
const widget = (item: Item) => `
  <div class="apui-dashboard-widget" data-scope="dashboard-widget" data-part="root" role="listitem"
    data-widget-id="${item.id}" data-size="${item.size ?? ''}" data-sizes="s m l xl"
    style="--apui-_col: ${item.x + 1}; --apui-_row: ${item.y + 1}; --apui-_w: ${item.w}; --apui-_h: ${item.h}">
    <div data-scope="dashboard-widget" data-part="header">
      <button type="button" data-scope="dashboard-widget" data-part="grip" aria-label="Move ${title(item.id)}">⠿</button>
      <div data-scope="dashboard-widget" data-part="titleGroup">
        <h3 data-scope="dashboard-widget" data-part="title">${title(item.id)}</h3>
      </div>
      <span data-scope="dashboard-widget" data-part="sizeChip"></span>
      <button type="button" data-scope="dashboard-widget" data-part="remove" aria-label="Remove ${title(item.id)}">×</button>
    </div>
    <div data-scope="dashboard-widget" data-part="body" inert>Body</div>
    <span data-scope="dashboard-widget" data-part="resize" aria-hidden="true"></span>
  </div>`;

/** The grid; `alpine` starts the component, `width` is the container's width. */
function dashboard({
  alpine = true,
  editing = true,
  width = 1200,
  id = 'dash',
  layout = LAYOUT,
  columns = 12,
  style = '',
}: {
  alpine?: boolean;
  editing?: boolean;
  width?: number;
  id?: string;
  layout?: Item[];
  columns?: number;
  style?: string;
} = {}) {
  const config = JSON.stringify({ layout, columns, sizes: SIZES, editing }).replace(/"/g, '&quot;');
  return `
    <style>${css}</style>
    <div id="${id}" class="apui-dashboard-grid" data-scope="dashboard-grid" data-part="root"
      style="inline-size: ${width}px; --apui-dashboard-row: 40px; --apui-dashboard-gap: 8px; ${style}"
      ${editing ? 'data-editing' : ''} ${alpine ? `x-data="apuiDashboardGrid(${config})"` : ''}>
      <div data-scope="dashboard-grid" data-part="grid" role="list" aria-label="Dashboard">
        ${layout.map(widget).join('')}
        <div data-scope="dashboard-grid" data-part="preview" aria-hidden="true" hidden></div>
      </div>
    </div>`;
}

/** Each widget's box, rounded, keyed by id. */
async function boxes(page: Page, root: string) {
  return page.evaluate((sel) => {
    const out: Record<string, number[]> = {};
    for (const el of document.querySelectorAll<HTMLElement>(`${sel} [data-widget-id]`)) {
      const rect = el.getBoundingClientRect();
      const base = document.querySelector(sel)!.getBoundingClientRect();
      out[el.dataset.widgetId!] = [
        rect.left - base.left,
        rect.top - base.top,
        rect.width,
        rect.height,
      ].map(Math.round);
    }
    return out;
  }, root);
}

const cell = (page: Page, id: string) =>
  page.evaluate((key) => {
    const el = document.querySelector<HTMLElement>(`[data-widget-id="${key}"]`)!;
    const read = (name: string) => Number(el.style.getPropertyValue(name));
    return {
      col: read('--apui-_col'),
      row: read('--apui-_row'),
      w: read('--apui-_w'),
      h: read('--apui-_h'),
    };
  }, id);

const announced = (page: Page) =>
  page.evaluate(() => document.querySelector('[data-drag-live-region]')?.textContent?.trim() ?? '');

const domOrder = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#dash [data-widget-id]')].map(
      (el) => el.dataset.widgetId,
    ),
  );

const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return (
      el?.closest('[data-widget-id]')?.getAttribute('data-widget-id') +
      ':' +
      el?.getAttribute('data-part')
    );
  });

afterAll(close);

describe('projection', () => {
  it.each([
    [1200, 12],
    [700, 6],
    [400, 1],
  ])('puts the widgets where CSS alone does, at %ipx (%i columns)', async (width) => {
    const { page, errors } = await open(
      dashboard({ alpine: false, id: 'css', width }) + dashboard({ id: 'dash', width }),
    );
    expect(await boxes(page, '#dash')).toEqual(await boxes(page, '#css'));
    expect(errors).toEqual([]);
    await page.close();
  });

  it('writes the projected cells and marks the grid placed', async () => {
    const { page } = await open(dashboard({ width: 700 }));
    expect(await page.getAttribute('#dash [data-part="grid"]', 'data-placed')).toBe('');
    // 4-wide widgets don't fit side by side in 6 columns.
    expect(await cell(page, 'orders')).toEqual({ col: 1, row: 3, w: 4, h: 2 });
    expect(await cell(page, 'chart')).toEqual({ col: 1, row: 7, w: 6, h: 2 });
    await page.close();
  });

  it('shows the size chip', async () => {
    const { page } = await open(dashboard());
    expect(await page.textContent('[data-widget-id="revenue"] [data-part="sizeChip"]')).toBe(
      'Medium',
    );
    await page.close();
  });
});

describe('keyboard', () => {
  it('picks up, moves a cell, resizes, drops and reports the layout', async () => {
    const { page, errors } = await open(dashboard());
    const events: unknown[] = [];
    await page.exposeFunction('record', (detail: unknown) => events.push(detail));
    await page.evaluate(() =>
      document
        .querySelector('#dash')!
        .addEventListener('layout-change', (event) =>
          (window as unknown as { record(d: unknown): void }).record((event as CustomEvent).detail),
        ),
    );
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-grabbed')).toBe('');
    expect(
      await page.getAttribute('[data-widget-id="revenue"] [data-part="grip"]', 'aria-pressed'),
    ).toBe('true');
    expect(await announced(page)).toBe('Revenue picked up, row 1, column 1.');

    await page.keyboard.press('ArrowDown');
    expect(await cell(page, 'revenue')).toMatchObject({ col: 1, row: 2 });
    // Nothing is committed while it's held.
    expect((await data<Item[]>(page, '#dash', 'layout'))[0]).toMatchObject({ y: 0 });
    expect(await announced(page)).toBe('Revenue, row 2, column 1.');

    await page.keyboard.press('Shift+ArrowRight');
    expect(await cell(page, 'revenue')).toMatchObject({ w: 6, h: 2 });
    expect(await announced(page)).toBe('Revenue, Large, 6 by 2.');
    expect(await page.textContent('[data-widget-id="revenue"] [data-part="sizeChip"]')).toBe(
      'Large',
    );

    await page.keyboard.press('Enter');
    await settle(page);
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-grabbed')).toBeNull();
    expect(await announced(page)).toBe('Revenue dropped, row 2, column 1.');
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'revenue')).toMatchObject({
      x: 0,
      y: 1,
      w: 6,
      size: 'l',
    });
    expect(events).toEqual([
      expect.objectContaining({ change: { type: 'resize', id: 'revenue', method: 'keyboard' } }),
    ]);
    // Reading order changed, and the DOM follows; focus stays on the grip.
    const reading = [...layout].sort((a, b) => a.y - b.y || a.x - b.x).map((item) => item.id);
    expect(reading).not.toEqual(['revenue', 'orders', 'visitors', 'chart']);
    expect(await domOrder(page)).toEqual(reading);
    expect(await focused(page)).toBe('revenue:grip');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('pushes what it lands on down', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="chart"] [data-part="grip"]');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowUp');
    expect(await cell(page, 'chart')).toMatchObject({ row: 2 });
    expect(await cell(page, 'revenue')).toMatchObject({ row: 4 });
    await page.keyboard.press('Enter');
    await settle(page);
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'orders')).toMatchObject({ y: 3 });
    await page.close();
  });

  it('cancels with Escape, and says it', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page, 'orders')).toMatchObject({ col: 6 });
    await page.keyboard.press('Escape');
    expect(await cell(page, 'orders')).toMatchObject({ col: 5 });
    expect(await announced(page)).toBe('Orders is back where it was.');
    expect(await focused(page)).toBe('orders:grip');
    await page.close();
  });

  it('stops at the grid edge and says so', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    expect(await announced(page)).toBe("Revenue can't go further.");
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    expect(await announced(page)).toBe("Revenue can't go further.");
    await page.close();
  });

  it('follows the text direction in RTL', async () => {
    const { page } = await open(dashboard(), { dir: 'rtl' });
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    // Right is toward the start in RTL.
    expect(await cell(page, 'orders')).toMatchObject({ col: 4 });
    await page.close();
  });

  it('moves through the reading order in a narrow grid, and packs it back', async () => {
    const { page } = await open(dashboard({ width: 400 }));
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    expect(await announced(page)).toBe('Revenue picked up, position 1 of 4.');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    expect(await announced(page)).toBe('Revenue, position 3 of 4.');
    await page.keyboard.press('Space');
    await settle(page);
    expect(await domOrder(page)).toEqual(['orders', 'visitors', 'revenue', 'chart']);
    const layout = await data<Item[]>(page, '#dash', 'layout');
    // Packed back into the wide layout in the new order, wide sizes kept.
    expect(layout.find((item) => item.id === 'revenue')).toMatchObject({ x: 8, y: 0, w: 4 });
    expect(layout.find((item) => item.id === 'orders')).toMatchObject({ x: 0, y: 0 });
    await page.close();
  });

  it('removes with Delete and moves focus to the next widget', async () => {
    const { page } = await open(dashboard());
    const removed: string[] = [];
    await page.exposeFunction('removed', (id: string) => removed.push(id));
    await page.evaluate(() =>
      document
        .querySelector('#dash')!
        .addEventListener('remove', (event) =>
          (window as unknown as { removed(id: string): void }).removed(
            (event as CustomEvent).detail.id,
          ),
        ),
    );
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Delete');
    await settle(page);
    expect(removed).toEqual(['orders']);
    expect((await data<Item[]>(page, '#dash', 'layout')).map((item) => item.id)).toEqual([
      'revenue',
      'visitors',
      'chart',
    ]);
    expect(await announced(page)).toBe('Orders removed.');
    expect(await focused(page)).toBe('visitors:grip');
    await page.close();
  });

  it("doesn't remove a widget with Delete when it has no remove button", async () => {
    const { page } = await open(dashboard());
    await page.evaluate(() =>
      document.querySelector('[data-widget-id="orders"] [data-part="remove"]')!.remove(),
    );
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Delete');
    await settle(page);
    expect((await data<Item[]>(page, '#dash', 'layout')).map((item) => item.id)).toEqual([
      'revenue',
      'orders',
      'visitors',
      'chart',
    ]);
    await page.close();
  });

  it('does nothing outside edit mode', async () => {
    const { page } = await open(dashboard({ editing: false }));
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-grabbed')).toBeNull();
    await page.close();
  });
});

/**
 * Where to press to pick a widget up (its title, in the header), and where
 * to move to so its start corner lands on a cell of the 1200px grid: 12
 * columns, 40px rows, 8px gaps.
 */
async function aim(page: Page, id: string, to: { x: number; y: number }) {
  const grid = (await page.locator('#dash [data-part="grid"]').boundingBox())!;
  const frame = (await page.locator(`[data-widget-id="${id}"]`).boundingBox())!;
  const handle = (await page
    .locator(`[data-widget-id="${id}"] [data-part="title"]`)
    .boundingBox())!;
  const from = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 };
  const pitch = (grid.width - 8 * 11) / 12 + 8;
  return {
    from,
    to: {
      x: grid.x + to.x * pitch + (from.x - frame.x),
      y: grid.y + to.y * 48 + (from.y - frame.y),
    },
  };
}

/** A point inside a cell of the 1200px grid. */
async function cellCentre(page: Page, x: number, y: number) {
  const box = (await page.locator('#dash [data-part="grid"]').boundingBox())!;
  const col = (box.width - 8 * 11) / 12;
  return { x: box.x + x * (col + 8) + col / 2, y: box.y + y * 48 + 20 };
}

describe('mouse', () => {
  it('drags by the header with a snapping preview and pushes, then drops', async () => {
    const { page, errors } = await open(dashboard());
    const { from, to } = await aim(page, 'revenue', { x: 6, y: 2 });
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-dragging')).toBe('');
    expect(await page.isVisible('#dash [data-part="preview"]')).toBe(true);
    const preview = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('#dash [data-part="preview"]')!;
      return [el.style.getPropertyValue('--apui-_col'), el.style.getPropertyValue('--apui-_row')];
    });
    expect(preview).toEqual(['7', '3']);
    // The chart it lands on is pushed below it.
    expect(await cell(page, 'chart')).toMatchObject({ row: 5 });
    await page.mouse.up();
    await settle(page);
    expect(await page.isVisible('#dash [data-part="preview"]')).toBe(false);
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'revenue')).toMatchObject({ x: 6, y: 2 });
    expect(layout.find((item) => item.id === 'chart')).toMatchObject({ y: 4 });
    expect(errors).toEqual([]);
    await page.close();
  });

  it("doesn't leave widgets it passed over pushed down", async () => {
    const { page } = await open(dashboard());
    const over = await aim(page, 'revenue', { x: 4, y: 1 });
    const back = await aim(page, 'revenue', { x: 0, y: 0 });
    await page.mouse.move(over.from.x, over.from.y);
    await page.mouse.down();
    await page.mouse.move(over.to.x, over.to.y, { steps: 6 });
    expect(await cell(page, 'orders')).toMatchObject({ row: 4 });
    await page.mouse.move(back.to.x, back.to.y, { steps: 6 });
    expect(await cell(page, 'orders')).toMatchObject({ row: 1 });
    await page.mouse.up();
    await settle(page);
    expect(await data<Item[]>(page, '#dash', 'layout')).toEqual(LAYOUT);
    await page.close();
  });

  it('cancels with Escape', async () => {
    const { page } = await open(dashboard());
    const { from, to } = await aim(page, 'orders', { x: 4, y: 3 });
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-dragging')).toBe('');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await cell(page, 'orders')).toMatchObject({ col: 5, row: 1 });
    expect((await data<Item[]>(page, '#dash', 'layout'))[1]).toMatchObject({ x: 4, y: 0 });
    await page.close();
  });

  it('resizes from the handle, snapping to a supported size', async () => {
    const { page } = await open(dashboard());
    const handle = (await page
      .locator('[data-widget-id="revenue"] [data-part="resize"]')
      .boundingBox())!;
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    const to = await cellCentre(page, 5, 1);
    await page.mouse.move(to.x, to.y, { steps: 6 });
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-resizing')).toBe('');
    await page.mouse.up();
    await settle(page);
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'revenue')).toMatchObject({ w: 6, size: 'l' });
    await page.close();
  });

  it("doesn't drag from a header button or outside edit mode", async () => {
    const { page } = await open(dashboard({ editing: false }));
    const { from } = await aim(page, 'revenue', { x: 0, y: 0 });
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 300, from.y + 100, { steps: 4 });
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-dragging')).toBeNull();
    await page.mouse.up();
    await page.close();
  });
});

/** Synthetic touch pointer events, as a finger sends them. */
async function touch(page: Page, type: string, x: number, y: number, target?: string) {
  await page.evaluate(
    ([kind, px, py, sel]) => {
      const el = sel
        ? document.querySelector(sel as string)!
        : document.elementFromPoint(px as number, py as number)!;
      el.dispatchEvent(
        new PointerEvent(kind as string, {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          button: kind === 'pointermove' ? -1 : 0,
          clientX: px as number,
          clientY: py as number,
        }),
      );
    },
    [type, x, y, target] as const,
  );
}

describe('touch', () => {
  it('picks up after a long-press, then drags', async () => {
    const { page } = await open(dashboard());
    const { from, to } = await aim(page, 'orders', { x: 8, y: 4 });
    await touch(page, 'pointerdown', from.x, from.y);
    await page.waitForTimeout(450);
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-dragging')).toBe('');
    await touch(page, 'pointermove', to.x, to.y);
    await touch(page, 'pointerup', to.x, to.y);
    await settle(page);
    expect(
      (await data<Item[]>(page, '#dash', 'layout')).find((item) => item.id === 'orders'),
    ).toMatchObject({
      x: 8,
      y: 4,
    });
    await page.close();
  });

  it('lets a quick swipe scroll instead', async () => {
    const { page } = await open(dashboard());
    const { from } = await aim(page, 'orders', { x: 4, y: 0 });
    await touch(page, 'pointerdown', from.x, from.y);
    await touch(page, 'pointermove', from.x, from.y + 30);
    await page.waitForTimeout(450);
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-dragging')).toBeNull();
    await touch(page, 'pointerup', from.x, from.y + 30);
    await page.close();
  });
});

describe('controlled layout', () => {
  it('shows a new layout from the server, as entangle sets it', async () => {
    const { page } = await open(dashboard());
    await page.evaluate(() => {
      const alpine = (
        window as unknown as { Alpine: { $data(el: Element): { layout: unknown[] } } }
      ).Alpine;
      const state = alpine.$data(document.querySelector('#dash')!);
      state.layout = [
        { id: 'chart', x: 0, y: 0, w: 12, h: 2, size: 'xl' },
        { id: 'revenue', x: 0, y: 2, w: 4, h: 2, size: 'm' },
        { id: 'orders', x: 4, y: 2, w: 4, h: 2, size: 'm' },
        { id: 'visitors', x: 8, y: 2, w: 4, h: 2, size: 'm' },
      ];
    });
    await settle(page);
    expect(await cell(page, 'chart')).toMatchObject({ row: 1 });
    expect(await domOrder(page)).toEqual(['chart', 'revenue', 'orders', 'visitors']);
    await page.close();
  });
});

/** A layout for a six-column widest grid, in reading order as a server renders it. */
const SIX: Item[] = [
  { id: 'orders', x: 0, y: 0, w: 2, h: 1, size: 's' },
  { id: 'revenue', x: 3, y: 2, w: 2, h: 1, size: 's' },
];

describe('responsive column counts', () => {
  it('never shows more tracks than the widest grid has', async () => {
    const { page } = await open(
      dashboard({ width: 700, columns: 4, style: '--apui-dashboard-columns: 4' }),
    );
    const tracks = await page.$eval(
      '#dash [data-part="grid"]',
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
    );
    expect(tracks).toBe(4);
    await page.close();
  });

  it('places widgets where CSS alone does when the medium count equals the widest', async () => {
    const style = '--apui-dashboard-columns: 6; --apui-dashboard-columns-md: 6';
    const { page, errors } = await open(
      dashboard({ alpine: false, id: 'css', width: 700, columns: 6, style, layout: SIX }) +
        dashboard({ id: 'dash', width: 700, columns: 6, style, layout: SIX }),
    );
    expect(await boxes(page, '#dash')).toEqual(await boxes(page, '#css'));
    expect(errors).toEqual([]);
    await page.close();
  });
});

describe('events', () => {
  it('bubbles layout-change and remove to ancestors', async () => {
    const { page } = await open(dashboard());
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { seen: string[] }).seen = seen;
      document.addEventListener('layout-change', () => seen.push('layout-change'));
      document.addEventListener('remove', () => seen.push('remove'));
    });
    await page.click('[data-widget-id="orders"] [data-part="remove"]');
    await settle(page);
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([
      'remove',
      'layout-change',
    ]);
    await page.close();
  });
});

describe('pointer in RTL', () => {
  it('keeps the column when a widget is only dragged down', async () => {
    const { page } = await open(dashboard(), { dir: 'rtl' });
    const grip = (await page
      .locator('[data-widget-id="orders"] [data-part="title"]')
      .boundingBox())!;
    const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 48 * 5, { steps: 8 });
    await page.mouse.up();
    await settle(page);
    expect(
      (await data<Item[]>(page, '#dash', 'layout')).find((item) => item.id === 'orders'),
    ).toMatchObject({ x: 4 });
    await page.close();
  });
});

describe('focus after a change', () => {
  it('leaves focus where someone moved it inside the grid', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await settle(page);
    await page.focus('[data-widget-id="visitors"] [data-part="grip"]');
    // A re-render inside the restore window.
    await page.evaluate(() => {
      const grid = document.querySelector('#dash [data-part="grid"]')!;
      grid.appendChild(document.createElement('span'));
    });
    await settle(page);
    expect(await focused(page)).toBe('visitors:grip');
    await page.close();
  });
});

describe('edit mode ending mid-gesture', () => {
  it("doesn't pick a widget up when editing stops during a long-press", async () => {
    const { page } = await open(dashboard());
    const { from, to } = await aim(page, 'orders', { x: 8, y: 4 });
    await touch(page, 'pointerdown', from.x, from.y);
    await page.evaluate(() => {
      const alpine = (window as unknown as { Alpine: { $data(el: Element): { editing: boolean } } })
        .Alpine;
      alpine.$data(document.querySelector('#dash')!).editing = false;
    });
    await page.waitForTimeout(450);
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-dragging')).toBeNull();
    await touch(page, 'pointermove', to.x, to.y);
    await touch(page, 'pointerup', to.x, to.y);
    await settle(page);
    expect(await data<Item[]>(page, '#dash', 'layout')).toEqual(LAYOUT);
    await page.close();
  });

  it("doesn't start a mouse drag after editing stops", async () => {
    const { page } = await open(dashboard());
    const { from, to } = await aim(page, 'orders', { x: 8, y: 4 });
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.evaluate(() => {
      const alpine = (window as unknown as { Alpine: { $data(el: Element): { editing: boolean } } })
        .Alpine;
      alpine.$data(document.querySelector('#dash')!).editing = false;
    });
    await settle(page);
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    await settle(page);
    expect(await data<Item[]>(page, '#dash', 'layout')).toEqual(LAYOUT);
    await page.close();
  });
});

/** Records `layout-change` details on `window.changes`. */
async function recordChanges(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { changes: unknown[] };
    w.changes = [];
    document
      .querySelector('#dash')!
      .addEventListener('layout-change', (event) => w.changes.push((event as CustomEvent).detail));
  });
}

const changes = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { changes: { change: Record<string, string> }[] }).changes ?? [],
  );

describe('single clicks instead of dragging (WCAG 2.5.7)', () => {
  it('picks a widget up by clicking its grip, and drops it with a second click', async () => {
    const { page, errors } = await open(dashboard());
    await page.click('[data-widget-id="revenue"] [data-part="grip"]');
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-grabbed')).toBe('');
    expect(
      await page.getAttribute('[data-widget-id="revenue"] [data-part="grip"]', 'aria-pressed'),
    ).toBe('true');
    expect(await announced(page)).toBe('Revenue picked up, row 1, column 1.');
    expect(await focused(page)).toBe('revenue:grip');
    // Arrow keys work after a click pick-up, as after Space.
    await page.keyboard.press('ArrowDown');
    expect(await cell(page, 'revenue')).toMatchObject({ row: 2 });
    await page.click('[data-widget-id="revenue"] [data-part="grip"]');
    await settle(page);
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-grabbed')).toBeNull();
    expect(
      await page.getAttribute('[data-widget-id="revenue"] [data-part="grip"]', 'aria-pressed'),
    ).toBe('false');
    expect(await announced(page)).toBe('Revenue dropped, row 2, column 1.');
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'revenue')).toMatchObject({ y: 1 });
    expect(errors).toEqual([]);
    await page.close();
  });

  it('puts a held widget where the grid is clicked', async () => {
    const { page } = await open(dashboard());
    await recordChanges(page);
    await page.click('[data-widget-id="orders"] [data-part="grip"]');
    // A cell the chart covers: the widget lands there and pushes the chart down.
    const to = await cellCentre(page, 4, 3);
    await page.mouse.click(to.x, to.y);
    await settle(page);
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'orders')).toMatchObject({ x: 4, y: 3 });
    expect(layout.find((item) => item.id === 'chart')!.y).toBeGreaterThanOrEqual(5);
    expect((await changes(page)).map((detail) => detail.change)).toEqual([
      { type: 'move', id: 'orders', method: 'pointer' },
    ]);
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-grabbed')).toBeNull();
    await page.close();
  });

  it("toggles once for Space and the click a keyup can follow it with", async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="visitors"] [data-part="grip"]');
    await page.keyboard.press('Space');
    // Firefox sends a click (detail 0) on Space's keyup even when keydown was prevented.
    await page.evaluate(() =>
      document
        .querySelector<HTMLElement>('[data-widget-id="visitors"] [data-part="grip"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 })),
    );
    expect(
      await page.getAttribute('[data-widget-id="visitors"] [data-part="grip"]', 'aria-pressed'),
    ).toBe('true');
    await page.keyboard.press('Escape');
    await page.close();
  });

  it("doesn't leave a widget held after a pointer drag of its grip", async () => {
    const { page } = await open(dashboard());
    const grip = (await page
      .locator('[data-widget-id="revenue"] [data-part="grip"]')
      .boundingBox())!;
    const to = await cellCentre(page, 6, 3);
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    await settle(page);
    expect(await page.getAttribute('[data-widget-id="revenue"]', 'data-grabbed')).toBeNull();
    expect(
      await page.getAttribute('[data-widget-id="revenue"] [data-part="grip"]', 'aria-pressed'),
    ).toBe('false');
    await page.close();
  });

  it('steps the size with a size chip rendered as a button', async () => {
    const { page } = await open(dashboard());
    await recordChanges(page);
    await page.evaluate(() => {
      const chip = document.querySelector('[data-widget-id="revenue"] [data-part="sizeChip"]')!;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('data-scope', 'dashboard-widget');
      button.setAttribute('data-part', 'sizeChip');
      button.textContent = chip.textContent;
      chip.replaceWith(button);
    });
    await page.click('[data-widget-id="revenue"] [data-part="sizeChip"]');
    await settle(page);
    const layout = await data<Item[]>(page, '#dash', 'layout');
    expect(layout.find((item) => item.id === 'revenue')).toMatchObject({ w: 6, size: 'l' });
    expect((await changes(page)).map((detail) => detail.change)).toEqual([
      { type: 'resize', id: 'revenue', method: 'pointer' },
    ]);
    expect(await announced(page)).toBe('Revenue, Large, 6 by 2.');
    expect(
      await page.getAttribute('[data-widget-id="revenue"] [data-part="sizeChip"]', 'aria-label'),
    ).toBe('Change size of Revenue, now Large');
    // The largest size wraps to the smallest.
    await page.click('[data-widget-id="revenue"] [data-part="sizeChip"]');
    await settle(page);
    await page.click('[data-widget-id="revenue"] [data-part="sizeChip"]');
    await settle(page);
    expect(
      (await data<Item[]>(page, '#dash', 'layout')).find((item) => item.id === 'revenue'),
    ).toMatchObject({ size: 's' });
    await page.close();
  });
});

describe('announcements (D-073)', () => {
  it("speaks through the page's Announcer when there is one", async () => {
    const { page } = await open(
      `<div x-data="apuiAnnouncer({ delay: 10, clearAfter: 0 })" data-scope="announcer" data-part="root">
        <div id="polite" data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
        <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
      </div>` + dashboard(),
    );
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.waitForTimeout(60);
    expect(await page.textContent('#polite')).toBe('Revenue picked up, row 1, column 1.');
    expect(await announced(page)).toBe('');
    await page.keyboard.press('Escape');
    await page.close();
  });

  it('has the fallback region on the page before anything is said', async () => {
    const { page } = await open(dashboard());
    expect(
      await page.evaluate(() => document.querySelector('[data-drag-live-region]')?.textContent),
    ).toBe('');
    await page.close();
  });
});

describe('a held widget losing focus', () => {
  it('is let go when focus leaves to nothing', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.evaluate(() =>
      document.querySelector<HTMLElement>('[data-widget-id="orders"] [data-part="grip"]')!.blur(),
    );
    await settle(page);
    expect(
      await page.getAttribute('[data-widget-id="orders"] [data-part="grip"]', 'aria-pressed'),
    ).toBe('false');
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-grabbed')).toBeNull();
    expect(await announced(page)).toBe('Orders is back where it was.');
    await page.close();
  });

  it('stays held when a re-render replaces the grip', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.evaluate(() => {
      const grip = document.querySelector('[data-widget-id="orders"] [data-part="grip"]')!;
      grip.replaceWith(grip.cloneNode(true));
    });
    await settle(page);
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-grabbed')).toBe('');
    expect(await focused(page)).toBe('orders:grip');
    await page.keyboard.press('Escape');
    await page.close();
  });

  it('lets go with Escape wherever focus is', async () => {
    const { page } = await open(dashboard());
    await page.focus('[data-widget-id="orders"] [data-part="grip"]');
    await page.keyboard.press('Space');
    // An Escape the grip doesn't get (focus is elsewhere, the window's own).
    await page.evaluate(() =>
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    );
    expect(await page.getAttribute('[data-widget-id="orders"]', 'data-grabbed')).toBeNull();
    await page.close();
  });
});

describe('column count', () => {
  it("treats a column count that isn't a number as 12", async () => {
    const { page } = await open(dashboard({ columns: 'twelve' as unknown as number }));
    await page.focus('[data-widget-id="revenue"] [data-part="grip"]');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page, 'revenue')).toEqual({ col: 2, row: 1, w: 4, h: 2 });
    await page.keyboard.press('Escape');
    await page.close();
  });
});

describe('a morph that keeps the widgets (Alpine)', () => {
  it('writes the projected cells and data-placed back', async () => {
    const { page } = await open(dashboard({ width: 700 }));
    const projected = await cell(page, 'orders');
    expect(projected).toEqual({ col: 1, row: 3, w: 4, h: 2 });
    // What a morph of the server's markup does: wide cells, no data-placed.
    await page.evaluate(() => {
      document.querySelector('#dash [data-part="grid"]')!.removeAttribute('data-placed');
      document
        .querySelector('[data-widget-id="orders"]')!
        .setAttribute('style', '--apui-_col: 5; --apui-_row: 1; --apui-_w: 4; --apui-_h: 2');
    });
    await settle(page);
    expect(await cell(page, 'orders')).toEqual(projected);
    expect(await page.getAttribute('#dash [data-part="grid"]', 'data-placed')).toBe('');
    await page.close();
  });
});
