/**
 * DatePicker and its time mode (#55) in Chromium: the field box on the shared
 * field anatomy, the day states the spec draws, the time column, and RTL.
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
  const page = await browser.newPage();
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

const day = (value: number, attrs = '') =>
  `<td data-scope="date-picker" data-part="table-cell"><div data-scope="date-picker" data-part="table-cell-trigger" id="d${value}" tabindex="-1" ${attrs}>${value}</div></td>`;

const picker = (root = '', content = '', time = '') => `
  <div class="apui-date-picker" data-scope="date-picker" data-part="root" data-size="md" ${root}>
    <label data-scope="date-picker" data-part="label" for="i">Move-in date</label>
    <div data-scope="date-picker" data-part="box">
      <button data-scope="date-picker" data-part="trigger" aria-label="Choose date"><svg viewBox="0 0 24 24"></svg></button>
      <input data-scope="date-picker" data-part="control" id="i" />
    </div>
    <p data-scope="date-picker" data-part="hint">MM/DD/YYYY</p>
    <div data-scope="date-picker" data-part="positioner">
      <div data-scope="date-picker" data-part="content" data-state="open" ${content}>
        <div data-scope="date-picker" data-part="view">
          <div data-scope="date-picker" data-part="view-control">
            <button data-scope="date-picker" data-part="prev-trigger">‹</button>
            <span data-scope="date-picker" data-part="range-text">November 2026</span>
            <button data-scope="date-picker" data-part="next-trigger">›</button>
          </div>
          <table data-scope="date-picker" data-part="table" role="grid"><tbody><tr>
            ${day(1, 'data-outside-range data-disabled')}${day(2, 'data-disabled data-unavailable')}${day(7, 'data-today')}${day(12, 'data-selected data-range-start')}${day(13, 'data-in-range')}${day(14)}
          </tr></tbody></table>
        </div>
        ${time}
      </div>
    </div>
  </div>`;

const timeColumn = `
  <div data-scope="date-picker" data-part="time">
    <span data-scope="date-picker" data-part="time-label" aria-hidden="true">Time</span>
    <div data-scope="date-picker" data-part="time-list" role="listbox" aria-label="Time">
      <div data-scope="date-picker" data-part="time-option" role="option" id="t1" tabindex="-1">10:30</div>
      <div data-scope="date-picker" data-part="time-option" role="option" id="t2" data-selected aria-selected="true" tabindex="0">11:00</div>
    </div>
  </div>`;

describe('DatePicker', () => {
  it('draws the field box from the shared anatomy, with the control height', async () => {
    const page = await open(picker());
    expect(await style(page, '[data-part="box"]', 'height')).toBe('36px');
    expect(await style(page, '[data-part="box"]', 'border-top-style')).toBe('solid');
    expect(await style(page, '[data-part="control"]', 'border-top-width')).toBe('0px');
    expect(await style(page, '[data-part="label"]', 'font-weight')).toBe('500');
    await page.close();
  });

  it('marks invalid with an error edge and disabled with the sunken surface', async () => {
    const page = await open(picker('data-invalid') + picker('data-disabled'));
    const [invalid, disabled] = await page.$$eval('[data-part="box"]', (els) =>
      els.map((el) => getComputedStyle(el).borderTopColor),
    );
    const base = await open(picker());
    const plain = await style(base, '[data-part="box"]', 'border-top-color');
    await base.close();
    expect(invalid).not.toBe(plain);
    expect(disabled).not.toBe(plain);
    await page.close();
  });

  it('draws the day states the spec shows', async () => {
    const page = await open(picker());
    expect(await style(page, '[data-part="content"]', 'width')).toBe('296px');
    expect(await style(page, '#d12', 'border-radius')).toBe('9999px');
    expect(await style(page, '#d12', 'font-weight')).toBe('600');
    expect(await style(page, '#d13', 'border-radius')).toBe('0px');
    expect(await style(page, '#d13', 'background-color')).not.toBe(
      await style(page, '#d14', 'background-color'),
    );
    expect(await style(page, '#d2', 'text-decoration-line')).toBe('line-through');
    expect(await style(page, '#d1', 'text-decoration-line')).toBe('none');
    expect(await style(page, '#d7', 'box-shadow')).toContain('inset');
    await page.close();
  });

  it('draws the comparison range dashed and hatched, closed at its ends (D-072)', async () => {
    const cmp = (value: number, attrs: string) => day(value, `data-comparison ${attrs}`);
    const page = await open(
      picker().replace(
        /<tbody><tr>[\s\S]*<\/tr><\/tbody>/,
        `<tbody><tr>${cmp(3, 'data-comparison-start')}${cmp(4, '')}${cmp(5, 'data-in-range')}${cmp(6, 'data-comparison-end data-selected')}${day(9)}</tr></tbody>`,
      ),
    );
    expect(await style(page, '#d4', 'border-top-style')).toBe('dashed');
    expect(await style(page, '#d4', 'border-bottom-style')).toBe('dashed');
    expect(await style(page, '#d4', 'border-left-style')).toBe('none');
    expect(await style(page, '#d4', 'background-image')).toContain('repeating-linear-gradient');
    expect(await style(page, '#d3', 'border-left-style')).toBe('dashed');
    expect(await style(page, '#d3', 'border-top-left-radius')).toBe('9999px');
    expect(await style(page, '#d6', 'border-right-style')).toBe('dashed');
    expect(await style(page, '#d6', 'background-image')).toBe('none');
    // A selected end of the value inside the comparison keeps its round pill on both sides.
    expect(await style(page, '#d6', 'border-top-left-radius')).toBe('9999px');
    expect(await style(page, '#d6', 'border-top-right-radius')).toBe('9999px');
    expect(await style(page, '#d9', 'border-top-style')).toBe('none');
    // The value's soft fill still shows under the comparison where they overlap.
    expect(await style(page, '#d5', 'background-color')).not.toBe(
      await style(page, '#d4', 'background-color'),
    );
    await page.close();
  });

  it('closes the comparison at the inline start and end in RTL', async () => {
    const page = await open(
      `<div dir="rtl">${picker().replace(
        /<tbody><tr>[\s\S]*<\/tr><\/tbody>/,
        `<tbody><tr>${day(3, 'data-comparison data-comparison-start')}${day(4, 'data-comparison data-comparison-end')}</tr></tbody>`,
      )}</div>`,
    );
    expect(await style(page, '#d3', 'border-right-style')).toBe('dashed');
    expect(await style(page, '#d3', 'border-left-style')).toBe('none');
    expect(await style(page, '#d4', 'border-left-style')).toBe('dashed');
    await page.close();
  });

  it('keeps the comparison edge at 3:1 and its days at 4.5:1 in every theme', async () => {
    for (const theme of ['light', 'dark', 'high-contrast']) {
      const page = await open(
        picker().replace(
          /<tbody><tr>[\s\S]*<\/tr><\/tbody>/,
          `<tbody><tr>${day(3, 'data-comparison data-comparison-start')}${day(4, 'data-comparison data-in-range')}</tr></tbody>`,
        ),
        `data-theme="${theme}"`,
      );
      const colors = await page.evaluate(() => {
        const css = (sel: string, prop: string) =>
          getComputedStyle(document.querySelector(sel)!).getPropertyValue(prop);
        const probe = document.createElement('span');
        probe.style.color = 'var(--apui-chart-comparison)';
        document.body.append(probe);
        return {
          surface: css('[data-part="content"]', 'background-color'),
          edge: css('#d3', 'border-top-color'),
          ink: css('#d3', 'color'),
          rangeInk: css('#d4', 'color'),
          rangeFill: css('#d4', 'background-color'),
          rangeHatch: css('#d4', 'background-image'),
          hatch: getComputedStyle(probe).color,
        };
      });
      // A hatch line at its 28% over the surface: the worst pixel under the text.
      const over = (top: string, bottom: string) => {
        const [t, b] = [top, bottom].map((c) => c.match(/[\d.]+/g)!.map(Number));
        return `rgb(${[0, 1, 2].map((i) => t![i]! * 0.28 + b![i]! * 0.72).join(',')})`;
      };
      expect(contrast(colors.edge, colors.surface), `${theme} edge`).toBeGreaterThanOrEqual(3);
      expect(
        contrast(colors.ink, over(colors.hatch, colors.surface)),
        `${theme} day`,
      ).toBeGreaterThanOrEqual(4.5);
      // Where the two overlap the hatch steps aside for the value's fill.
      expect(colors.rangeHatch).toBe('none');
      expect(
        contrast(colors.rangeInk, colors.rangeFill),
        `${theme} day in both`,
      ).toBeGreaterThanOrEqual(4.5);
      await page.close();
    }
  });

  it('draws the comparison edge in CanvasText, without the hatch, in forced colors', async () => {
    const page = await open(
      picker().replace(
        /<tbody><tr>[\s\S]*<\/tr><\/tbody>/,
        `<tbody><tr>${day(3, 'data-comparison data-comparison-start')}</tr></tbody>`,
      ),
    );
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#d3', 'border-top-style')).toBe('dashed');
    expect(await style(page, '#d3', 'background-image')).toBe('none');
    await page.close();
  });

  it('insets the focus ring inside the grid', async () => {
    const page = await open(picker());
    await page.focus('#d14');
    await page.keyboard.press('Shift');
    expect(await style(page, '#d14', 'box-shadow')).toContain('inset');
    await page.close();
  });

  it("shows the focus ring on today's cell, with today's edge inside it", async () => {
    const page = await open(picker());
    const idle = await style(page, '#d7', 'box-shadow');
    await page.focus('#d7');
    await page.keyboard.press('Shift');
    const focused = await style(page, '#d7', 'box-shadow');
    expect(focused).not.toBe(idle);
    expect(focused.match(/inset/g)).toHaveLength(2);
    await page.close();
  });

  it("draws the focus outline over today's edge in forced colors", async () => {
    const page = await open(picker());
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#d7', 'outline-width')).toBe('1px');
    await page.focus('#d7');
    await page.keyboard.press('Shift');
    expect(await style(page, '#d7', 'outline-width')).toBe('2px');
    expect(await style(page, '#d7', 'outline-style')).toBe('solid');
    await page.close();
  });

  it('stacks the time column under the month on a 375px screen', async () => {
    const page = await open(picker('', 'data-time', timeColumn));
    await page.setViewportSize({ width: 375, height: 800 });
    const box = await page.$eval('[data-part="content"]', (el) => el.getBoundingClientRect().right);
    expect(box).toBeLessThanOrEqual(375);
    expect(await style(page, '[data-part="time"]', 'border-left-style')).toBe('none');
    expect(await style(page, '[data-part="time"]', 'border-top-style')).toBe('solid');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await page.close();
  });

  it('lays out the time column beside the month in time mode', async () => {
    const page = await open(picker('', 'data-time', timeColumn));
    expect(await style(page, '[data-part="content"]', 'display')).toBe('grid');
    expect(await style(page, '[data-part="content"]', 'grid-template-columns')).toBe('272px 110px');
    expect(await style(page, '#t2', 'font-weight')).toBe('600');
    expect(await style(page, '[data-part="time"]', 'border-left-style')).toBe('solid');
    await page.close();
  });

  it('puts the time column on the start side in RTL', async () => {
    const page = await open(picker('', 'data-time', timeColumn), 'data-theme="light" dir="rtl"');
    expect(await style(page, '[data-part="time"]', 'border-right-style')).toBe('solid');
    expect(await style(page, '[data-part="time"]', 'border-left-style')).toBe('none');
    await page.close();
  });

  it('follows the dark theme through tokens', async () => {
    const light = await open(picker());
    const dark = await open(picker(), 'data-theme="dark"');
    expect(await style(dark, '[data-part="content"]', 'background-color')).not.toBe(
      await style(light, '[data-part="content"]', 'background-color'),
    );
    await light.close();
    await dark.close();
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
