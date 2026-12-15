/**
 * LiveIndicator (#179, D-078) in a real browser (Chromium): the dot by state
 * (solid success and pulsing while live, info while updating, a hollow ring
 * while paused or hidden, warning on error), the pulse stopping under reduced
 * motion and in forced colors with the dot still there, text and dot contrast
 * in every theme, the sm size, and RTL order.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

const own = readFileSync(join(__dirname, '../src/components/live-indicator.css'), 'utf8');
// The bundle, plus this stylesheet in case index.css doesn't import it yet.
const base = bundle();
const apui = base.includes('apui-live-indicator') ? base : `${base}\n${own}`;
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
  options: Parameters<Browser['newPage']>[0] = {},
): Promise<Page> {
  const page = await browser.newPage(options);
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin: 0; padding: 16px">${body}</body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string, pseudo?: string) =>
  page.$eval(
    selector,
    (element, [prop, pseudoElement]) =>
      getComputedStyle(element, pseudoElement ?? null)
        .getPropertyValue(prop!)
        .trim(),
    [property, pseudo] as const,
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

/** WCAG contrast of two rgb() strings. */
function contrast(a: string, b: string): number {
  const lum = (rgb: string) => {
    const [r = 0, g = 0, bl = 0] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const ch = (v: number) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(bl);
  };
  const [la, lb] = [lum(a), lum(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const indicator = (state: string, label: string, extra = '') => `
  <span id="${state}" class="apui-live-indicator" data-scope="live-indicator" data-part="root" data-state="${state}" ${extra}>
    <span id="${state}-dot" data-scope="live-indicator" data-part="dot" aria-hidden="true"></span>
    <span id="${state}-label" data-scope="live-indicator" data-part="label">${label}</span>
  </span>`;

const ALL = [
  indicator('live', 'Live · updated 3s ago'),
  indicator('updating', 'Live · updating…'),
  indicator('paused', 'Paused · updated 2m ago'),
  indicator('hidden', 'Live · paused while this tab is hidden'),
  indicator('error', 'Live · last updated 45s ago'),
].join('<br>');

const STATES = ['live', 'updating', 'paused', 'hidden', 'error'];

describe('LiveIndicator', () => {
  it('colors and shapes the dot by state, and keeps the text muted except on error', async () => {
    const page = await open(ALL);
    const muted = await resolved(page, '--apui-text-muted');
    const success = await resolved(page, '--apui-color-success-text');
    const info = await resolved(page, '--apui-color-info-text');
    const warning = await resolved(page, '--apui-color-warning-text');
    const transparent = 'rgba(0, 0, 0, 0)';

    expect(await style(page, '#live-dot', 'background-color')).toBe(success);
    expect(await style(page, '#updating-dot', 'background-color')).toBe(info);
    for (const id of ['paused', 'hidden']) {
      expect(await style(page, `#${id}-dot`, 'background-color')).toBe(transparent);
      expect(await style(page, `#${id}-dot`, 'border-top-color')).toBe(muted);
    }
    expect(await style(page, '#error-dot', 'background-color')).toBe(warning);

    for (const id of ['live', 'updating', 'paused', 'hidden']) {
      expect(await style(page, `#${id}`, 'color')).toBe(muted);
    }
    expect(await style(page, '#error', 'color')).toBe(warning);
    expect(await style(page, '#live', 'font-variant-numeric')).toBe('tabular-nums');
    await page.close();
  });

  it('pulses only while live, with a ring that never moves the dot', async () => {
    const page = await open(ALL);
    expect(await style(page, '#live-dot', 'animation-name', '::after')).toBe(
      'apui-live-indicator-pulse',
    );
    for (const id of ['updating', 'paused', 'hidden', 'error']) {
      expect(await style(page, `#${id}-dot`, 'content', '::after'), id).toMatch(/^(none|normal)$/);
    }
    const before = await page.$eval('#live-dot', (el) => el.getBoundingClientRect().toJSON());
    await page.waitForTimeout(400);
    const after = await page.$eval('#live-dot', (el) => el.getBoundingClientRect().toJSON());
    expect(after).toEqual(before);
    expect(await style(page, '#live-dot', 'position', '::after')).toBe('absolute');
    await page.close();
  });

  it('keeps the dot still under reduced motion, and drops the ring', async () => {
    const page = await open(ALL, 'data-theme="light"', { reducedMotion: 'reduce' });
    expect(await style(page, '#live-dot', 'display', '::after')).toBe('none');
    expect(await style(page, '#live-dot', 'display')).not.toBe('none');
    expect(await style(page, '#live-dot', 'background-color')).toBe(
      await resolved(page, '--apui-color-success-text'),
    );
    await page.close();
  });

  it('keeps 4.5:1 text and a 3:1 dot on the page and on a card, in every theme', async () => {
    for (const theme of ['light', 'dark', 'high-contrast']) {
      const page = await open(
        `<div id="page" style="background: var(--apui-surface-page); padding: 8px">${ALL}</div>
         <div id="card" style="background: var(--apui-surface-default); padding: 8px">${ALL.split('id="').join('id="c-')}</div>`,
        `data-theme="${theme}"`,
      );
      for (const [surface, prefix] of [
        ['--apui-surface-page', ''],
        ['--apui-surface-default', 'c-'],
      ] as const) {
        const bg = await resolved(page, surface);
        for (const id of STATES) {
          const text = await style(page, `#${prefix}${id}`, 'color');
          expect(contrast(text, bg), `${theme} ${surface} ${id} text`).toBeGreaterThanOrEqual(4.5);
          const dot = await style(page, `#${prefix}${id}-dot`, 'border-top-color');
          expect(contrast(dot, bg), `${theme} ${surface} ${id} dot`).toBeGreaterThanOrEqual(3);
        }
      }
      await page.close();
    }
  });

  it('shrinks for sm, and truncates the label rather than wrapping', async () => {
    const page = await open(
      `<div style="inline-size: 140px">${indicator('live', 'Live · paused while this tab is hidden for a while', 'data-size="sm"')}</div>`,
    );
    expect(await style(page, '#live-dot', 'width')).toBe('6px');
    expect(await style(page, '#live-label', 'text-overflow')).toBe('ellipsis');
    const height = await page.$eval('#live', (el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(24);
    await page.close();
  });

  it('puts the dot first in the reading direction, in RTL too', async () => {
    const page = await open(
      indicator('live', 'مباشر · تم التحديث قبل 3 ث'),
      'data-theme="light" dir="rtl"',
    );
    const dot = await page.$eval('#live-dot', (el) => el.getBoundingClientRect().right);
    const label = await page.$eval('#live-label', (el) => el.getBoundingClientRect().right);
    expect(dot).toBeGreaterThan(label);
    await page.close();
  });

  it('draws the dot in CanvasText in forced colors, hollow when paused, with no ring', async () => {
    const page = await open(ALL, 'data-theme="light"', { forcedColors: 'active' });
    const canvasText = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'CanvasText';
      document.body.append(probe);
      return getComputedStyle(probe).color;
    });
    expect(await style(page, '#live-dot', 'background-color')).toBe(canvasText);
    expect(await style(page, '#paused-dot', 'border-top-color')).toBe(canvasText);
    expect(await style(page, '#paused-dot', 'background-color')).toMatch(/, 0\)$/);
    expect(await style(page, '#live-dot', 'display', '::after')).toBe('none');
    await page.close();
  });
});
