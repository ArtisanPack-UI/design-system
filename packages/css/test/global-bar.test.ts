/**
 * GlobalBar (#176, D-074) in a real browser (Chromium): the card and its two
 * rows, the time zone at the row's end (mirrored in RTL), isolated values
 * and LTR time zone, contrast of every text and edge it owns in light, dark
 * and high contrast, the mode strip (G63), folded chips, the ring on a new
 * chip, the narrow layout and forced colors.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

// Until index.css imports it, the bundle plus the component's own file.
const own = readFileSync(join(__dirname, '../src/components/global-bar.css'), 'utf8');
const bundled = bundle();
const apui = bundled.includes('.apui-global-bar') ? bundled : `${bundled}\n${own}`;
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

const resolved = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${n})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);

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

const chip = (key: string, dimension: string, value: string, extra = '') => `
  <div id="f-${key}" data-scope="global-bar" data-part="filter" data-key="${key}" ${extra}>
    <div class="apui-filter-chip" data-scope="filter-chip" data-part="root" data-active>
      <button type="button" data-scope="filter-chip" data-part="trigger" data-active>
        <span id="dim-${key}" data-scope="global-bar" data-part="filterDimension">${dimension}</span>
        <span id="op-${key}" data-scope="global-bar" data-part="filterOperator">is</span>
        <span id="val-${key}" data-scope="global-bar" data-part="filterValue">${value}</span>
      </button>
    </div>
  </div>`;

const BAR = `
  <div id="root" class="apui-global-bar" data-scope="global-bar" data-part="root">
    <section id="bar" data-scope="global-bar" data-part="bar" aria-label="Report scope and filters">
      <div id="scope" data-scope="global-bar" data-part="scope">
        <button id="site" type="button">acme.com</button>
        <button id="range" type="button">Last 28 days <span id="dates" data-scope="global-bar" data-part="triggerDates">17 Nov – 14 Dec 2026</span></button>
        <span id="tz" data-scope="global-bar" data-part="timeZone"><span id="tz-text" data-scope="global-bar" data-part="timeZoneText">America/Chicago · UTC−06:00</span></span>
        <button id="copy" type="button" data-scope="global-bar" data-part="copyLink"><span id="copy-label" data-scope="global-bar" data-part="copyLabel">Copy link</span></button>
      </div>
      <div id="filters" data-scope="global-bar" data-part="filters" role="group" aria-label="Filters, 2 active">
        <span id="flabel" data-scope="global-bar" data-part="filtersLabel">Filters</span>
        <div id="list" data-scope="global-bar" data-part="filterList">
          ${chip('country', 'Country', 'United States')}
          ${chip('device', 'Device', 'Mobile', 'data-added')}
          ${chip('page', 'Page', '/docs', 'data-overflow hidden')}
          <div id="more" data-scope="global-bar" data-part="more" data-count="1">
            <button id="more-trigger" type="button" data-scope="global-bar" data-part="moreTrigger" aria-label="Show 1 more filters"><span data-scope="global-bar" data-part="moreLabel">+1 more</span></button>
          </div>
        </div>
      </div>
      <button id="sheet" type="button" data-scope="global-bar" data-part="sheetTrigger">Filters (3)</button>
    </section>
    <div id="mode" data-scope="global-bar" data-part="mode" role="status">
      <span data-scope="global-bar" data-part="modeIcon"><svg viewBox="0 0 24 24" aria-hidden="true"></svg></span>
      <span id="mode-text" data-scope="global-bar" data-part="modeText"><b>Bots included.</b> 9,870 bot sessions are counted in every number on this page.</span>
      <button id="mode-action" type="button" data-scope="global-bar" data-part="modeAction">Exclude bots</button>
    </div>
    <ul id="overflow" data-scope="global-bar" data-part="overflowList">
      <li id="o-country" data-scope="global-bar" data-part="overflowItem" data-key="country" hidden>Country</li>
      <li id="o-page" data-scope="global-bar" data-part="overflowItem" data-key="page" data-overflow>Page</li>
    </ul>
  </div>`;

describe('GlobalBar', () => {
  it('draws one card with two rows, the filters under an edge', async () => {
    const page = await open(BAR);
    expect(await style(page, '#bar', 'background-color')).toBe(
      await resolved(page, '--apui-surface-default'),
    );
    expect(await style(page, '#bar', 'border-top-color')).toBe(
      await resolved(page, '--apui-border-muted'),
    );
    expect(await style(page, '#filters', 'border-top-style')).toBe('solid');
    expect(await style(page, '#scope', 'flex-wrap')).toBe('wrap');
    await page.close();
  });

  it('puts the time zone at the end of row one, the other side in RTL, and keeps it LTR', async () => {
    const ltr = await open(BAR);
    const rtl = await open(BAR, 'data-theme="light" dir="rtl"');
    const x = (page: Page, sel: string) => page.$eval(sel, (el) => el.getBoundingClientRect().left);
    expect(await x(ltr, '#tz')).toBeGreaterThan(await x(ltr, '#site'));
    expect(await x(rtl, '#tz')).toBeLessThan(await x(rtl, '#site'));
    expect(await style(rtl, '#tz-text', 'direction')).toBe('ltr');
    expect(await style(rtl, '#val-country', 'unicode-bidi')).toBe('isolate');
    expect(await style(rtl, '#dates', 'unicode-bidi')).toBe('isolate');
    await ltr.close();
    await rtl.close();
  });

  for (const theme of ['light', 'dark', 'high-contrast']) {
    it(`keeps its text at 4.5:1 and its edges at 3:1 in ${theme}`, async () => {
      const page = await open(BAR, `data-theme="${theme}"`);
      const card: [string, string] = ['#bar', 'background-color'];
      expect(await ratio(page, ['#dates', 'color'], card)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#tz', 'color'], card)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#flabel', 'color'], card)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#more-trigger', 'color'], card)).toBeGreaterThanOrEqual(4.5);
      expect(await ratio(page, ['#more-trigger', 'border-top-color'], card)).toBeGreaterThanOrEqual(
        3,
      );
      expect(
        await ratio(page, ['#mode-text', 'color'], ['#mode', 'background-color']),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        await ratio(page, ['#mode-action', 'color'], ['#mode', 'background-color']),
      ).toBeGreaterThanOrEqual(4.5);
      await page.close();
    });
  }

  it('draws the mode strip in the warning colors with its action at the end', async () => {
    const page = await open(BAR);
    expect(await style(page, '#mode', 'background-color')).toBe(
      await resolved(page, '--apui-color-warning-soft'),
    );
    expect(await style(page, '#mode', 'color')).toBe(
      await resolved(page, '--apui-color-warning-soft-foreground'),
    );
    expect(await style(page, '#mode', 'border-top-color')).toBe(
      await resolved(page, '--apui-color-warning-border'),
    );
    expect(await style(page, '#mode-action', 'text-decoration-line')).toBe('underline');
    const right = (sel: string) => page.$eval(sel, (el) => el.getBoundingClientRect().right);
    expect(Math.round(await right('#mode-action'))).toBeGreaterThan(
      Math.round(await right('#mode-text')),
    );
    await page.close();
  });

  it('hides folded chips in the row through `hidden`, shows them in the overflow list, and rings a new chip', async () => {
    const page = await open(BAR);
    expect(await style(page, '#f-page', 'display')).toBe('none');
    expect(await style(page, '#o-page', 'display')).not.toBe('none');
    expect(await style(page, '#o-country', 'display')).toBe('none');
    expect(await style(page, '#more', 'display')).not.toBe('none');
    expect(await style(page, '#f-device', 'outline-style')).toBe('solid');
    expect(await style(page, '#f-country', 'outline-style')).toBe('none');
    // Only `hidden` hides (D-012): data-overflow alone styles nothing away.
    await page.$eval('#f-page', (el) => el.removeAttribute('hidden'));
    expect(await style(page, '#f-page', 'display')).not.toBe('none');
    await page.$eval('#more', (el) => el.setAttribute('hidden', ''));
    expect(await style(page, '#more', 'display')).toBe('none');
    await page.close();
  });

  it('collapses to the sheet trigger under 40rem, keeping Copy link named', async () => {
    const wide = await open(BAR);
    expect(await style(wide, '#sheet', 'display')).toBe('none');
    await wide.close();
    const page = await open(BAR, 'data-theme="light"', 420);
    expect(await style(page, '#filters', 'display')).toBe('none');
    expect(await style(page, '#tz', 'display')).toBe('none');
    expect(await style(page, '#dates', 'display')).toBe('none');
    expect(await style(page, '#sheet', 'display')).not.toBe('none');
    expect(await style(page, '#copy-label', 'position')).toBe('absolute');
    expect(await page.$eval('#copy', (el) => (el as HTMLElement).innerText.trim())).toBe(
      'Copy link',
    );
    await page.close();
  });

  it('keeps the strip edge and new-chip ring visible in forced colors', async () => {
    const page = await open(BAR);
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#mode', 'border-top-style')).toBe('solid');
    expect(await style(page, '#f-device', 'outline-style')).toBe('solid');
    await page.close();
  });
});
