/**
 * FilterChip (#154) in a real browser (Chromium): the resting, open, active
 * and disabled looks, the sizes, 44px in comfortable density, the opaque
 * fill on glass, the clear button's square end cap, the truncating value,
 * the focus ring and RTL order.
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

/** The color a token resolves to, as computed style writes it. */
const resolved = (page: Page, name: string, within = 'body') =>
  page.evaluate(
    ([n, w]) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${n})`;
      document.querySelector(w!)!.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    },
    [name, within],
  );

const box = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, width: r.width, height: r.height };
  });

const chip = (
  id: string,
  { active = false, size = '', disabled = false, expanded = false, value = 'Bug, Docs' } = {},
) => `
  <div id="${id}" class="apui-filter-chip" data-scope="filter-chip" data-part="root"
       ${active ? 'data-active' : ''} ${size ? `data-size="${size}"` : ''} ${disabled ? 'data-disabled' : ''}>
    <button id="${id}-trigger" type="button" data-scope="filter-chip" data-part="trigger"
            aria-haspopup="dialog" aria-expanded="${expanded}" ${disabled ? 'disabled' : ''}>
      <span id="${id}-label" data-scope="filter-chip" data-part="label">Label</span>
      ${active ? '<span data-scope="filter-chip" data-part="separator">:</span>' : ''}
      ${active ? `<span id="${id}-value" data-scope="filter-chip" data-part="value">${value}</span>` : ''}
      <span id="${id}-indicator" data-scope="filter-chip" data-part="indicator" aria-hidden="true"><svg viewBox="0 0 24 24"></svg></span>
    </button>
    ${active ? `<button id="${id}-clear" type="button" aria-label="Clear Label filter" data-scope="filter-chip" data-part="clear" ${disabled ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"></svg></button>` : ''}
  </div>`;

describe('FilterChip', () => {
  it('rests as an outlined pill and fills with the primary tint when active', async () => {
    const page = await open(chip('rest') + chip('on', { active: true }));
    expect(await style(page, '#rest', 'background-color')).toBe('rgba(0, 0, 0, 0)');
    expect(await style(page, '#rest', 'border-top-color')).toBe(
      await resolved(page, '--apui-border-default'),
    );
    expect(await style(page, '#rest', 'color')).toBe(await resolved(page, '--apui-text-default'));
    expect(await style(page, '#rest', 'border-top-left-radius')).toBe('9999px');
    expect(await style(page, '#on', 'background-color')).toBe(
      await resolved(page, '--apui-color-primary-soft'),
    );
    expect(await style(page, '#on', 'color')).toBe(
      await resolved(page, '--apui-color-primary-soft-foreground'),
    );
    expect(await style(page, '#on', 'border-top-color')).toBe(
      await resolved(page, '--apui-color-primary-border'),
    );
    expect(await style(page, '#on-clear', 'color')).toBe(
      await resolved(page, '--apui-color-primary-soft-foreground'),
    );
    await page.close();
  });

  it('strengthens the edge and turns the indicator while open', async () => {
    const page = await open(chip('open', { expanded: true }));
    expect(await style(page, '#open', 'border-top-color')).toBe(
      await resolved(page, '--apui-border-strong'),
    );
    expect(await style(page, '#open-indicator', 'rotate')).toBe('180deg');
    await page.close();
  });

  it("keeps an active chip's primary edge while open", async () => {
    const page = await open(chip('ao', { active: true, expanded: true }));
    expect(await style(page, '#ao', 'border-top-color')).toBe(
      await resolved(page, '--apui-color-primary-border'),
    );
    expect(await style(page, '#ao-indicator', 'rotate')).toBe('180deg');
    await page.close();
  });

  it('reaches 44px in comfortable density even where a preset shrinks control heights', async () => {
    const page = await open(
      `<div data-density="comfortable">${chip('ledger')}${chip('lsm', { size: 'sm' })}</div>`,
      'data-theme="light" data-preset="ledger"',
    );
    expect((await box(page, '#ledger')).height).toBe(44);
    expect((await box(page, '#lsm')).height).toBe(44);
    await page.close();
  });

  it('is 36px, 28px small, and at least 44px in comfortable density', async () => {
    const page = await open(
      `${chip('md')}${chip('sm', { size: 'sm' })}
       <div data-density="comfortable">${chip('cmd')}${chip('csm', { size: 'sm', active: true })}
         <div data-density="compact">${chip('nested')}</div></div>
       <div data-density="compact">${chip('compact')}</div>`,
    );
    expect((await box(page, '#md')).height).toBe(36);
    expect((await box(page, '#sm')).height).toBe(28);
    expect((await box(page, '#cmd')).height).toBe(44);
    expect((await box(page, '#csm')).height).toBe(44);
    expect((await box(page, '#csm-clear')).width).toBeGreaterThanOrEqual(42);
    expect((await box(page, '#nested')).height).toBe(36);
    expect((await box(page, '#compact')).height).toBe(36);
    await page.close();
  });

  it('gives the clear button a square end cap of at least 24px', async () => {
    const page = await open(chip('sm', { size: 'sm', active: true }));
    const clear = await box(page, '#sm-clear');
    expect(clear.width).toBe(clear.height);
    expect(clear.height).toBeGreaterThanOrEqual(24);
    expect(await style(page, '#sm-clear', 'border-top-left-radius')).toBe('9999px');
    await page.close();
  });

  it('fills a resting chip on glass, and keeps the tint when active and the glass inset when disabled', async () => {
    const page = await open(
      `<div data-surface="glass" class="apui-card">${chip('g')}${chip('ga', { active: true })}${chip('gd', { disabled: true })}</div>
       <div data-surface="glass-subtle">${chip('gs')}</div>`,
      'data-theme="dark"',
    );
    const surface = await resolved(page, '--apui-surface-default');
    expect(await style(page, '#g', 'background-color')).toBe(surface);
    expect(await style(page, '#gs', 'background-color')).toBe(surface);
    expect(await style(page, '#ga', 'background-color')).toBe(
      await resolved(page, '--apui-color-primary-soft'),
    );
    // The glass rule swaps the sunken surface for the inset inside the pane (#145).
    expect(await style(page, '#gd', 'background-color')).toBe(
      await resolved(page, '--apui-surface-glass-inset'),
    );
    await page.close();
  });

  it('shows disabled with a sunken fill and disabled text', async () => {
    const page = await open(chip('off', { disabled: true }));
    expect(await style(page, '#off', 'background-color')).toBe(
      await resolved(page, '--apui-surface-sunken'),
    );
    expect(await style(page, '#off', 'color')).toBe(await resolved(page, '--apui-text-disabled'));
    expect(await style(page, '#off-trigger', 'cursor')).toBe('not-allowed');
    expect(await style(page, '#off', 'opacity')).toBe('1');
    await page.close();
  });

  it('truncates a long value and keeps the label whole', async () => {
    const page = await open(
      `<div style="inline-size: 180px">${chip('long', {
        active: true,
        value: 'Documentation, Enhancement, Good first issue',
      })}</div>`,
    );
    expect(await style(page, '#long-value', 'text-overflow')).toBe('ellipsis');
    expect(await page.$eval('#long-value', (el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.$eval('#long-label', (el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect((await box(page, '#long')).width).toBeLessThanOrEqual(180);
    await page.close();
  });

  it('draws the focus ring on the trigger and on the clear button', async () => {
    const page = await open(`<button id="before">Before</button>${chip('f', { active: true })}`);
    await page.focus('#before');
    await page.keyboard.press('Tab');
    expect(await style(page, '#f-trigger', 'box-shadow')).not.toBe('none');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('f-clear');
    expect(await style(page, '#f-clear', 'box-shadow')).not.toBe('none');
    await page.close();
  });

  it('puts the clear button at the end in either direction', async () => {
    const page = await open(
      `${chip('ltr', { active: true })}<div dir="rtl">${chip('rtl', { active: true })}</div>`,
    );
    const ltr = { trigger: await box(page, '#ltr-trigger'), clear: await box(page, '#ltr-clear') };
    const rtl = { trigger: await box(page, '#rtl-trigger'), clear: await box(page, '#rtl-clear') };
    expect(ltr.clear.x).toBeGreaterThan(ltr.trigger.x);
    expect(rtl.clear.x).toBeLessThan(rtl.trigger.x);
    await page.close();
  });
});
