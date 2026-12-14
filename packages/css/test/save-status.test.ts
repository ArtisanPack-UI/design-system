/**
 * SaveStatus (#156) in a real browser (Chromium): one line that shrinks with
 * an ellipsis, the state colors (success on the saved icon only, warning for
 * offline, error for error and conflict), the sm size, the saving spin and
 * its reduced-motion stop, the hidden announcer and RTL order.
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

const token = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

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

const status = (state: string, label: string, extra = '') => `
  <span id="${state}" class="apui-save-status" data-scope="save-status" data-part="root" data-state="${state}" ${extra}>
    <span id="${state}-icon" data-scope="save-status" data-part="icon"><svg viewBox="0 0 24 24" aria-hidden="true"></svg></span>
    <span id="${state}-label" data-scope="save-status" data-part="label">${label}</span>
    <span id="${state}-announcer" class="apui-sr-only" data-scope="save-status" data-part="announcer" role="status">${label}</span>
  </span>`;

const ALL = [
  status('idle', 'All changes saved'),
  status('saving', 'Saving…'),
  status('saved', 'Saved just now'),
  status('offline', 'Offline · 3 changes waiting'),
  status('error', "Couldn't save"),
  status('conflict', 'Changed elsewhere'),
].join('<br>');

describe('SaveStatus', () => {
  it('tints by state, never by color alone, and keeps idle and saving muted', async () => {
    const page = await open(ALL);
    const muted = await resolved(page, '--apui-text-muted');
    const success = await resolved(page, '--apui-color-success-text');
    const warning = await resolved(page, '--apui-color-warning-text');
    const error = await resolved(page, '--apui-color-error-text');
    expect(await style(page, '#idle', 'color')).toBe(muted);
    expect(await style(page, '#saving', 'color')).toBe(muted);
    expect(await style(page, '#saved', 'color')).toBe(muted);
    expect(await style(page, '#saved-icon', 'color')).toBe(success);
    expect(await style(page, '#offline', 'color')).toBe(warning);
    expect(await style(page, '#offline-icon', 'color')).toBe(warning);
    expect(await style(page, '#error', 'color')).toBe(error);
    expect(await style(page, '#conflict-icon', 'color')).toBe(error);
    await page.close();
  });

  it('sizes the icon from the icon tokens, smaller at sm', async () => {
    const page = await open(
      status('saved', 'Saved') + status('saving', 'Saving…', 'data-size="sm"'),
    );
    expect(await style(page, '#saved-icon > svg', 'width')).toBe(
      await token(page, '--apui-icon-size-md'),
    );
    expect(await style(page, '#saving-icon > svg', 'width')).toBe(
      await token(page, '--apui-icon-size-sm'),
    );
    expect(await style(page, '#saving', 'font-size')).toBe(
      await token(page, '--apui-type-caption-font-size'),
    );
    await page.close();
  });

  it('spins while saving, and stops under reduced motion', async () => {
    const page = await open(ALL);
    expect(await style(page, '#saving-icon > svg', 'animation-name')).toBe('apui-save-status-spin');
    expect(await style(page, '#saved-icon > svg', 'animation-name')).toBe('none');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await style(page, '#saving-icon > svg', 'animation-name')).toBe('none');
    await page.close();
  });

  it('stays on one line and truncates the label when squeezed', async () => {
    const page = await open(
      `<div style="inline-size: 120px">${status('offline', 'Offline · 3 changes waiting')}</div>`,
    );
    const root = await page.$eval('#offline', (el) => el.getBoundingClientRect());
    expect(root.width).toBeLessThanOrEqual(120);
    expect(root.height).toBeLessThan(24);
    expect(await style(page, '#offline-label', 'text-overflow')).toBe('ellipsis');
    await page.close();
  });

  it('hides the announcer and mirrors in RTL', async () => {
    const page = await open(ALL, 'data-theme="light" dir="rtl"');
    const announcer = await page.$eval('#saved-announcer', (el) => el.getBoundingClientRect());
    expect([announcer.width, announcer.height]).toEqual([1, 1]);
    const icon = await page.$eval('#saved-icon', (el) => el.getBoundingClientRect());
    const label = await page.$eval('#saved-label', (el) => el.getBoundingClientRect());
    expect(icon.x).toBeGreaterThan(label.x);
    await page.close();
  });
});
