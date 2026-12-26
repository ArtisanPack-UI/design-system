/**
 * The GeoMap controller in Chromium, through its Alpine component and the
 * reference markup (#171, D-071): the tooltip on hover and focus, Escape,
 * tile-select from a click, Enter and Space, and arrow-key movement of the
 * one tab stop across the grid, which doesn't mirror in RTL.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

import { geoMapMarkup } from './chart-markup';

const require = createRequire(import.meta.url);
const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/geo-map.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

let browser: Browser;
let script: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const result = await build({
    stdin: {
      contents: `import { geoMapComponent } from './src/alpine/geo-map';
document.addEventListener('alpine:init', () => window.Alpine.data('apuiGeoMap', geoMapComponent));`,
      resolveDir: join(__dirname, '..'),
      loader: 'ts',
    },
    bundle: true,
    format: 'iife',
    target: 'es2020',
    write: false,
  });
  script = result.outputFiles[0]!.text;
});

afterAll(async () => {
  await browser?.close();
});

const visitors = [
  { code: 'US', value: 8240 },
  { code: 'DE', value: 2592 },
  { code: 'GB', value: 1893 },
  { code: 'CA', value: 1509 },
  { code: 'FR', value: 864 },
];

async function open(body: string, dir = 'ltr'): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(`<!doctype html><html dir="${dir}" data-theme="light"><head><style>${css}
[hidden] { display: none !important; }</style></head><body style="margin: 0">
<div style="inline-size: 640px">${body}</div>
<script>${script}</script>
<script>${readFileSync(require.resolve('alpinejs/dist/cdn.min.js'), 'utf8')}</script>
</body></html>`);
  await page.waitForFunction(() => (window as unknown as { Alpine?: unknown }).Alpine);
  await page.evaluate(() => {
    const events: unknown[] = [];
    (window as unknown as { events: unknown[] }).events = events;
    document.addEventListener('tile-select', (event) => events.push((event as CustomEvent).detail));
  });
  return { page, errors };
}

const tile = (code: string) => `[data-part="tile"][data-code="${code}"]`;
const events = (page: Page) =>
  page.evaluate(() => (window as unknown as { events: unknown[] }).events);
const tooltip = (page: Page) =>
  page.$eval('[data-part="tooltip"]', (el) => ({
    hidden: (el as HTMLElement).hidden,
    text: el.textContent,
  }));
const focused = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('data-code') ?? null);
const stops = (page: Page) =>
  page.$$eval('button[data-part="tile"][tabindex="0"]', (els) =>
    els.map((el) => el.getAttribute('data-code')),
  );

describe('tooltip', () => {
  it('shows a tile’s name and value on hover, above it, and hides on leave', async () => {
    const { page, errors } = await open(
      geoMapMarkup(visitors, { title: 'Visitors', locale: 'en' }),
    );
    await page.hover(tile('DE'));
    expect(await tooltip(page)).toEqual({ hidden: false, text: 'Germany2,592' });
    expect(await page.$eval(tile('DE'), (el) => el.getAttribute('data-state'))).toBe('active');
    const tip = await page.$eval(
      '[data-part="tooltip"]',
      (el) => el.getBoundingClientRect().bottom,
    );
    const top = await page.$eval(tile('DE'), (el) => el.getBoundingClientRect().top);
    expect(tip).toBeLessThanOrEqual(top);
    await page.mouse.move(0, 800);
    expect((await tooltip(page)).hidden).toBe(true);
    // A tile with no value has no tooltip.
    await page.hover(tile('BR'));
    expect((await tooltip(page)).hidden).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('shows again over the same tile after a morph resets it', async () => {
    const { page } = await open(geoMapMarkup(visitors, { title: 'Visitors', locale: 'en' }));
    await page.hover(tile('DE'));
    expect((await tooltip(page)).hidden).toBe(false);
    // What a poll's morph does: the server markup has no state and a hidden tooltip.
    await page.evaluate(() => {
      document.querySelector('[data-code="DE"]')!.removeAttribute('data-state');
      (document.querySelector('[data-part="tooltip"]') as HTMLElement).hidden = true;
    });
    // The pointer, still in the tile, crosses one of its parts: another mouseover.
    await page.$eval(tile('DE'), (el) =>
      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })),
    );
    expect(await tooltip(page)).toEqual({ hidden: false, text: 'Germany2,592' });
    await page.close();
  });

  it('shows on focus and hides on Escape', async () => {
    const { page } = await open(
      geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country', locale: 'en' }),
    );
    await page.focus(tile('US'));
    expect(await tooltip(page)).toEqual({ hidden: false, text: 'United States8,240' });
    await page.keyboard.press('Escape');
    expect((await tooltip(page)).hidden).toBe(true);
    await page.close();
  });
});

describe('tile-select', () => {
  it('fires from a click, Enter and Space with the dimension, code, value and index', async () => {
    const { page } = await open(
      geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country' }),
    );
    await page.click(tile('GB'));
    await page.focus(tile('US'));
    await page.keyboard.press('Enter');
    await page.keyboard.press(' ');
    expect(await events(page)).toEqual([
      { dimension: 'Country', code: 'GB', value: 1893, index: 2 },
      { dimension: 'Country', code: 'US', value: 8240, index: 0 },
      { dimension: 'Country', code: 'US', value: 8240, index: 0 },
    ]);
    await page.close();
  });

  it('never fires without a dimension: the map is one image', async () => {
    const { page } = await open(geoMapMarkup(visitors, { title: 'Visitors' }));
    await page.click(tile('GB'));
    expect(await events(page)).toEqual([]);
    expect(await page.$$('button[data-part="tile"]')).toHaveLength(0);
    expect(await page.$eval('[data-part="grid"]', (el) => el.getAttribute('role'))).toBe('img');
    await page.close();
  });
});

describe('keyboard', () => {
  it.each(['ltr', 'rtl'])(
    'moves one tab stop across the grid with the arrows, Home and End (%s)',
    async (dir) => {
      const { page } = await open(
        geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country' }),
        dir,
      );
      expect(await stops(page)).toEqual(['CA']);
      await page.focus(tile('CA'));
      // CA (row 1) → US below it.
      await page.keyboard.press('ArrowDown');
      expect(await focused(page)).toBe('US');
      // East of the US on its row: GB (row 2, the next tile with a value).
      await page.keyboard.press('ArrowRight');
      expect(await focused(page)).toBe('GB');
      await page.keyboard.press('ArrowLeft');
      expect(await focused(page)).toBe('US');
      await page.keyboard.press('End');
      expect(await focused(page)).toBe('FR');
      await page.keyboard.press('Home');
      expect(await focused(page)).toBe('CA');
      expect(await stops(page)).toEqual(['CA']);
      await page.close();
    },
  );

  it('gives the tab stop to a tile focused by a click', async () => {
    const { page } = await open(
      geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country' }),
    );
    await page.click(tile('DE'));
    expect(await stops(page)).toEqual(['DE']);
    await page.close();
  });
});

describe('nested maps', () => {
  const outer = '#outer > [data-part="body"]';
  const inner = '#inner > [data-part="body"]';
  const body = geoMapMarkup(
    [
      { code: 'US', value: 8240 },
      { code: 'DE', value: 2592 },
    ],
    { id: 'outer', title: 'Outer', dimension: 'Country', locale: 'en' },
  ).replace(
    '</h3>',
    `</h3>${geoMapMarkup(
      [
        { code: 'CA', value: 1509 },
        { code: 'FR', value: 864 },
      ],
      { id: 'inner', title: 'Inner', dimension: 'Region', locale: 'en' },
    )}`,
  );
  const ownTile = (map: string, code: string) => `${map} ${tile(code)}`;
  const ownStops = (page: Page, map: string) =>
    page.$$eval(`${map} button[data-part="tile"][tabindex="0"]`, (els) =>
      els.map((el) => el.getAttribute('data-code')),
    );

  it('shows a tooltip only in the map that owns the tile', async () => {
    const { page, errors } = await open(body);
    await page.hover(ownTile(outer, 'DE'));
    expect(await page.locator(`${outer} > [data-part="tooltip"]`).textContent()).toBe(
      'Germany2,592',
    );
    expect(await page.locator(`${outer} > [data-part="tooltip"]`).isVisible()).toBe(true);
    expect(await page.locator(`${inner} > [data-part="tooltip"]`).isHidden()).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('keeps keyboard navigation and tab stops inside each map', async () => {
    const { page, errors } = await open(body);
    const outerBefore = await ownStops(page, outer);
    await page.focus(ownTile(inner, 'FR'));
    expect(await ownStops(page, inner)).toEqual(['FR']);
    expect(await ownStops(page, outer)).toEqual(outerBefore);
    await page.focus(ownTile(outer, 'DE'));
    await page.keyboard.press('Home');
    expect(await focused(page)).toBe('US');
    expect(await ownStops(page, inner)).toEqual(['FR']);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('dismisses only the focused map tooltip with Escape', async () => {
    const { page, errors } = await open(body);
    const outerTip = page.locator(`${outer} > [data-part="tooltip"]`);
    const innerTip = page.locator(`${inner} > [data-part="tooltip"]`);
    await page.focus(ownTile(inner, 'FR'));
    await page.hover(ownTile(outer, 'DE'));
    expect(await outerTip.isVisible()).toBe(true);
    expect(await innerTip.isVisible()).toBe(true);
    await page.keyboard.press('Escape');
    expect(await outerTip.isVisible()).toBe(true);
    expect(await innerTip.isHidden()).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('dispatches one selection from the owning map', async () => {
    const { page, errors } = await open(body);
    await page.click(ownTile(inner, 'FR'));
    expect(await events(page)).toEqual([{ dimension: 'Region', code: 'FR', value: 864, index: 1 }]);
    expect(errors).toEqual([]);
    await page.close();
  });
});

describe('1.1 release review fixes', () => {
  it('keeps interactive tiles at least 24px on a narrow card, scrolling the map (CHART-2)', async () => {
    const world = [
      ...visitors,
      { code: 'BR', value: 300 },
      { code: 'JP', value: 700 },
      { code: 'AU', value: 500 },
      { code: 'NZ', value: 90 },
      { code: 'ZA', value: 120 },
    ];
    const { page } = await open(
      `<div style="inline-size: 360px">${geoMapMarkup(world, { title: 'Visitors', dimension: 'Country', layout: 'world' })}</div>`,
    );
    const sizes = await page.$$eval('button[data-part="tile"]', (els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect();
        return [box.width, box.height];
      }),
    );
    expect(sizes.length).toBe(world.length);
    for (const [width, height] of sizes) {
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    }
    // A tile scrolled into view still gets its tooltip above it, in the body.
    await page.$eval(tile('NZ'), (el) => el.scrollIntoView({ inline: 'end' }));
    await page.hover(tile('NZ'));
    const placed = await page.evaluate(() => {
      const tip = document.querySelector('[data-part="tooltip"]')!.getBoundingClientRect();
      const own = document.querySelector('[data-code="NZ"]')!.getBoundingClientRect();
      return { center: tip.left + tip.width / 2, tile: own.left + own.width / 2 };
    });
    expect(Math.abs(placed.center - placed.tile)).toBeLessThan(40);
    await page.close();
  });

  it('keeps the tooltip while the pointer moves onto it, and hides when it leaves (CHART-3)', async () => {
    const { page } = await open(geoMapMarkup(visitors, { title: 'Visitors', locale: 'en' }));
    await page.hover(tile('DE'));
    expect((await tooltip(page)).hidden).toBe(false);
    expect(
      await page.$eval('[data-part="tooltip"]', (el) => getComputedStyle(el).pointerEvents),
    ).not.toBe('none');
    // Through the gap, then onto the tooltip.
    const box = (await page.$eval('[data-part="tooltip"]', (el) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, bottom: rect.bottom, top: rect.top };
    }))!;
    await page.mouse.move(box.x, box.bottom + 4);
    expect((await tooltip(page)).hidden).toBe(false);
    await page.mouse.move(box.x, (box.top + box.bottom) / 2);
    expect((await tooltip(page)).hidden).toBe(false);
    expect(await page.$eval(tile('DE'), (el) => el.getAttribute('data-state'))).toBe('active');
    // Leaving the tooltip for the page hides it.
    await page.mouse.move(box.x, 0);
    await page.mouse.move(0, 800);
    expect((await tooltip(page)).hidden).toBe(true);
    // Dispatched: mouseout to the tooltip keeps it, from it to outside hides it.
    await page.hover(tile('GB'));
    const kept = await page.evaluate(() => {
      const tip = document.querySelector('[data-part="tooltip"]') as HTMLElement;
      document
        .querySelector('[data-code="GB"]')!
        .dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: tip }));
      const after = tip.hidden;
      tip.dispatchEvent(
        new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }),
      );
      return [after, tip.hidden];
    });
    expect(kept).toEqual([false, true]);
    await page.close();
  });

  it('fires tile-select once for a held Enter (CHART-12)', async () => {
    const { page } = await open(
      geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country' }),
    );
    await page.focus(tile('US'));
    await page.$eval(tile('US'), (el) => {
      for (let i = 0; i < 3; i += 1) {
        const event = new KeyboardEvent('keydown', {
          key: 'Enter',
          repeat: true,
          bubbles: true,
          cancelable: true,
        });
        el.dispatchEvent(event);
        // A real held key clicks the button only when its keydown isn't prevented.
        if (!event.defaultPrevented) (el as HTMLElement).click();
      }
    });
    expect(await events(page)).toEqual([]);
    await page.keyboard.press('Enter');
    expect(await events(page)).toHaveLength(1);
    await page.close();
  });
});
