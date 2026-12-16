/**
 * ReportShell (#177, D-075) and Announcer (#175, D-073) in Chromium: the
 * announcer is visually hidden; the shell keeps AppShell's grid, shows the
 * sidebar's icons only from 48rem to 64rem and swaps it for the mobile bar
 * under 48rem; refreshing dims the content under a busy line that takes no
 * room; the embedded navigation's current link is underlined, and its text
 * keeps 4.5:1 in every theme; RTL mirrors the links.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

// Until index.css imports it, add the stylesheet after the bundle.
const own = ['report-shell']
  .map((name) => join(__dirname, '../src/components', `${name}.css`))
  .map((file) => readFileSync(file, 'utf8'));
const full = bundle();
const apui = full.includes('.apui-report-shell') ? full : [full, ...own].join('\n');

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

async function open(
  body: string,
  { width = 1280, html = 'data-theme="light"' } = {},
): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.setContent(
    `<!doctype html><html ${html}><head><style>${apui}</style></head><body>${body}</body></html>`,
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
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });

const announcer = `<div id="announcer" class="apui-announcer" data-scope="announcer" data-part="root"><div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true">Report updated.</div><div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div></div>`;

const shell = (state = 'ready') => `
<div id="shell" class="apui-app-shell apui-report-shell" data-state="${state}">
  <aside id="sidebar" data-scope="app-shell" data-part="sidebar" aria-label="Reports">
    <div data-scope="app-shell" data-part="brand">Analytics</div>
    <ul class="apui-menu"><li><a data-scope="menu" data-part="item" href="#" aria-current="page"><span id="item-text" data-scope="menu" data-part="item-text">Overview</span></a></li></ul>
  </aside>
  <main data-scope="app-shell" data-part="main">
    <header id="mobile" data-scope="report-shell" data-part="mobile-bar"><button data-scope="report-shell" data-part="nav-trigger" aria-label="Open navigation">≡</button><span data-scope="report-shell" data-part="title">Overview</span></header>
    <div id="bar" data-scope="report-shell" data-part="global-bar"><div style="block-size: 48px"></div><div id="busy" data-scope="report-shell" data-part="busy"${state === 'refreshing' ? '' : ' hidden'}><div class="apui-progress" data-indeterminate role="progressbar" aria-label="Report updating"><div data-scope="progress" data-part="track"><div data-scope="progress" data-part="bar"></div></div></div></div></div>
    <div id="header" data-scope="report-shell" data-part="page-header" style="block-size: 40px"></div>
    <p id="credit" data-scope="report-shell" data-part="credit">Provided by artisanpack-ui/forms</p>
    <div id="content" data-scope="app-shell" data-part="content" style="block-size: 200px"></div>
  </main>
  ${announcer}
</div>`;

const embedded = `
<div id="shell" class="apui-report-shell" data-embedded data-state="ready">
  <nav id="nav" data-scope="report-shell" data-part="nav" aria-label="Analytics reports">
    <ul data-scope="report-shell" data-part="nav-list">
      <li><a id="current" data-scope="report-shell" data-part="nav-link" href="#" aria-current="page">Overview</a></li>
      <li><a id="other" data-scope="report-shell" data-part="nav-link" href="#">Realtime</a></li>
    </ul>
    <div id="utility" data-scope="report-shell" data-part="utility"><a href="#" aria-label="Settings">⚙</a></div>
  </nav>
</div>`;

describe('Announcer', () => {
  it('is visually hidden and keeps its text in the page', async () => {
    const page = await open(announcer);
    const rect = await box(page, '#announcer');
    expect(rect.width).toBeLessThanOrEqual(1);
    expect(rect.height).toBeLessThanOrEqual(1);
    expect(await style(page, '#announcer', 'position')).toBe('absolute');
    expect(await page.textContent('#announcer [data-part="polite"]')).toBe('Report updated.');
    await page.close();
  });
});

describe('ReportShell', () => {
  it('keeps the sidebar on a wide screen and hides the mobile bar', async () => {
    const page = await open(shell(), { width: 1280 });
    expect((await box(page, '#sidebar')).width).toBeGreaterThan(200);
    expect(await style(page, '#mobile', 'display')).toBe('none');
    expect(await style(page, '#busy', 'display')).toBe('none');
    await page.close();
  });

  it('shows only the icons from 48rem to 64rem, labels kept for screen readers', async () => {
    const page = await open(shell(), { width: 900 });
    expect((await box(page, '#sidebar')).width).toBeLessThanOrEqual(64);
    expect((await box(page, '#item-text')).width).toBeLessThanOrEqual(1);
    expect(await page.textContent('#item-text')).toBe('Overview');
    expect(await style(page, '#mobile', 'display')).toBe('none');
    await page.close();
  });

  it('swaps the sidebar for the mobile bar under 48rem', async () => {
    const page = await open(shell(), { width: 390 });
    expect(await style(page, '#sidebar', 'display')).toBe('none');
    expect(await style(page, '#mobile', 'display')).toBe('flex');
    await page.close();
  });

  it('dims the content while refreshing, under a busy line that moves nothing', async () => {
    const ready = await open(shell('ready'));
    const refreshing = await open(shell('refreshing'));
    expect(await style(refreshing, '#busy', 'display')).toBe('block');
    expect((await box(refreshing, '#busy')).height).toBe(3);
    expect(await style(refreshing, '#content', 'opacity')).toBe('0.55');
    expect(await style(ready, '#content', 'opacity')).toBe('1');
    for (const id of ['#header', '#content']) {
      expect((await box(refreshing, id)).y, id).toBeCloseTo((await box(ready, id)).y, 0);
    }
    // The busy line sits inside the gap between the bar and the header.
    const bar = await box(refreshing, '#bar');
    const busy = await box(refreshing, '#busy');
    const header = await box(refreshing, '#header');
    expect(busy.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(busy.y + busy.height).toBeLessThanOrEqual(header.y);
    await ready.close();
    await refreshing.close();
  });

  it('underlines the current embedded link and keeps the utility at the end, mirrored in RTL', async () => {
    const ltr = await open(embedded);
    expect(await style(ltr, '#current', 'box-shadow')).toMatch(/inset/);
    expect(await style(ltr, '#other', 'box-shadow')).toBe('none');
    const navLtr = await box(ltr, '#nav');
    const utilityLtr = await box(ltr, '#utility');
    expect(utilityLtr.x + utilityLtr.width).toBeCloseTo(navLtr.x + navLtr.width, 0);

    const rtl = await open(embedded, { html: 'data-theme="light" dir="rtl"' });
    const navRtl = await box(rtl, '#nav');
    expect((await box(rtl, '#utility')).x).toBeCloseTo(navRtl.x, 0);
    expect((await box(rtl, '#current')).x).toBeGreaterThan((await box(rtl, '#other')).x);
    await ltr.close();
    await rtl.close();
  });

  it('keeps the navigation and credit text at 4.5:1 in every theme', async () => {
    for (const theme of ['light', 'dark', 'high-contrast']) {
      const page = await open(
        `<div style="background: var(--apui-surface-page); padding: 8px">${embedded}<p id="credit" data-scope="report-shell" data-part="credit">Provided by x</p></div>`,
        { html: `data-theme="${theme}"` },
      );
      const page_bg = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--apui-surface-page)';
        document.body.append(probe);
        return getComputedStyle(probe).color;
      });
      for (const id of ['#current', '#other', '#credit']) {
        const ink = await style(page, id, 'color');
        expect(contrast(ink, page_bg), `${theme} ${id}`).toBeGreaterThanOrEqual(4.5);
      }
      await page.close();
    }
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
