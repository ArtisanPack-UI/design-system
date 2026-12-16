/**
 * SegmentedControl (#152, D-090) in a real browser (Chromium): the track and
 * the checked segment, sizes on the control heights, 44px in comfortable
 * density, full width, the glass inset, disabled, and the native radio group
 * behind it: one tab stop, arrow keys that follow the text direction, a click
 * anywhere on a segment, and a value that submits with a form.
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

/** The color a token resolves to inside `within`, as computed style writes it. */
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

const OPTIONS = [
  ['pinned', 'Pinned'],
  ['daily', 'Daily'],
  ['none', 'None'],
];

/** The markup every stack renders (see the manifest). */
const control = (
  id: string,
  {
    value = 'daily',
    size = '',
    fullWidth = false,
    disabled = false,
    disabledOption = '',
    attrs = '',
  } = {},
) => `
<div class="apui-segmented-control" id="${id}" data-scope="segmented-control" data-part="root"${size ? ` data-size="${size}"` : ''}${fullWidth ? ' data-full-width' : ''}${disabled ? ' data-disabled' : ''} ${attrs}>
  <span data-scope="segmented-control" data-part="label" id="${id}-label">Show on dashboard</span>
  <div data-scope="segmented-control" data-part="track" role="radiogroup" aria-labelledby="${id}-label" id="${id}-track">
    ${OPTIONS.map(
      ([v, label]) => `
    <label data-scope="segmented-control" data-part="item" id="${id}-${v}"${disabled || v === disabledOption ? ' data-disabled' : ''}>
      <input type="radio" data-scope="segmented-control" data-part="control" name="${id}" value="${v}" id="${id}-${v}-radio"${v === value ? ' checked' : ''}${disabled || v === disabledOption ? ' disabled' : ''}>
      <span data-scope="segmented-control" data-part="item-text">${label}</span>
    </label>`,
    ).join('')}
  </div>
</div>`;

describe('SegmentedControl', () => {
  it('sets the segments on the sunken track, and raises the checked one with a control edge', async () => {
    const page = await open(control('s'));
    expect(await style(page, '#s-track', 'background-color')).toBe(
      await resolved(page, '--apui-surface-sunken'),
    );
    expect(await style(page, '#s-track', 'padding-top')).toBe('2px');
    expect(await style(page, '#s-daily', 'background-color')).toBe(
      await resolved(page, '--apui-surface-raised'),
    );
    expect(await style(page, '#s-daily', 'box-shadow')).toContain(
      await resolved(page, '--apui-border-default'),
    );
    expect(await style(page, '#s-daily', 'color')).toBe(
      await resolved(page, '--apui-text-default'),
    );
    expect(await style(page, '#s-pinned', 'color')).toBe(await resolved(page, '--apui-text-muted'));
    expect(await style(page, '#s-pinned', 'background-color')).toBe('rgba(0, 0, 0, 0)');
    await page.close();
  });

  it('darkens an unchecked segment on hover', async () => {
    const page = await open(control('h'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.hover('#h-pinned');
    expect(await style(page, '#h-pinned', 'color')).toBe(
      await resolved(page, '--apui-text-default'),
    );
    await page.close();
  });

  it.each([
    ['sm', '--apui-control-height-sm'],
    ['md', '--apui-control-height-md'],
    ['lg', '--apui-control-height-lg'],
  ])('is as tall as the %s control height', async (size, token) => {
    const page = await open(control('z', { size }));
    const height = await page.evaluate(
      (t) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(t)),
      token,
    );
    expect((await box(page, '#z-track')).height).toBe(height);
    await page.close();
  });

  it('grows every segment to at least 44px in comfortable density, and no taller by default', async () => {
    const page = await open(
      `<div data-density="comfortable">${control('c', { size: 'sm' })}</div>${control('d', { size: 'sm' })}`,
    );
    expect((await box(page, '#c-pinned')).height).toBeGreaterThanOrEqual(44);
    expect((await box(page, '#d-pinned')).height).toBeLessThan(44);
    expect((await box(page, '#d-pinned')).height).toBeGreaterThanOrEqual(24);
    await page.close();
  });

  it('keeps an sm segment at the 24px target size where a preset shortens sm', async () => {
    const page = await open(`<div data-preset="ledger">${control('l', { size: 'sm' })}</div>`);
    expect((await box(page, '#l-pinned')).height).toBeGreaterThanOrEqual(24);
    await page.close();
  });

  it('shares the container equally with fullWidth', async () => {
    const page = await open(
      `<div style="inline-size: 600px">${control('f', { fullWidth: true })}</div>`,
    );
    expect((await box(page, '#f-track')).width).toBe(600);
    const widths = await Promise.all(OPTIONS.map(([v]) => box(page, `#f-${v}`)));
    expect(new Set(widths.map((w) => Math.round(w.width))).size).toBe(1);
    await page.close();
  });

  it('takes the glass inset for its track on any glass level', async () => {
    const page = await open(
      `<div class="apui-card" data-surface="glass-subtle" id="pane">${control('g')}</div>`,
      'data-theme="dark"',
    );
    expect(await style(page, '#g-track', 'background-color')).toBe(
      await resolved(page, '--apui-surface-glass-inset'),
    );
    expect(await style(page, '#g-pinned', 'color')).toBe(
      await resolved(page, '--apui-text-muted-glass'),
    );
    expect(await style(page, '#g-daily', 'box-shadow')).toContain(
      await resolved(page, '--apui-border-default-glass'),
    );
    await page.close();
  });

  it('shows disabled with disabled text, never opacity', async () => {
    const page = await open(
      control('x', { disabledOption: 'none' }) + control('y', { disabled: true }),
    );
    expect(await style(page, '#x-none', 'color')).toBe(
      await resolved(page, '--apui-text-disabled'),
    );
    expect(await style(page, '#x-none', 'cursor')).toBe('not-allowed');
    expect(await style(page, '#x-none', 'opacity')).toBe('1');
    expect(await style(page, '#y-pinned', 'color')).toBe(
      await resolved(page, '--apui-text-disabled'),
    );
    await page.close();
  });

  it('shows a checked segment that is disabled on its own with disabled text', async () => {
    const page = await open(control('cd', { value: 'daily', disabledOption: 'daily' }));
    expect(await style(page, '#cd-daily', 'color')).toBe(
      await resolved(page, '--apui-text-disabled'),
    );
    expect(await style(page, '#cd-daily', 'background-color')).toBe(
      await resolved(page, '--apui-surface-default'),
    );
    await page.close();
  });

  it('keeps a checked disabled segment apart from the checked one in forced colors', async () => {
    const page = await open(control('fc', { value: 'daily', disabledOption: 'daily' }));
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#fc-daily', 'outline-style')).toBe('solid');
    await page.close();
  });

  it('is one tab stop, and the arrow keys move and check the choice', async () => {
    const page = await open(
      `<button id="before">Before</button>${control('k')}<button id="after">After</button>`,
    );
    await page.focus('#before');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('k-daily-radio');
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('k-none-radio');
    expect(await page.isChecked('#k-none-radio')).toBe(true);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    expect(await page.isChecked('#k-pinned-radio')).toBe(true);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');
    await page.close();
  });

  it('skips a disabled segment with the arrow keys', async () => {
    const page = await open(control('n', { value: 'pinned', disabledOption: 'daily' }));
    await page.focus('#n-pinned-radio');
    await page.keyboard.press('ArrowRight');
    expect(await page.isChecked('#n-none-radio')).toBe(true);
    await page.close();
  });

  it('follows the text direction under RTL', async () => {
    const page = await open(control('r', { value: 'pinned' }), 'data-theme="light" dir="rtl"');
    // The first segment sits at the inline start, which is the right in RTL.
    expect((await box(page, '#r-pinned')).x).toBeGreaterThan((await box(page, '#r-none')).x);
    await page.focus('#r-pinned-radio');
    await page.keyboard.press('ArrowLeft');
    expect(await page.isChecked('#r-daily-radio')).toBe(true);
    await page.close();
  });

  it('draws the focus ring on the segment while its radio has :focus-visible', async () => {
    const page = await open(`<button id="start">Start</button>${control('v')}`);
    await page.focus('#start');
    await page.keyboard.press('Tab');
    expect(await style(page, '#v-daily', 'box-shadow')).toContain(
      await resolved(page, '--apui-focus-ring-color'),
    );
    await page.close();
  });

  it('checks a segment when it is clicked anywhere', async () => {
    const page = await open(control('p'));
    const target = await box(page, '#p-pinned');
    await page.mouse.click(
      target.x + 4,
      (await page.$eval('#p-pinned', (el) => el.getBoundingClientRect().y)) + 4,
    );
    expect(await page.isChecked('#p-pinned-radio')).toBe(true);
    await page.close();
  });

  it('submits its value with a form', async () => {
    const page = await open(`<form id="form">${control('visibility', { value: 'none' })}</form>`);
    const value = await page.evaluate(() =>
      new FormData(document.querySelector('form')!).get('visibility'),
    );
    expect(value).toBe('none');
    await page.close();
  });

  it('takes the error edge when invalid', async () => {
    const page = await open(control('e', { attrs: 'data-invalid' }));
    expect(await style(page, '#e-track', 'box-shadow')).toContain(
      await resolved(page, '--apui-color-error-border'),
    );
    await page.close();
  });

  it('keeps invalid apart from valid in forced colors, where the error edge is dropped', async () => {
    const page = await open(control('e', { attrs: 'data-invalid' }) + control('v'));
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#e-track', 'outline-style')).toBe('dashed');
    expect(await style(page, '#v-track', 'outline-style')).toBe('solid');
    expect(await style(page, '#e-track', 'outline-width')).not.toBe(
      await style(page, '#v-track', 'outline-width'),
    );
    await page.close();
  });
});
