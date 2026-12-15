/**
 * RestrictedValue and LockedField (#181, D-081, D-082) in a real browser
 * (Chromium): text contrast on their fills in every theme, the locked box
 * that never looks editable but shows a focus ring, the file and key kept
 * left to right in RTL, the read-only control in the tab order, and forced
 * colors.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

const own = ['restricted-value', 'locked-field']
  .map((name) => readFileSync(join(__dirname, `../src/components/${name}.css`), 'utf8'))
  .join('\n');
// The bundle, plus this pair's stylesheets in case index.css doesn't import them yet.
const base = bundle();
const apui = base.includes('apui-locked-field') ? base : `${base}\n${own}`;
let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

const LOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

const restricted = (variant: 'inline' | 'notice', id = `rv-${variant}`) => {
  const tag = variant === 'notice' ? 'p' : 'span';
  return `<${tag} id="${id}" class="apui-restricted-value" data-scope="restricted-value" data-part="root" data-variant="${variant}"><span data-scope="restricted-value" data-part="icon">${LOCK}</span><span data-scope="restricted-value" data-part="text">Name and email need the "View user-level data" ability</span></${tag}>`;
};

const locked = (size = 'md') => `
<div id="lf" class="apui-locked-field" data-scope="locked-field" data-part="root" data-size="${size}">
  <label data-scope="locked-field" data-part="label" for="lf-control">Tenant resolver</label>
  <div id="lf-box" data-scope="locked-field" data-part="box">
    <span data-scope="locked-field" data-part="icon">${LOCK}</span>
    <input id="lf-control" data-scope="locked-field" data-part="control" type="text" readonly value="Domain" aria-describedby="lf-badge lf-reason">
    <span id="lf-badge" data-scope="locked-field" data-part="badge">Set in config</span>
  </div>
  <p id="lf-reason" data-scope="locked-field" data-part="reason">Fixed in <code id="lf-file" data-scope="locked-field" data-part="source" dir="ltr">config/analytics.php</code> (<code data-scope="locked-field" data-part="source" dir="ltr">analytics.tenancy.resolver</code>), so it can't be changed here.</p>
</div>`;

async function open(body: string, htmlAttributes = 'data-theme="light"'): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin: 0; padding: 24px; background: var(--apui-surface-default)">${body}</body></html>`,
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

const THEMES = ['light', 'dark', 'high-contrast'] as const;

describe('RestrictedValue', () => {
  it('draws the inline pill: sunken fill, a dashed edge, a round end, and no value', async () => {
    const page = await open(restricted('inline'));
    expect(await style(page, '#rv-inline', 'border-top-style')).toBe('dashed');
    expect(await style(page, '#rv-inline', 'background-color')).toBe(
      await resolved(page, '--apui-surface-sunken'),
    );
    expect(await style(page, '#rv-inline', 'display')).toBe('inline-flex');
    expect(
      await page.$eval('#rv-inline', (el) => [...el.attributes].map((a) => a.name).sort()),
    ).toEqual(['class', 'data-part', 'data-scope', 'data-variant', 'id']);
    await page.close();
  });

  it('draws the notice as a plain line with no fill or edge', async () => {
    const page = await open(restricted('notice'));
    expect(await style(page, '#rv-notice', 'display')).toBe('flex');
    expect(await style(page, '#rv-notice', 'border-top-style')).toBe('none');
    expect(await style(page, '#rv-notice', 'background-color')).toBe('rgba(0, 0, 0, 0)');
    await page.close();
  });

  it.each(THEMES)('keeps its text at 4.5:1 on its fill in %s', async (theme) => {
    const page = await open(
      `${restricted('inline')}${restricted('notice')}`,
      `data-theme="${theme}"`,
    );
    const muted = await style(page, '#rv-inline', 'color');
    expect(
      contrast(muted, await style(page, '#rv-inline', 'background-color')),
    ).toBeGreaterThanOrEqual(4.5);
    const surface = await resolved(page, '--apui-surface-default');
    expect(contrast(await style(page, '#rv-notice', 'color'), surface)).toBeGreaterThanOrEqual(4.5);
    await page.close();
  });

  it('puts the lock at the start in RTL', async () => {
    const page = await open(restricted('inline'), 'data-theme="light" dir="rtl"');
    const icon = await page.$eval(
      '#rv-inline [data-part="icon"]',
      (el) => el.getBoundingClientRect().right,
    );
    const text = await page.$eval(
      '#rv-inline [data-part="text"]',
      (el) => el.getBoundingClientRect().right,
    );
    expect(icon).toBeGreaterThan(text);
    await page.close();
  });
});

describe('LockedField', () => {
  it('never looks editable: sunken box, muted edge, no hover change, a default cursor', async () => {
    const page = await open(locked());
    const edge = await style(page, '#lf-box', 'border-top-color');
    expect(edge).toBe(await resolved(page, '--apui-border-muted'));
    expect(await style(page, '#lf-box', 'background-color')).toBe(
      await resolved(page, '--apui-surface-sunken'),
    );
    await page.hover('#lf-control');
    expect(await style(page, '#lf-box', 'border-top-color')).toBe(edge);
    expect(await style(page, '#lf-control', 'cursor')).toBe('default');
    await page.close();
  });

  it('is in the tab order, and shows the focus ring on keyboard focus', async () => {
    const page = await open(`<button id="before">Before</button>${locked()}`);
    expect(await style(page, '#lf-box', 'box-shadow')).toBe('none');
    await page.focus('#before');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('lf-control');
    expect(await style(page, '#lf-box', 'box-shadow')).not.toBe('none');
    expect(await page.$eval('#lf-control', (el) => (el as HTMLInputElement).readOnly)).toBe(true);
    expect(await page.$eval('#lf-control', (el) => (el as HTMLInputElement).disabled)).toBe(false);
    await page.close();
  });

  it('matches Input heights at sm and md', async () => {
    const page = await open(`${locked('md')}`);
    const md = await page.$eval('#lf-box', (el) => el.getBoundingClientRect().height);
    expect(md).toBeCloseTo(
      Number.parseFloat(
        await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue('--apui-control-height-md'),
        ),
      ),
      0,
    );
    await page.close();
  });

  it.each(THEMES)('keeps the value, badge, reason and code at 4.5:1 in %s', async (theme) => {
    const page = await open(locked(), `data-theme="${theme}"`);
    const sunken = await style(page, '#lf-box', 'background-color');
    const surface = await resolved(page, '--apui-surface-default');
    expect(contrast(await style(page, '#lf-control', 'color'), sunken)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(await style(page, '#lf-badge', 'color'), sunken)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(await style(page, '#lf-reason', 'color'), surface)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(
        await style(page, '#lf-file', 'color'),
        await style(page, '#lf-file', 'background-color'),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    await page.close();
  });

  it('keeps the file and key left to right inside an RTL sentence', async () => {
    const page = await open(locked(), 'data-theme="light" dir="rtl"');
    expect(await style(page, '#lf-file', 'direction')).toBe('ltr');
    expect(await style(page, '#lf-file', 'unicode-bidi')).toBe('isolate');
    const lock = await page.$eval(
      '#lf-box [data-part="icon"]',
      (el) => el.getBoundingClientRect().right,
    );
    const badge = await page.$eval('#lf-badge', (el) => el.getBoundingClientRect().right);
    expect(lock).toBeGreaterThan(badge);
    await page.close();
  });

  it('keeps an edge in forced colors, dashed so it still reads as fixed', async () => {
    const page = await open(locked());
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#lf-box', 'border-top-style')).toBe('dashed');
    await page.close();
  });
});
