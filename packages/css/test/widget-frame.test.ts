/**
 * WidgetFrame and SummaryCallout (#178, D-076, D-077) in a real browser
 * (Chromium): the frame's sizes, the scope and filter lines, the states at
 * widget scale (the loading delay, refreshing's dimmed body and progress
 * line, empty and error), RTL and reduced motion; the callout's AI label,
 * marked figures and their contrast in every theme, the writing state and
 * the meta row.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

const own = ['widget-frame', 'summary-callout']
  .map((name) => readFileSync(join(__dirname, `../src/components/${name}.css`), 'utf8'))
  .join('\n');
// The bundle, plus this pair's stylesheets in case index.css doesn't import them yet.
const base = bundle();
const apui = base.includes('apui-widget-frame') ? base : `${base}\n${own}`;
let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

async function open(body: string, htmlAttributes = 'data-theme="light"'): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin: 0">${body}</body></html>`,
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
    return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height };
  });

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

const part = (name: string, inner = '', tag = 'div', extra = '') =>
  `<${tag} data-scope="widget-frame" data-part="${name}" ${extra}>${inner}</${tag}>`;

interface FrameOptions {
  id?: string;
  size?: 'compact' | 'full';
  state?: string;
  scope?: boolean;
  scopeText?: string;
  filters?: string[];
  status?: string;
  body?: string;
  footer?: string;
}

function frame({
  id = 'w',
  size = 'full',
  state = 'ready',
  scope = true,
  scopeText = 'acme.com · Last 28 days vs previous 28 ·',
  filters = ['Country is United States', 'Device is Mobile'],
  status = '',
  body = '<p style="margin: 0">10,584 sessions</p>',
  footer = '',
}: FrameOptions = {}): string {
  const busy = state === 'loading' || state === 'refreshing' ? ' aria-busy="true"' : '';
  const header = part(
    'header',
    part(
      'titleGroup',
      `<h3 id="${id}-title" data-scope="widget-frame" data-part="title">Top pages</h3>` +
        part('description', 'Sessions by page', 'p') +
        (scope
          ? part(
              'scope',
              `<span data-scope="widget-frame" data-part="scopeText">${scopeText}</span> <a class="apui-link" data-scope="widget-frame" data-part="reportLink" href="#">Open in Analytics</a>`,
              'p',
            )
          : '') +
        (filters.length
          ? part(
              'filters',
              part(
                'filterIcon',
                '<svg viewBox="0 0 24 24" aria-hidden="true"></svg>',
                'span',
                'aria-hidden="true"',
              ) +
                part(
                  'filterList',
                  filters.map((f) => part('filter', f, 'li')).join(''),
                  'ul',
                  'aria-label="Filters"',
                ),
            )
          : ''),
    ) +
      (status ? part('status', status, 'span') : '') +
      part('actions', '<button type="button" class="apui-button" data-size="sm">Menu</button>'),
  );
  const progress = state === 'refreshing' ? part('progress', '', 'div', 'aria-hidden="true"') : '';
  return `<div id="${id}" class="apui-widget-frame" data-size="${size}" data-state="${state}" aria-labelledby="${id}-title"${busy}>${header}${progress}${part('body', body, 'div', `id="${id}-body"`)}${footer ? part('footer', footer) : ''}</div>`;
}

const wrap = (inner: string, width = 560) => `<div style="inline-size: ${width}px">${inner}</div>`;

describe('WidgetFrame', () => {
  it('is a Card surface with the card padding when full, 12px when compact', async () => {
    const page = await open(
      wrap(frame({ id: 'full' })) + wrap(frame({ id: 'compact', size: 'compact' })),
    );
    expect(await style(page, '#full', 'background-color')).toBe(
      await resolved(page, '--apui-surface-default'),
    );
    expect(await style(page, '#full', 'border-top-left-radius')).not.toBe('0px');
    expect(await style(page, '#full [data-part="header"]', 'padding-inline-start')).toBe(
      (await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--apui-card-padding').trim(),
      )) || '20px',
    );
    expect(await style(page, '#compact [data-part="header"]', 'padding-inline-start')).toBe('12px');
    const fullTitle = Number.parseFloat(
      await style(page, '#full [data-part="title"]', 'font-size'),
    );
    const compactTitle = Number.parseFloat(
      await style(page, '#compact [data-part="title"]', 'font-size'),
    );
    expect(compactTitle).toBeLessThan(fullTitle);
    await page.close();
  });

  it('keeps the scope and filter lines muted, and on one line when compact', async () => {
    const long = Array.from({ length: 6 }, (_, i) => `Dimension ${i} is a long value ${i}`);
    const page = await open(
      wrap(frame({ id: 'c', size: 'compact', filters: long }), 320) +
        wrap(frame({ id: 'f', filters: long }), 320),
    );
    const muted = await resolved(page, '--apui-text-muted');
    expect(await style(page, '#c [data-part="scope"]', 'color')).toBe(muted);
    expect(await style(page, '#c [data-part="filters"]', 'color')).toBe(muted);
    expect(await style(page, '#c [data-part="filterList"]', 'white-space')).toBe('nowrap');
    expect(await style(page, '#c [data-part="filterList"]', 'text-overflow')).toBe('ellipsis');
    const lineHeight = Number.parseFloat(
      await style(page, '#c [data-part="filterList"]', 'line-height'),
    );
    expect((await box(page, '#c [data-part="filterList"]')).height).toBeLessThanOrEqual(
      lineHeight + 1,
    );
    expect((await box(page, '#f [data-part="filterList"]')).height).toBeGreaterThan(lineHeight * 2);
    await page.close();
  });

  it('cuts only the scope text when compact, so the report link stays whole and its focus ring shows', async () => {
    const page = await open(
      wrap(
        frame({
          id: 'c',
          size: 'compact',
          scopeText:
            'acme.com · Last 28 days vs previous 28 days · Organic search only · Mobile and tablet ·',
        }),
        280,
      ),
    );
    const scope = '#c [data-part="scope"]';
    const link = '#c [data-part="reportLink"]';
    expect(await style(page, scope, 'overflow-x')).toBe('visible');
    expect(await style(page, '#c [data-part="scopeText"]', 'text-overflow')).toBe('ellipsis');
    await page.focus(link);
    const [s, l, frameBox] = [await box(page, scope), await box(page, link), await box(page, '#c')];
    // The whole link sits inside the scope line and the frame, uncut.
    expect(l.left).toBeGreaterThanOrEqual(s.left - 0.5);
    expect(l.right).toBeLessThanOrEqual(s.right + 0.5);
    expect(l.right).toBeLessThanOrEqual(frameBox.right);
    expect(
      await page.$eval(link, (el) => el.scrollWidth <= Math.ceil(el.getBoundingClientRect().width)),
    ).toBe(true);
    expect(await style(page, '#c [data-part="scopeText"]', 'white-space')).toBe('nowrap');
    await page.close();
  });

  it('separates filters with a dot that is never read', async () => {
    const page = await open(wrap(frame()));
    const after = await page.$eval('#w [data-part="filter"]:nth-child(2)', (el) =>
      getComputedStyle(el, '::before').getPropertyValue('content'),
    );
    expect(after).toContain('·');
    expect(after).toMatch(/\/\s*""/);
    const first = await page.$eval('#w [data-part="filter"]:first-child', (el) =>
      getComputedStyle(el, '::before').getPropertyValue('content'),
    );
    expect(first).toBe('none');
    await page.close();
  });

  it('dims the old content under a progress line while refreshing', async () => {
    const page = await open(
      wrap(
        frame({
          id: 'r',
          state: 'refreshing',
          status: '<span class="apui-loading" data-size="xs">Updating</span>',
        }),
      ) + wrap(frame({ id: 'ok' })),
    );
    expect(await style(page, '#r [data-part="body"]', 'opacity')).toBe('0.55');
    expect(await style(page, '#ok [data-part="body"]', 'opacity')).toBe('1');
    const line = await box(page, '#r [data-part="progress"]');
    expect(line.height).toBe(3);
    const body = await box(page, '#r [data-part="body"]');
    expect(line.top).toBeLessThan(body.top);
    expect(
      await page.$eval('#r [data-part="progress"]', (el) =>
        getComputedStyle(el, '::after').getPropertyValue('animation-name'),
      ),
    ).toBe('apui-widget-frame-progress');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(
      await page.$eval('#r [data-part="progress"]', (el) =>
        getComputedStyle(el, '::after').getPropertyValue('animation-name'),
      ),
    ).toBe('none');
    await page.close();
  });

  it('runs the progress line the other way in RTL', async () => {
    const page = await open(wrap(frame({ state: 'refreshing' })), 'data-theme="light" dir="rtl"');
    expect(
      await page.$eval('#w [data-part="progress"]', (el) =>
        getComputedStyle(el, '::after').getPropertyValue('animation-name'),
      ),
    ).toBe('apui-widget-frame-progress-rtl');
    await page.close();
  });

  it('waits 300ms before showing the loading state, so fast loads never flash', async () => {
    const page = await open(
      wrap(
        frame({
          state: 'loading',
          body: part(
            'state',
            '<span class="apui-skeleton" data-shape="text" aria-hidden="true"></span><span class="apui-sr-only">Loading</span>',
            'div',
            'data-state="loading"',
          ),
        }),
      ),
    );
    const state = '#w [data-part="state"]';
    expect(await style(page, state, 'animation-delay')).toBe('0.3s');
    expect(await style(page, state, 'animation-name')).toBe('apui-widget-frame-delay');
    expect(await style(page, state, 'visibility')).toBe('hidden');
    await page.waitForTimeout(400);
    expect(await style(page, state, 'visibility')).toBe('visible');
    expect(await style(page, state, 'align-items')).toBe('stretch');
    await page.close();
  });

  it('centres empty and error at widget scale, the error in the error text colour', async () => {
    const page = await open(
      wrap(
        frame({
          id: 'e',
          state: 'empty',
          body: part('state', 'No data for this period.', 'div', 'data-state="empty"'),
        }),
      ) +
        wrap(
          frame({
            id: 'x',
            size: 'compact',
            state: 'error',
            body: part('state', "Couldn't load top pages.", 'div', 'data-state="error"'),
          }),
        ),
    );
    expect(await style(page, '#e [data-part="state"]', 'text-align')).toBe('center');
    expect((await box(page, '#e [data-part="state"]')).height).toBeGreaterThanOrEqual(120);
    expect((await box(page, '#x [data-part="state"]')).height).toBeGreaterThanOrEqual(64);
    expect((await box(page, '#x [data-part="state"]')).height).toBeLessThan(120);
    expect(await style(page, '#x [data-part="state"]', 'color')).toBe(
      await resolved(page, '--apui-color-error-text'),
    );
    await page.close();
  });

  it('puts the actions at the inline end, mirrored in RTL', async () => {
    const ltr = await open(wrap(frame()));
    const rtl = await open(wrap(frame()), 'data-theme="light" dir="rtl"');
    const l = await box(ltr, '#w [data-part="actions"]');
    const lw = await box(ltr, '#w');
    const r = await box(rtl, '#w [data-part="actions"]');
    const rw = await box(rtl, '#w');
    expect(lw.right - l.right).toBeLessThan(40);
    expect(r.left - rw.left).toBeLessThan(40);
    await ltr.close();
    await rtl.close();
  });

  it('keeps an edge in forced colors', async () => {
    const page = await open(wrap(frame({ state: 'refreshing' })));
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#w', 'border-top-style')).toBe('solid');
    // Dimmed text would lose its forced contrast; the progress line carries the state instead.
    await page.waitForTimeout(400);
    expect(await style(page, '#w [data-part="body"]', 'opacity')).toBe('1');
    await page.close();
  });
});

const callout = ({
  id = 'sc',
  variant = 'ai',
  state = 'ready',
}: { id?: string; variant?: 'ai' | 'plain'; state?: 'ready' | 'writing' } = {}) => {
  const label =
    variant === 'ai'
      ? `<span class="apui-badge" data-variant="soft" data-color="secondary" data-size="sm" data-scope="summary-callout" data-part="aiLabel"><svg viewBox="0 0 24 24" aria-hidden="true"></svg>AI<span class="apui-sr-only">Written by AI</span></span>`
      : '';
  const content =
    state === 'writing'
      ? `<div data-scope="summary-callout" data-part="placeholder" aria-hidden="true"><span class="apui-skeleton" data-shape="text"></span><span class="apui-skeleton" data-shape="text"></span></div>`
      : `<p data-scope="summary-callout" data-part="text">Sessions are up <mark id="${id}-mark">10%</mark> on the previous 28 days, mostly from <mark>organic search</mark>.</p>`;
  const meta =
    state === 'writing'
      ? `<span class="apui-loading" data-size="xs" data-scope="summary-callout" data-part="status">Writing summary…</span>`
      : `<button type="button" class="apui-button" data-variant="ghost" data-color="primary" data-size="xs" data-scope="summary-callout" data-part="explainTrigger" aria-haspopup="dialog" aria-expanded="false">Explain</button><span data-scope="summary-callout" data-part="caption">Written by AI from this report's totals.</span>`;
  return `<div id="${id}" class="apui-summary-callout" data-variant="${variant}" data-state="${state}"${state === 'writing' ? ' aria-busy="true"' : ''}><div data-scope="summary-callout" data-part="body">${label}${content}</div><div data-scope="summary-callout" data-part="meta">${meta}</div></div>`;
};

describe('SummaryCallout', () => {
  it('leads with the AI label on the first line of the sentence', async () => {
    const page = await open(wrap(callout()));
    const badge = await box(page, '#sc [data-part="aiLabel"]');
    const text = await box(page, '#sc [data-part="text"]');
    expect(badge.right).toBeLessThanOrEqual(text.left);
    expect(Math.abs(badge.top - text.top)).toBeLessThan(8);
    expect(await style(page, '#sc [data-part="text"]', 'font-size')).toBe(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--apui-type-body-lg-font-size')
          .trim(),
      ),
    );
    await page.close();
  });

  it('marks figures in weight as well as tint, at 4.5:1 in every theme', async () => {
    for (const theme of ['light', 'dark', 'high-contrast']) {
      const page = await open(wrap(callout()), `data-theme="${theme}"`);
      const mark = '#sc-mark';
      expect(Number(await style(page, mark, 'font-weight'))).toBeGreaterThanOrEqual(600);
      const fg = await style(page, mark, 'color');
      const bg = await style(page, mark, 'background-color');
      expect(contrast(fg, bg), theme).toBeGreaterThanOrEqual(4.5);
      const text = await style(page, '#sc [data-part="text"]', 'color');
      const surface = await resolved(page, '--apui-surface-default');
      expect(contrast(text, surface), `${theme} text`).toBeGreaterThanOrEqual(4.5);
      const caption = await style(page, '#sc [data-part="caption"]', 'color');
      expect(contrast(caption, surface), `${theme} caption`).toBeGreaterThanOrEqual(4.5);
      await page.close();
    }
  });

  it('uses Mark and MarkText in forced colors', async () => {
    const page = await open(wrap(callout()));
    await page.emulateMedia({ forcedColors: 'active' });
    const [bg, mark] = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = 'Mark';
      document.body.append(probe);
      const m = getComputedStyle(probe).backgroundColor;
      return [getComputedStyle(document.querySelector('#sc-mark')!).backgroundColor, m];
    });
    expect(bg).toBe(mark);
    await page.close();
  });

  it('shows two skeleton lines and a status while writing', async () => {
    const page = await open(wrap(callout({ state: 'writing' })));
    expect(
      await page.$$eval('#sc [data-part="placeholder"] > .apui-skeleton', (s) => s.length),
    ).toBe(2);
    const [first, second] = await page.$$eval(
      '#sc [data-part="placeholder"] > .apui-skeleton',
      (s) => s.map((el) => el.getBoundingClientRect().width),
    );
    expect(second ?? Infinity).toBeLessThan(first ?? 0);
    expect(await page.$eval('#sc', (el) => el.getAttribute('aria-busy'))).toBe('true');
    expect(await style(page, '#sc [data-part="status"]', 'font-size')).toBe(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--apui-type-caption-font-size')
          .trim(),
      ),
    );
    await page.close();
  });

  it('lines the ghost Explain button up with the sentence, mirrored in RTL', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const page = await open(
        wrap(callout({ variant: 'plain' })),
        `data-theme="light" dir="${dir}"`,
      );
      const text = await box(page, '#sc [data-part="text"]');
      const button = await box(page, '#sc [data-part="explainTrigger"]');
      if (dir === 'ltr') expect(button.left).toBeLessThan(text.left);
      else expect(button.right).toBeGreaterThan(text.right);
      await page.close();
    }
  });
});
