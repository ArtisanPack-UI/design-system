/**
 * TruncateMiddle (#182, D-083) and ConditionBuilder (#183, D-084) in a real
 * browser (Chromium): the cut start and whole end, the hidden label, a path
 * kept left to right and isolated in RTL, the tooltip's contrast; the
 * builder's one header row, its narrow stacked layout, error and hint
 * contrast in light, dark and high contrast, and forced colors.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

// Until index.css imports them, the bundle plus the components' own files.
const bundled = bundle();
const own = ['truncate-middle', 'condition-builder']
  .filter((name) => !bundled.includes(`.apui-${name}`))
  .map((name) => readFileSync(join(__dirname, `../src/components/${name}.css`), 'utf8'))
  .join('\n');
const apui = `${bundled}\n${own}`;
let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

async function open(
  body: string,
  htmlAttributes = 'data-theme="light"',
  width = 1100,
): Promise<Page> {
  const page = await browser.newPage();
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin:0"><div id="frame" style="inline-size:${width}px">${body}</div></body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string) =>
  page.$eval(
    selector,
    (element, prop) => getComputedStyle(element).getPropertyValue(prop).trim(),
    property,
  );

/** WCAG contrast between two of an element's computed colors, resolved through a canvas. */
const ratio = (page: Page, fg: [string, string], bg: [string, string]) =>
  page.evaluate(
    ([[fs, fp], [bs, bp]]) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const rgb = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
      };
      const lum = (color: string) => {
        const [r, g, b] = rgb(color).map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const a = lum(getComputedStyle(document.querySelector(fs!)!).getPropertyValue(fp!));
      const b = lum(getComputedStyle(document.querySelector(bs!)!).getPropertyValue(bp!));
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    },
    [fg, bg] as const,
  );

const PATH_START = '/blog/2026/11/how-we-measure-engaged-time';
const PATH_END = '-without-cookies';

const TRUNCATE = (width: number) => `
  <div id="box" style="inline-size:${width}px">
    <span id="t" class="apui-truncate-middle" data-scope="truncate-middle" data-part="root" data-kind="path" dir="ltr"><span id="t-label" data-scope="truncate-middle" data-part="label">${PATH_START}${PATH_END}</span><span id="t-start" data-scope="truncate-middle" data-part="start" aria-hidden="true">${PATH_START}</span><span id="t-end" data-scope="truncate-middle" data-part="end" aria-hidden="true">${PATH_END}</span><span id="t-tip" class="apui-tooltip" data-scope="truncate-middle" data-part="tooltip" aria-hidden="true">${PATH_START}${PATH_END}</span></span>
  </div>`;

const row = (id: string, error = '') => `
  <div id="row-${id}" data-scope="condition-builder" data-part="row" data-id="${id}" role="group" aria-label="Condition">
    <label id="prop-${id}" data-scope="condition-builder" data-part="property"><span id="label-${id}" data-scope="condition-builder" data-part="fieldLabel">Property</span><select><option>plan</option></select></label>
    <label data-scope="condition-builder" data-part="operator"><span data-scope="condition-builder" data-part="fieldLabel">Condition</span><select><option>is</option></select></label>
    <label data-scope="condition-builder" data-part="value"><span data-scope="condition-builder" data-part="fieldLabel">Value</span><input value="pro"></label>
    <button id="remove-${id}" type="button" data-scope="condition-builder" data-part="remove" aria-label="Remove condition">×</button>
    ${error ? `<p id="err-${id}" data-scope="condition-builder" data-part="rowError">${error}</p>` : ''}
  </div>`;

const BUILDER = (width: number) => `
  <div style="inline-size:${width}px">
    <fieldset id="cb" class="apui-condition-builder" data-scope="condition-builder" data-part="root" data-size="sm">
      <legend id="legend" data-scope="condition-builder" data-part="label">Conditions</legend>
      <div data-scope="condition-builder" data-part="list" role="list">${row('a')}${row('b', 'Enter a value.')}</div>
      <button id="add" type="button" data-scope="condition-builder" data-part="add">Add condition</button>
      <p id="hint" data-scope="condition-builder" data-part="hint">Only properties the registry marks as filterable.</p>
    </fieldset>
  </div>`;

const box = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height };
  });

describe('TruncateMiddle', () => {
  it('cuts the start with an ellipsis and keeps the end whole', async () => {
    const page = await open(TRUNCATE(200));
    expect(await style(page, '#t-start', 'text-overflow')).toBe('ellipsis');
    const cut = (sel: string) => page.$eval(sel, (el) => el.scrollWidth > el.clientWidth);
    expect(await cut('#t-start')).toBe(true);
    expect(await cut('#t-end')).toBe(false);
    expect((await box(page, '#t')).width).toBeLessThanOrEqual(200);
    await page.close();
  });

  it('shows the whole value with nothing cut when it fits', async () => {
    const page = await open(TRUNCATE(900));
    expect(await page.$eval('#t-start', (el) => el.scrollWidth > el.clientWidth)).toBe(false);
    await page.close();
  });

  it('hides the label visually and from a selection, keeping it for screen readers', async () => {
    const page = await open(TRUNCATE(200));
    const label = await box(page, '#t-label');
    expect(label.width).toBeLessThanOrEqual(1);
    expect(await style(page, '#t-label', 'user-select')).toBe('none');
    expect(await style(page, '#t-label', 'display')).not.toBe('none');
    await page.close();
  });

  it('keeps a path left to right and isolated in an RTL page', async () => {
    const page = await open(TRUNCATE(200), 'data-theme="light" dir="rtl"');
    expect(await style(page, '#t', 'direction')).toBe('ltr');
    expect(await style(page, '#t', 'unicode-bidi')).toBe('isolate');
    expect((await box(page, '#t-start')).left).toBeLessThan((await box(page, '#t-end')).left);
    await page.close();
  });

  for (const theme of ['light', 'dark', 'high-contrast']) {
    it(`keeps the tooltip's text at 4.5:1 in ${theme}`, async () => {
      const page = await open(TRUNCATE(200), `data-theme="${theme}"`);
      expect(
        await ratio(page, ['#t-tip', 'color'], ['#t-tip', 'background-color']),
      ).toBeGreaterThanOrEqual(4.5);
      await page.close();
    });
  }
});

describe('ConditionBuilder', () => {
  it("styles the vocabulary's label part, never a renamed legend part", () => {
    const css = readFileSync(join(__dirname, '../src/components/condition-builder.css'), 'utf8');
    expect(css).not.toContain("[data-part='legend']");
    expect(css).toContain("[data-part='label']");
  });

  it('lays a row out as property, condition, value and remove, with one visible header row', async () => {
    const page = await open(BUILDER(720));
    const [prop, remove] = [await box(page, '#prop-a'), await box(page, '#remove-a')];
    expect(remove.left).toBeGreaterThan(prop.right);
    expect(Math.abs(prop.top - (await box(page, '#remove-a')).top)).toBeLessThan(40);
    expect((await box(page, '#label-a')).width).toBeGreaterThan(1);
    expect((await box(page, '#label-b')).width).toBeLessThanOrEqual(1);
    expect(await style(page, '#err-b', 'grid-column-start')).toBe('1');
    await page.close();
  });

  it("leaves another component's row and label parts inside a value field alone", async () => {
    const nested =
      '<div id="nested-row" data-scope="other" data-part="row"><span id="nested-label" data-scope="other" data-part="fieldLabel">Nested</span></div>';
    const page = await open(
      BUILDER(720)
        .replace('data-size="sm"', 'data-size="md" data-disabled')
        .replace('<input value="pro"></label>', `<input value="pro">${nested}</label>`),
    );
    expect(await style(page, '#nested-row', 'display')).not.toBe('grid');
    expect(await style(page, '#nested-label', 'color')).not.toBe(
      await style(page, '#label-a', 'color'),
    );
    await page.close();
  });

  it("keeps the first row's labels visible when a template element comes first (Alpine x-for)", async () => {
    const page = await open(
      BUILDER(720).replace(
        '<div data-scope="condition-builder" data-part="list" role="list">',
        '<div data-scope="condition-builder" data-part="list" role="list"><template></template>',
      ),
    );
    expect((await box(page, '#label-a')).width).toBeGreaterThan(1);
    expect((await box(page, '#label-b')).width).toBeLessThanOrEqual(1);
    await page.close();
  });

  it('mirrors in RTL', async () => {
    const page = await open(BUILDER(720), 'data-theme="light" dir="rtl"');
    expect((await box(page, '#remove-a')).right).toBeLessThan((await box(page, '#prop-a')).left);
    await page.close();
  });

  it("stacks the fields and shows every row's labels when narrow", async () => {
    const page = await open(BUILDER(400));
    expect((await box(page, '#label-b')).width).toBeGreaterThan(1);
    const [prop, remove] = [await box(page, '#prop-a'), await box(page, '#remove-a')];
    expect(remove.left).toBeGreaterThan(prop.left);
    expect(await style(page, '#row-a', 'border-bottom-style')).toBe('solid');
    await page.close();
  });

  for (const theme of ['light', 'dark', 'high-contrast']) {
    it(`keeps its text at 4.5:1 in ${theme}`, async () => {
      const page = await open(
        `<div id="bg" style="background: var(--apui-surface-default); padding: 8px">${BUILDER(720)}</div>`,
        `data-theme="${theme}"`,
      );
      const surface: [string, string] = ['#bg', 'background-color'];
      expect(await ratio(page, ['#legend', 'color'], surface)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#label-a', 'color'], surface)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#err-b', 'color'], surface)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#hint', 'color'], surface)).toBeGreaterThanOrEqual(4.5);
      await page.close();
    });
  }

  it('uses system colors for errors in forced colors', async () => {
    const page = await browser.newPage();
    await page.emulateMedia({ forcedColors: 'active' });
    await page.setContent(
      `<!doctype html><html data-theme="light"><head><style>${apui}</style></head><body>${BUILDER(720)}${TRUNCATE(200)}</body></html>`,
    );
    expect(await style(page, '#err-b', 'color')).toBe(
      await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'CanvasText';
        document.body.append(probe);
        return getComputedStyle(probe).color;
      }),
    );
    expect(await style(page, '#t-tip', 'border-top-style')).toBe('solid');
    await page.close();
  });
});
