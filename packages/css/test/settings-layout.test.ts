/**
 * SettingsLayout and SettingsSection (#184, D-085) in a real browser
 * (Chromium): the navigation column and the body, the save bar hidden while
 * clean and stuck to the bottom once dirty, its text at 4.5:1 in every
 * theme, the narrow layout's underline links and full-width bar, sections
 * that wrap their description column with no query, RTL, and forced colors.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

const own = ['settings-layout', 'settings-section']
  .map((name) => readFileSync(join(__dirname, `../src/components/${name}.css`), 'utf8'))
  .join('\n');
// The bundle, plus this pair's stylesheets in case index.css doesn't import them yet.
const base = bundle();
const apui = base.includes('apui-settings-layout') ? base : `${base}\n${own}`;
let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

const THEMES = ['light', 'dark', 'high-contrast'] as const;

const section = (id: string, title: string) => `
<section id="${id}" class="apui-settings-section" data-scope="settings-section" data-part="root" aria-labelledby="${id}-title">
  <div data-scope="settings-section" data-part="header">
    <h3 id="${id}-title" data-scope="settings-section" data-part="title">${title}</h3>
    <p data-scope="settings-section" data-part="description">On by default. Each can be turned off for this site.</p>
  </div>
  <div id="${id}-content" data-scope="settings-section" data-part="content"><div style="block-size: 120px">Fields</div></div>
</section>`;

const layout = (state = 'dirty') => `
<div id="root" class="apui-settings-layout" data-scope="settings-layout" data-part="root">
  <div id="nav" data-scope="settings-layout" data-part="nav">
    <nav class="apui-menu" data-scope="menu" data-part="root" aria-label="Settings">
      <ul data-scope="menu" data-part="list">
        <li><a id="item-all" href="#" data-scope="menu" data-part="item"><span data-scope="menu" data-part="icon"><svg viewBox="0 0 24 24"></svg></span><span data-scope="menu" data-part="item-text">All settings</span></a></li>
        <li><a id="item-current" href="#" data-scope="menu" data-part="item" aria-current="page"><span data-scope="menu" data-part="icon"><svg viewBox="0 0 24 24"></svg></span><span data-scope="menu" data-part="item-text">What gets tracked</span></a></li>
      </ul>
    </nav>
  </div>
  <div id="body" data-scope="settings-layout" data-part="body">
    <header data-scope="settings-layout" data-part="header">
      <h2 id="title" data-scope="settings-layout" data-part="title">What gets tracked</h2>
      <p id="description" data-scope="settings-layout" data-part="description">Auto-events, query parameters, excluded paths, bots and your own traffic.</p>
    </header>
    <div id="summary" data-scope="settings-layout" data-part="summary"></div>
    <div data-scope="settings-layout" data-part="content">
      <div class="apui-card" style="padding: 0 24px">${section('s1', 'Built-in events')}${section('s2', 'Query parameters to keep')}</div>
      <div style="block-size: 1600px"></div>
    </div>
    <div id="bar" data-scope="settings-layout" data-part="save-bar" role="region" aria-label="Unsaved changes" data-state="${state}" data-changes="2" data-errors="0"${state === 'clean' ? ' hidden' : ''}>
      <span data-scope="settings-layout" data-part="save-bar-icon"><svg viewBox="0 0 24 24"></svg></span>
      <span id="status" data-scope="settings-layout" data-part="save-bar-status">2 unsaved changes</span>
      <span data-scope="settings-layout" data-part="save-bar-actions">
        <button type="button" class="apui-button" data-variant="ghost" data-color="neutral" data-size="sm">Discard</button>
        <button type="button" class="apui-button" data-variant="solid" data-color="primary" data-size="sm">Save changes</button>
      </span>
    </div>
  </div>
</div>`;

async function open(
  body: string,
  htmlAttributes = 'data-theme="light"',
  width = 1280,
): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin: 0; padding: 16px; background: var(--apui-surface-page)">${body}</body></html>`,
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
  page.$eval(selector, (element) => {
    const r = element.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
  });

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

describe('SettingsLayout', () => {
  it('puts the navigation in a column at the start and the body beside it', async () => {
    const page = await open(layout());
    const nav = await box(page, '#nav');
    const body = await box(page, '#body');
    expect(nav.width).toBe(240);
    expect(body.left).toBeGreaterThanOrEqual(nav.right + 32);
    expect(await style(page, '#nav', 'position')).toBe('sticky');
    await page.close();
  });

  it('hides the save bar while clean, through the `hidden` the markup carries (D-012)', async () => {
    const page = await open(layout('clean'));
    expect(await style(page, '#bar', 'display')).toBe('none');
    // The state alone doesn't hide it: headless mode has no component CSS.
    await page.$eval('#bar', (el) => el.removeAttribute('hidden'));
    expect(await style(page, '#bar', 'display')).toBe('flex');
    await page.close();
  });

  for (const [width, height] of [
    [400, 700],
    [1200, 600],
  ] as const) {
    it(`keeps a focused field clear of the stuck save bar at ${width}×${height}, without JavaScript`, async () => {
      const fields = Array.from(
        { length: 40 },
        (_, i) => `<label style="display: block">Field ${i + 1} <input id="f${i}"></label>`,
      ).join('');
      const page = await browser.newPage({ viewport: { width, height } });
      await page.setContent(
        `<!doctype html><html data-theme="light"><head><style>${apui}</style></head><body style="margin: 0">${layout('dirty').replace('<div style="block-size: 1600px"></div>', fields)}</body></html>`,
      );
      await page.focus('#f0');
      for (let i = 1; i < 40; i += 1) {
        await page.keyboard.press('Tab');
        const { bottom, barTop, id } = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          return {
            id: el.id,
            bottom: el.getBoundingClientRect().bottom,
            barTop: document.getElementById('bar')!.getBoundingClientRect().top,
          };
        });
        expect(id).toBe(`f${i}`);
        expect(bottom).toBeLessThanOrEqual(barTop + 0.5);
      }
      await page.close();
    });
  }

  it('keeps the save bar at the bottom of the viewport while dirty', async () => {
    const page = await open(layout('invalid'));
    expect(await style(page, '#bar', 'display')).toBe('flex');
    const bar = await box(page, '#bar');
    expect(bar.bottom).toBe(800 - 16);
    await page.evaluate(() => window.scrollTo(0, 400));
    expect((await box(page, '#bar')).bottom).toBe(800 - 16);
    await page.close();
  });

  it('hides an empty summary', async () => {
    const page = await open(layout());
    expect(await style(page, '#summary', 'display')).toBe('none');
    await page.close();
  });

  it.each(THEMES)('keeps the bar, title and description at 4.5:1 in %s', async (theme) => {
    const page = await open(layout(), `data-theme="${theme}"`);
    const bar = await style(page, '#bar', 'background-color');
    expect(contrast(await style(page, '#status', 'color'), bar)).toBeGreaterThanOrEqual(4.5);
    const pageBg = await style(page, 'body', 'background-color');
    expect(contrast(await style(page, '#title', 'color'), pageBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(await style(page, '#description', 'color'), pageBg)).toBeGreaterThanOrEqual(
      4.5,
    );
    await page.close();
  });

  it('turns the navigation into underline links above the body under 48rem', async () => {
    const page = await open(layout(), 'data-theme="light"', 600);
    const nav = await box(page, '#nav');
    const body = await box(page, '#body');
    expect(body.top).toBeGreaterThanOrEqual(nav.bottom);
    const all = await box(page, '#item-all');
    const current = await box(page, '#item-current');
    expect(current.left).toBeGreaterThan(all.right);
    expect(await style(page, '#item-current', 'box-shadow')).toContain('inset');
    expect(await style(page, '#item-current [data-part="icon"]', 'display')).toBe('none');
    await page.close();
  });

  it('keeps the save bar flush with the bottom and inside the body under 48rem', async () => {
    const page = await open(layout(), 'data-theme="light"', 600);
    const bar = await box(page, '#bar');
    const body = await box(page, '#body');
    expect(bar.left).toBe(body.left);
    expect(bar.right).toBe(body.right);
    expect(bar.bottom).toBe(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(600);
    await page.close();
  });

  it('mirrors in RTL', async () => {
    const page = await open(layout(), 'data-theme="light" dir="rtl"');
    const nav = await box(page, '#nav');
    const body = await box(page, '#body');
    expect(nav.left).toBeGreaterThan(body.right);
    await page.close();
  });

  it('keeps the bar edged in forced colors', async () => {
    const page = await open(layout());
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#bar', 'border-top-style')).toBe('solid');
    await page.close();
  });
});

describe('SettingsSection', () => {
  it('puts the description column beside the fields when there is room', async () => {
    const page = await open(layout());
    const header = await box(page, '#s1 [data-part="header"]');
    const content = await box(page, '#s1-content');
    expect(header.width).toBeLessThanOrEqual(288);
    expect(content.left).toBeGreaterThanOrEqual(header.right + 32);
    expect(Math.abs(content.top - header.top)).toBeLessThan(1);
    await page.close();
  });

  it('drops the fields under the description when narrow', async () => {
    const page = await open(layout(), 'data-theme="light"', 600);
    const header = await box(page, '#s1 [data-part="header"]');
    const content = await box(page, '#s1-content');
    expect(content.top).toBeGreaterThanOrEqual(header.bottom);
    await page.close();
  });

  it('divides consecutive sections with a muted line', async () => {
    const page = await open(layout());
    expect(await style(page, '#s1', 'border-top-style')).toBe('none');
    expect(await style(page, '#s2', 'border-top-style')).toBe('solid');
    await page.close();
  });

  it('puts the description column at the start in RTL', async () => {
    const page = await open(layout(), 'data-theme="light" dir="rtl"');
    const header = await box(page, '#s1 [data-part="header"]');
    const content = await box(page, '#s1-content');
    expect(header.left).toBeGreaterThan(content.right);
    await page.close();
  });
});
