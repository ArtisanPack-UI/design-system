/**
 * EventLog and Timeline's grouped sessions (#180, D-079, D-080) in a real
 * browser (Chromium): the log's rows (columns, mono targets, the new-row
 * tint and its contrast in every theme, reduced motion, forced colors, the
 * narrow layout, RTL with paths kept left to right, one Pause icon at a
 * time); and the sessions variant (days, the device rail mirroring in RTL,
 * linked sessions dashed, contrast) while the other variants are unchanged.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { bundle } from '../build.mjs';

const eventLog = readFileSync(join(__dirname, '../src/components/event-log.css'), 'utf8');
const timeline = readFileSync(join(__dirname, '../src/components/timeline.css'), 'utf8');
const base = bundle();
// The bundle, plus EventLog's stylesheet in case index.css doesn't import it yet (timeline.css is already in it).
const apui = base.includes('apui-event-log') ? base : `${base}\n${eventLog}`;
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
  options: { reducedMotion?: 'reduce'; forcedColors?: 'active'; width?: number } = {},
): Promise<Page> {
  const page = await browser.newPage({
    viewport: { width: options.width ?? 900, height: 900 },
    reducedMotion: options.reducedMotion,
    forcedColors: options.forcedColors,
  });
  await page.setContent(
    `<!doctype html><html ${htmlAttributes}><head><style>${apui}</style></head><body style="margin: 0; padding: 16px; background: var(--apui-surface-default)">${body}</body></html>`,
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
    return { left: r.left, right: r.right, top: r.top, width: r.width };
  });

/** The background an element shows: its own, else the nearest ancestor's. */
const background = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      const bg = getComputedStyle(node).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg;
    }
    return 'rgb(255, 255, 255)';
  });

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

const el = (part: string, inner = '', tag = 'span', extra = '') =>
  `<${tag} data-scope="event-log" data-part="${part}" ${extra}>${inner}</${tag}>`;

const row = (id: string, target: string, extra = '') =>
  el(
    'item',
    el('time', '1:46:05 PM', 'time') +
      el('icon', '<svg viewBox="0 0 24 24"></svg>', 'span', 'aria-hidden="true"') +
      el('what', el('label', 'Page view', 'strong') + ' ' + el('target', target, 'bdi')) +
      el('meta', '<bdi>US</bdi> · <bdi>Desktop</bdi>'),
    'li',
    `id="${id}" data-id="${id}" data-kind="event" ${extra}`,
  );

const log = (rows: string, rootExtra = '', pauseExtra = '') => `
<div id="log" class="apui-event-log" data-scope="event-log" data-part="root" ${rootExtra}>
  ${el(
    'toolbar',
    el('status', 'About 24 events a minute', 'p') +
      el(
        'pauseTrigger',
        el('pauseIcon', '<svg viewBox="0 0 24 24"></svg>', 'span', 'id="pi" aria-hidden="true"') +
          el(
            'resumeIcon',
            '<svg viewBox="0 0 24 24"></svg>',
            'span',
            'id="ri" aria-hidden="true"',
          ) +
          el('pauseLabel', 'Pause updates'),
        'button',
        `type="button" class="apui-button" data-variant="outline" data-color="neutral" data-size="xs" ${pauseExtra}`,
      ),
    'div',
  )}
  ${el('newTrigger', el('newLabel', ''), 'button', 'type="button" id="new" hidden')}
  ${el('list', rows, 'ol', 'id="list" aria-label="Recent events, newest first"')}
  ${el('empty', 'No events yet.', 'p', 'id="empty" hidden')}
</div>`;

describe('EventLog', () => {
  it('lays a row out as time, icon, what and meta, with a mono target that stays left to right', async () => {
    const page = await open(log(row('a', '/docs/getting-started') + row('b', '/pricing')));
    const time = await box(page, '#a [data-part="time"]');
    const what = await box(page, '#a [data-part="what"]');
    const meta = await box(page, '#a [data-part="meta"]');
    expect(time.left).toBeLessThan(what.left);
    expect(what.right).toBeLessThanOrEqual(meta.left + 1);
    expect(await style(page, '#a [data-part="target"]', 'font-family')).toMatch(/mono/i);
    expect(await style(page, '#a [data-part="time"]', 'font-variant-numeric')).toBe('tabular-nums');
    expect(await style(page, '#b', 'border-top-style')).toBe('solid');
    expect(await style(page, '#a', 'border-top-style')).toBe('none');
    expect(await style(page, '#list', 'list-style-type')).toBe('none');
    await page.close();
  });

  it('mirrors in RTL, with the path still reading left to right', async () => {
    const page = await open(log(row('a', '/pricing')), 'data-theme="light" dir="rtl"');
    const time = await box(page, '#a [data-part="time"]');
    const meta = await box(page, '#a [data-part="meta"]');
    expect(time.left).toBeGreaterThan(meta.left);
    expect(await page.$eval('#a [data-part="target"]', (e) => getComputedStyle(e).direction)).toBe(
      'ltr',
    );
    await page.close();
  });

  it('shows one Pause icon at a time, by the button’s data-paused', async () => {
    let page = await open(log(''));
    expect(await style(page, '#pi', 'display')).not.toBe('none');
    expect(await style(page, '#ri', 'display')).toBe('none');
    await page.close();
    page = await open(log('', 'data-paused', 'data-paused'));
    expect(await style(page, '#pi', 'display')).toBe('none');
    expect(await style(page, '#ri', 'display')).not.toBe('none');
    expect(await style(page, '#new', 'display')).toBe('none');
    expect(await style(page, '#empty', 'display')).toBe('none');
    await page.close();
  });

  it.each(['light', 'dark', 'high-contrast'])(
    'keeps every row text at 4.5:1 on the surface and on a new row’s tint (%s)',
    async (theme) => {
      const page = await open(
        log(row('a', '/pricing', 'data-new') + row('b', '/')),
        `data-theme="${theme}"`,
      );
      for (const id of ['a', 'b']) {
        const bg = await background(page, `#${id}`);
        for (const partName of ['time', 'label', 'target', 'meta']) {
          const color = await style(page, `#${id} [data-part="${partName}"]`, 'color');
          expect(contrast(color, bg), `${theme} ${id} ${partName}`).toBeGreaterThanOrEqual(4.5);
        }
      }
      const status = await style(page, '[data-part="status"]', 'color');
      expect(
        contrast(status, await background(page, '[data-part="status"]')),
      ).toBeGreaterThanOrEqual(4.5);
      await page.close();
    },
  );

  it('fades the new-row tint, and ends it without a fade under reduced motion', async () => {
    let page = await open(log(row('a', '/pricing')));
    expect(await style(page, '#a', 'transition-duration')).toBe('1s');
    // The highlight's timing comes from the motion tokens, so presets can change it.
    expect(await style(page, '#a', 'transition-timing-function')).toBe(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--apui-motion-ease-exit')
          .trim(),
      ),
    );
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--apui-motion-duration-highlight', '400ms'),
    );
    expect(await style(page, '#a', 'transition-duration')).toBe('0.4s');
    await page.close();
    page = await open(log(row('a', '/pricing')), 'data-theme="light"', { reducedMotion: 'reduce' });
    expect(await style(page, '#a', 'transition-duration')).toBe('0s');
    await page.close();
  });

  it('draws the list focus ring from the ring tokens', async () => {
    const page = await open(
      `<style>:root { --apui-focus-ring-width: 3px; --apui-focus-ring-offset: 1px; }</style>${log(row('a', '/pricing'))}`,
    );
    await page.$eval('#list', (el) => el.setAttribute('tabindex', '0'));
    await page.focus('#list');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await style(page, '#list', 'outline-width')).toBe('3px');
    expect(await style(page, '#list', 'outline-offset')).toBe('1px');
    await page.close();
  });

  it('outlines a new row in forced colors', async () => {
    const page = await open(log(row('a', '/pricing', 'data-new')), 'data-theme="light"', {
      forcedColors: 'active',
    });
    expect(await style(page, '#a', 'outline-style')).toBe('solid');
    await page.close();
  });

  it('drops meta under the event when the log is narrow', async () => {
    const page = await open(`<div style="inline-size: 320px">${log(row('a', '/pricing'))}</div>`);
    const what = await box(page, '#a [data-part="what"]');
    const meta = await box(page, '#a [data-part="meta"]');
    expect(meta.top).toBeGreaterThan(what.top);
    await page.close();
  });
});

const t = (part: string, inner = '', tag = 'div', extra = '') =>
  `<${tag} data-scope="timeline" data-part="${part}" ${extra}>${inner}</${tag}>`;

const session = (id: string, linked = false) =>
  t(
    'session',
    t(
      'sessionHead',
      t('sessionTime', '1:40 – 1:52 PM', 'time') +
        (linked
          ? t(
              'linked',
              'Before sign-in · linked',
              'span',
              'class="apui-badge" data-variant="outline" data-color="neutral" data-size="sm"',
            )
          : ''),
    ) +
      t(
        'sessionMeta',
        t('metaItem', 'Source: Direct', 'li') +
          t('metaItem', 'Landing: <bdi>/pricing</bdi>', 'li', 'id="' + id + '-landing"'),
        'ul',
      ) +
      t(
        'eventList',
        t(
          'event',
          t('eventTime', '1:40 PM', 'time') +
            t('eventIcon', '', 'span', 'aria-hidden="true"') +
            t('eventTitle', 'Page view /pricing', 'span'),
          'li',
        ),
        'ol',
      ),
    'li',
    `id="${id}" ${linked ? 'data-linked' : ''}`,
  );

const sessions = `
<ol class="apui-timeline" data-variant="sessions" aria-label="Sessions">
  ${t(
    'day',
    t('dayHead', 'Monday, December 14, 2026', 'h3', 'id="head"') +
      t(
        'deviceList',
        t(
          'device',
          t('rail', '<svg viewBox="0 0 24 24"></svg>', 'span', 'id="rail" aria-hidden="true"') +
            t('deviceLabel', 'Desktop · Chrome · macOS', 'p', 'id="dl"') +
            t('sessionList', session('s1') + session('s2', true), 'ol', 'id="sl"'),
          'li',
          'id="device"',
        ),
        'ul',
      ),
    'li',
  )}
</ol>`;

describe('Timeline sessions', () => {
  it('puts the rail at the inline start and the sessions beside it, mirrored in RTL', async () => {
    let page = await open(sessions);
    expect((await box(page, '#rail')).left).toBeLessThan((await box(page, '#sl')).left);
    await page.close();
    page = await open(sessions, 'data-theme="light" dir="rtl"');
    expect((await box(page, '#rail')).left).toBeGreaterThan((await box(page, '#sl')).left);
    expect(await page.$eval('#s1-landing bdi', (e) => getComputedStyle(e).direction)).toBe('ltr');
    await page.close();
  });

  it('dashes a linked session, which also carries its label', async () => {
    const page = await open(sessions);
    expect(await style(page, '#s1', 'border-top-style')).toBe('solid');
    expect(await style(page, '#s2', 'border-top-style')).toBe('dashed');
    expect(await page.$eval('#s2 [data-part="linked"]', (e) => e.textContent)).toBe(
      'Before sign-in · linked',
    );
    expect(await style(page, '#sl', 'list-style-type')).toBe('none');
    await page.close();
  });

  it.each(['light', 'dark', 'high-contrast'])(
    'keeps the session text at 4.5:1 (%s)',
    async (theme) => {
      const page = await open(sessions, `data-theme="${theme}"`);
      for (const selector of [
        '#head',
        '#dl',
        '#s1 [data-part="sessionTime"]',
        '#s1 [data-part="metaItem"]',
        '#s1 [data-part="eventTime"]',
        '#s1 [data-part="eventTitle"]',
        '#s2 [data-part="sessionTime"]',
      ]) {
        const color = await style(page, selector, 'color');
        expect(
          contrast(color, await background(page, selector)),
          `${theme} ${selector}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
      await page.close();
    },
  );

  it('leaves icon and dot timelines as they were', async () => {
    const page = await open(
      `<ol class="apui-timeline" id="plain"><li data-scope="timeline" data-part="item" id="item"><span data-scope="timeline" data-part="marker"></span><div data-scope="timeline" data-part="head">Event</div></li></ol>`,
    );
    expect(await style(page, '#plain', 'row-gap')).toBe('normal');
    expect(await style(page, '#item', 'grid-template-columns')).toMatch(/^32px /);
    await page.close();
  });

  it('borders the rail and sessions in forced colors', async () => {
    const page = await open(sessions, 'data-theme="light"', { forcedColors: 'active' });
    expect(await style(page, '#rail', 'border-top-style')).toBe('solid');
    await page.close();
  });
});

it('keeps the timeline stylesheet in the bundle', () => {
  expect(base).toContain(timeline.match(/\[data-part='dayHead'\]/)?.[0] ?? 'missing');
});
