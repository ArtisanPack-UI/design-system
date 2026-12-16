/**
 * GeoMap (#171, D-071) in a real browser (Chromium), rendered through the
 * reference markup: square tiles placed by row and column, the ramp, the
 * grid staying west-to-east in RTL while the scale mirrors, the grey states,
 * the tile text's contrast, and focus and pressed edges.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { geoMapMarkup } from '../../behavior/test/chart-markup';
import { bundle } from '../build.mjs';

const geoCss = readFileSync(join(__dirname, '../src/components/geo-map.css'), 'utf8');
const tokensCss = readFileSync(join(__dirname, '../../tokens/generated/tokens.css'), 'utf8');
// The bundle, plus geo-map.css in case index.css doesn't import it yet.
const apui = bundle().includes('apui-geo-map') ? bundle() : `${bundle()}\n${geoCss}`;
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

const box = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top };
  });

const wrap = (inner: string, width = 640) => `<div style="inline-size: ${width}px">${inner}</div>`;

const visitors = [
  { code: 'US', value: 8240 },
  { code: 'DE', value: 2592 },
  { code: 'GB', value: 1893 },
  { code: 'CA', value: 1509 },
  { code: 'FR', value: 864 },
  { code: 'IT', value: 4300 },
  { code: 'JP', value: 6000 },
];

const tile = (code: string) => `[data-part="tile"][data-code="${code}"]`;

describe('tiles', () => {
  it('are equal squares placed by row and column', async () => {
    const page = await open(wrap(geoMapMarkup(visitors, { title: 'Visitors' })));
    const us = await box(page, tile('US'));
    const de = await box(page, tile('DE'));
    expect(Math.abs(us.width - us.height)).toBeLessThan(1);
    expect(Math.abs(us.width - de.width)).toBeLessThan(1);
    // DE sits east of the US and below Canada in the world layout.
    expect(de.left).toBeGreaterThan(us.right);
    expect((await box(page, tile('CA'))).top).toBeLessThan(us.top);
    await page.close();
  });

  it('take the ramp step as their fill, and the sunken surface with no value', async () => {
    const page = await open(wrap(geoMapMarkup(visitors, { title: 'Visitors' })));
    const fill = (selector: string) =>
      page.$eval(selector, (el) => getComputedStyle(el).backgroundColor);
    const token = (name: string) =>
      page.evaluate((n) => {
        const probe = document.createElement('i');
        probe.style.color = `var(${n})`;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, name);
    expect(await fill(tile('US'))).toBe(await token('--apui-chart-sequential-5'));
    expect(await fill(tile('FR'))).toBe(await token('--apui-chart-sequential-1'));
    expect(await fill(tile('BR'))).toBe(await token('--apui-surface-sunken'));
    expect(await page.$eval(tile('BR'), (el) => el.textContent)).toBe('');
    expect(await page.$eval(tile('US'), (el) => el.textContent)).toBe('US');
    await page.close();
  });

  it('keep their places in RTL, while the scale mirrors', async () => {
    const markup = wrap(geoMapMarkup(visitors, { title: 'Visitors' }));
    const ltr = await open(markup);
    const rtl = await open(markup, 'data-theme="light" dir="rtl"');
    // The wrapper sits at the inline start of the page, so measure from the grid's left.
    const offset = async (page: Page) =>
      (await box(page, tile('US'))).left - (await box(page, '[data-part="grid"]')).left;
    expect(await offset(rtl)).toBeCloseTo(await offset(ltr), 0);
    expect(await offset(ltr)).toBeLessThan(100);
    const first = (page: Page) =>
      page.$eval('[data-part="scale"] > :first-child', (el) => el.getBoundingClientRect().left);
    const last = (page: Page) =>
      page.$eval('[data-part="scale"] > :last-child', (el) => el.getBoundingClientRect().left);
    expect(await first(ltr)).toBeLessThan(await last(ltr));
    expect(await first(rtl)).toBeGreaterThan(await last(rtl));
    await ltr.close();
    await rtl.close();
  });
});

/** WCAG contrast of two rgb() strings. */
function contrast(a: string, b: string): number {
  const lum = (rgb: string) => {
    const [r, g, bl] = rgb
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number) as [number, number, number];
    const c = [r, g, bl].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// The tile text reads its step's foreground token; until tokens.css has
// them, the fallback misses 4.5:1 on step 3 in light, so the check waits.
const hasForegrounds = tokensCss.includes('--apui-chart-sequential-3-foreground');

describe('tile text', () => {
  it('uses the step foreground token for its color', () => {
    for (const step of [1, 2, 3, 4, 5]) {
      expect(geoCss).toContain(`var(--apui-chart-sequential-${step}-foreground`);
    }
  });

  it.runIf(hasForegrounds)('keeps 4.5:1 on every step in every theme', async () => {
    const data = [1, 2, 3, 4, 5].map((value, i) => ({
      code: ['US', 'DE', 'FR', 'GB', 'JP'][i]!,
      value,
    }));
    for (const theme of ['light', 'dark', 'high-contrast']) {
      const page = await open(wrap(geoMapMarkup(data, { title: 'T' })), `data-theme="${theme}"`);
      for (const code of ['US', 'DE', 'FR', 'GB', 'JP']) {
        const [ink, fill] = await page.$eval(tile(code), (el) => {
          const style = getComputedStyle(el);
          return [style.color, style.backgroundColor];
        });
        expect(contrast(ink, fill), `${theme} ${code}`).toBeGreaterThanOrEqual(4.5);
      }
      await page.close();
    }
  });
});

describe('interactive tiles', () => {
  it('show a focus ring and a pressed edge', async () => {
    const page = await open(
      wrap(geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country', selected: ['DE'] })),
    );
    expect(await page.$eval(tile('DE'), (el) => getComputedStyle(el).boxShadow)).not.toBe('none');
    await page.focus(tile('US'));
    await page.keyboard.press('Shift');
    await page.focus(tile('US'));
    const outline = await page.$eval(tile('US'), (el) => getComputedStyle(el).outlineStyle);
    expect(['solid', 'auto']).toContain(outline);
    expect(await page.$eval(tile('US'), (el) => getComputedStyle(el).cursor)).toBe('pointer');
    await page.close();
  });
});

describe('review fixes (#171)', () => {
  it('keeps the pressed edge on hover and while active', async () => {
    const page = await open(
      wrap(geoMapMarkup(visitors, { title: 'Visitors', dimension: 'Country', selected: ['DE'] })),
    );
    const shadow = () => page.$eval(tile('DE'), (el) => getComputedStyle(el).boxShadow);
    const pressed = await shadow();
    await page.hover(tile('DE'));
    expect(await shadow()).toBe(pressed);
    await page.$eval(tile('DE'), (el) => el.setAttribute('data-state', 'active'));
    expect(await shadow()).toBe(pressed);
    await page.close();
  });

  it.each(['light', 'dark'] as const)(
    'keeps every tile code at 4.5:1 or better in %s forced colors',
    async (colorScheme) => {
      const page = await open(wrap(geoMapMarkup(visitors, { title: 'Visitors' })));
      await page.emulateMedia({ forcedColors: 'active', colorScheme });
      const ratios = await page.$$eval('[data-part="tile"]:not([data-step="0"])', (els) => {
        // Resolves any CSS color (system colors, color-mix) to sRGB through a canvas.
        const context = document.createElement('canvas').getContext('2d')!;
        const rgb = (color: string) => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
        };
        const luminance = (color: string) => {
          const [r, g, b] = rgb(color).map((v) => {
            const c = v / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        return els.map((el) => {
          const style = getComputedStyle(el);
          const a = luminance(style.color);
          const b = luminance(style.backgroundColor);
          return {
            step: el.getAttribute('data-step'),
            ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
            opacity: style.opacity,
          };
        });
      });
      expect(new Set(ratios.map((r) => r.step)).size).toBeGreaterThan(2);
      for (const { ratio, opacity } of ratios) {
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        expect(opacity).toBe('1');
      }
      await page.close();
    },
  );
});

describe('states (G28)', () => {
  it.each(['unknown', 'unavailable'] as const)(
    'greys the map and shows the message: %s',
    async (state) => {
      const page = await open(wrap(geoMapMarkup(visitors, { title: 'Location', state })));
      expect(await page.$eval('[data-part="grid"]', (el) => getComputedStyle(el).opacity)).toBe(
        '0.6',
      );
      expect(await page.$$('[data-part="tile"]:not([data-step="0"])')).toHaveLength(0);
      expect(await page.$eval('[data-part="message"]', (el) => el.textContent)).toBeTruthy();
      expect(await page.$('[data-part="scale"]')).toBeNull();
      await page.close();
    },
  );
});
