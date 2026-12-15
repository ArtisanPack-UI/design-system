/**
 * Stat's 1.1 delta and live value (#173, D-068) in a real browser
 * (Chromium): sentiment colors the delta apart from its arrow in every
 * theme, New is a neutral pill and missing a muted dash, an unset sentiment
 * keeps the trend's color, and a live value keeps its box and crossfades
 * except under reduced motion. KpiCard shares the rules.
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

async function open(body: string, theme = 'light'): Promise<Page> {
  const page = await browser.newPage();
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><style>${apui}</style></head><body>${body}</body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string) =>
  page.$eval(
    selector,
    (element, prop) => getComputedStyle(element).getPropertyValue(prop).trim(),
    property,
  );

/** The color a token resolves to, as computed style writes it. */
const resolved = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${n})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);

const stat = (id: string, delta: string, scope = 'stat') => `
  <div class="apui-${scope === 'stat' ? 'stat' : 'card apui-kpi-card'}" data-scope="${scope}" data-part="root">
    <span data-scope="${scope}" data-part="label">Bounce rate</span>
    <span id="${id}-value" data-scope="${scope}" data-part="value">41.3%</span>
    <span data-scope="${scope}" data-part="foot"><span id="${id}" data-scope="${scope}" data-part="delta" ${delta}>2.6 pp</span></span>
  </div>`;

const ALL = [
  stat('up', 'data-trend="up"'),
  stat('down', 'data-trend="down"'),
  stat('good-down', 'data-trend="down" data-sentiment="positive"'),
  stat('bad-up', 'data-trend="up" data-sentiment="negative"'),
  stat('neutral', 'data-trend="up" data-sentiment="neutral"'),
  stat('new', 'data-state="new"'),
  stat('missing', 'data-state="missing"'),
  stat('kpi', 'data-trend="down" data-sentiment="positive"', 'kpi-card'),
].join('');

describe('Stat delta sentiment', () => {
  it.each(['light', 'dark', 'high-contrast'])(
    'colors by sentiment, apart from the arrow, in %s',
    async (theme) => {
      const page = await open(ALL, theme);
      const success = await resolved(page, '--apui-color-success-text');
      const error = await resolved(page, '--apui-color-error-text');
      const muted = await resolved(page, '--apui-text-muted');
      expect(await style(page, '#up', 'color')).toBe(success);
      expect(await style(page, '#down', 'color')).toBe(error);
      expect(await style(page, '#good-down', 'color')).toBe(success);
      expect(await style(page, '#bad-up', 'color')).toBe(error);
      expect(await style(page, '#neutral', 'color')).toBe(muted);
      expect(await style(page, '#missing', 'color')).toBe(muted);
      expect(await style(page, '#kpi', 'color')).toBe(success);
      await page.close();
    },
  );

  it('draws New as a neutral pill', async () => {
    const page = await open(ALL);
    expect(await style(page, '#new', 'background-color')).toBe(
      await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.backgroundColor = 'var(--apui-color-neutral-soft)';
        document.body.append(probe);
        return getComputedStyle(probe).backgroundColor;
      }),
    );
    expect(await style(page, '#new', 'color')).toBe(
      await resolved(page, '--apui-color-neutral-soft-foreground'),
    );
    expect(parseFloat(await style(page, '#new', 'border-top-left-radius'))).toBeGreaterThan(8);
    await page.close();
  });
});

const live = (ghost = false) => `
  <div class="apui-stat" data-scope="stat" data-part="root" style="inline-size: 320px">
    <span data-scope="stat" data-part="label">Visitors right now</span>
    <span id="value" data-scope="stat" data-part="value" data-live${ghost ? ' data-changing' : ''}>37<span data-scope="stat" data-part="unit">now</span>${
      ghost
        ? '<span id="ghost" data-scope="stat" data-part="valueGhost" aria-hidden="true">28</span>'
        : ''
    }</span>
  </div>`;

describe('Stat live value', () => {
  it('sizes the box to the number, not the card, in tabular figures', async () => {
    const page = await open(live());
    expect(await style(page, '#value', 'justify-self')).toBe('start');
    expect(await style(page, '#value', 'position')).toBe('relative');
    expect(await style(page, '#value', 'font-variant-numeric')).toBe('tabular-nums');
    const width = await page.$eval('#value', (el) => el.getBoundingClientRect().width);
    expect(width).toBeLessThan(200);
    await page.close();
  });

  it('fades the new number in over the old one fading out, in 150 ms', async () => {
    const page = await open(live(true));
    expect(await style(page, '#ghost', 'position')).toBe('absolute');
    expect(await style(page, '#ghost', 'animation-name')).toBe('apui-stat-value-out');
    expect(await style(page, '#ghost', 'animation-duration')).toBe('0.15s');
    expect(await style(page, '#value', 'animation-name')).toBe('apui-stat-value-in');
    await page.close();
  });

  it('swaps instantly under reduced motion', async () => {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setContent(
      `<!doctype html><html data-theme="light"><head><style>${apui}</style></head><body>${live(true)}</body></html>`,
    );
    expect(await style(page, '#ghost', 'display')).toBe('none');
    expect(await style(page, '#value', 'animation-name')).toBe('none');
    await page.close();
  });
});
