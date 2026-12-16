/**
 * EventLog's controller (#180, D-079) in Chromium: rows rendered as text,
 * newest first, at most once per interval; server-rendered rows taken
 * over; hovering and focus hold rows back; the Pause button and Show, with
 * paused-change and focus kept off the page; window pushes, filtered by
 * id; destroy stops everything. The Alpine component attaches the same way.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

const require = createRequire(import.meta.url);

let browser: Browser;
let script: string;
let alpineScript: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const bundle = async (entry: string, globalName: string) =>
    (
      await build({
        entryPoints: [join(__dirname, entry)],
        bundle: true,
        format: 'iife',
        globalName,
        target: 'es2020',
        write: false,
      })
    ).outputFiles[0]!.text;
  script = await bundle('../src/widgets/event-log.ts', 'EventLog');
  alpineScript = await bundle('../src/alpine/event-log.ts', 'EventLogAlpine');
});

afterAll(async () => {
  await browser?.close();
});

const shell = (id = 'log', list = '', extra = '') => `
<div id="${id}" class="apui-event-log" data-scope="event-log" data-part="root" ${extra}>
  <div data-scope="event-log" data-part="toolbar">
    <p data-scope="event-log" data-part="status"></p>
    <button type="button" id="${id}-pause" data-scope="event-log" data-part="pauseTrigger">
      <span data-scope="event-log" data-part="pauseIcon" aria-hidden="true"></span>
      <span data-scope="event-log" data-part="resumeIcon" aria-hidden="true"></span>
      <span data-scope="event-log" data-part="pauseLabel">Pause updates</span>
    </button>
  </div>
  <button type="button" id="${id}-new" data-scope="event-log" data-part="newTrigger" hidden><span data-scope="event-log" data-part="newLabel"></span></button>
  <ol id="${id}-list" data-scope="event-log" data-part="list" aria-label="Recent events, newest first">${list}</ol>
  <p data-scope="event-log" data-part="empty">No events yet.</p>
</div>`;

async function open(body: string, setup: string): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(
    `<!doctype html><html><body>${body}<button id="outside">Outside</button><script>${script}</script><script>${setup}</script></body></html>`,
  );
  return { page, errors };
}

const T0 = Date.UTC(2026, 11, 14, 19, 46, 0);
const entry = (id: string, offset: number, over: Record<string, unknown> = {}) => ({
  id,
  time: T0 + offset,
  type: 'pageview',
  label: 'Page view',
  target: `/${id}`,
  meta: ['US', 'Desktop'],
  icon: 'eye',
  ...over,
});

const rows = (page: Page, id = 'log') =>
  page.$$eval(`#${id}-list > li`, (els) =>
    els.map((el) => el.querySelector('[data-part="target"]')?.textContent ?? ''),
  );
const text = (page: Page, selector: string) => page.$eval(selector, (el) => el.textContent);
const push = (page: Page, entries: unknown[]) =>
  page.evaluate(
    (list) => (window as unknown as { ctl: { push(e: unknown): void } }).ctl.push(list),
    entries,
  );

describe('attachEventLog', () => {
  it('renders the first rows at once, newest first, as text, and later ones at most once per interval', async () => {
    const { page, errors } = await open(
      shell(),
      `window.ctl = EventLog.attachEventLog(document.getElementById('log'), {
        interval: 1000, locale: 'en-US', timeZone: 'America/Chicago',
        entries: ${JSON.stringify([
          entry('a', 0),
          entry('b', 2000, { label: '<img src=x onerror="window.pwned=1">', target: '<b>x</b>' }),
        ])},
      });`,
    );
    expect(await rows(page)).toEqual(['<b>x</b>', '/a']);
    expect(await page.$$('#log-list img, #log-list b')).toHaveLength(0);
    expect(
      await page.evaluate(() => (window as unknown as { pwned?: number }).pwned),
    ).toBeUndefined();
    expect(await text(page, '#log-list > li:last-child [data-part="time"]')).toBe('1:46:00 PM');
    expect(
      await page.$eval('#log-list > li:last-child [data-part="time"]', (el) =>
        el.getAttribute('datetime'),
      ),
    ).toBe(new Date(T0).toISOString());
    expect(await text(page, '#log-list > li:last-child [data-part="meta"]')).toBe('US · Desktop');
    expect(
      await page.$eval('#log-list > li [data-part="icon"] svg', (el) =>
        el.getAttribute('aria-hidden'),
      ),
    ).toBe('true');
    // The first rows aren't flashed as new.
    expect(await page.$$('#log-list > li[data-new]')).toHaveLength(0);
    expect(await page.$eval('[data-part="empty"]', (el) => (el as HTMLElement).hidden)).toBe(true);

    // The first push after the opening rows still waits out the interval. A 1s interval
    // leaves room for a loaded machine: "not yet" is checked well inside it, and "now" waits.
    const first = (id: string) =>
      page.waitForFunction(
        (want) =>
          document.querySelector('#log-list > li [data-part="target"]')?.textContent === want,
        id,
        { timeout: 3000 },
      );
    await push(page, [entry('c', 3000)]);
    await page.waitForTimeout(100);
    expect(await rows(page)).toEqual(['<b>x</b>', '/a']);
    await first('/c');
    expect(await rows(page)).toEqual(['/c', '<b>x</b>', '/a']);
    expect(await page.$$('#log-list > li[data-new]')).toHaveLength(1);
    await push(page, [entry('d', 4000)]);
    await page.waitForTimeout(100);
    expect((await rows(page))[0]).toBe('/c');
    await first('/d');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('takes over server-rendered rows by data-id, and drops anything else in the list', async () => {
    const server = `<li data-scope="event-log" data-part="item" data-id="a" id="server-a"><span data-part="target">/a</span></li><li id="stray">stray</li>`;
    const { page } = await open(
      shell('log', server),
      `window.ctl = EventLog.attachEventLog(document.getElementById('log'), { entries: ${JSON.stringify([entry('a', 0)])} });`,
    );
    expect(await page.$('#server-a')).not.toBeNull();
    expect(await page.$('#stray')).toBeNull();
    expect(await rows(page)).toEqual(['/a']);
    await page.close();
  });

  it('keeps the server rows when it starts paused, and never groups the first batch', async () => {
    const first = Array.from({ length: 30 }, (_, i) =>
      entry(`s${i}`, i * 3000, { target: '/same' }),
    );
    const server = first
      .slice()
      .reverse()
      .map(
        (e) =>
          `<li data-scope="event-log" data-part="item" data-id="${e.id}"><span data-part="target">/same</span></li>`,
      )
      .join('');
    const { page } = await open(
      shell('log', server),
      `window.ctl = EventLog.attachEventLog(document.getElementById('log'), { paused: true, entries: ${JSON.stringify(first)} });`,
    );
    expect(await page.$$eval('#log-list > li', (els) => els.length)).toBe(30);
    expect(await page.$$eval('#log-list > li[data-kind="group"]', (els) => els.length)).toBe(0);
    expect(await text(page, '[data-part="status"]')).toBe('Paused');
    await page.close();
  });

  it('holds rows while the pointer is over the list, and shows the count', async () => {
    const { page } = await open(
      shell(),
      `window.ctl = EventLog.attachEventLog(document.getElementById('log'), { interval: 0, entries: ${JSON.stringify([entry('a', 0)])} });`,
    );
    await page.hover('#log-list > li');
    await push(page, [entry('b', 1000), entry('c', 2000)]);
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual(['/a']);
    expect(await page.$eval('#log', (el) => el.hasAttribute('data-paused'))).toBe(true);
    expect(await text(page, '[data-part="status"]')).toBe('Paused while you read · 2 new');
    expect(await page.$eval('#log-new', (el) => (el as HTMLElement).hidden)).toBe(false);
    expect(await text(page, '[data-part="newLabel"]')).toBe('2 new events · Show');
    await page.hover('#outside');
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual(['/c', '/b', '/a']);
    expect(await page.$eval('#log-new', (el) => (el as HTMLElement).hidden)).toBe(true);
    await page.close();
  });

  it('keeps holding while the pointer moves from the list onto "N new events", so it can be clicked', async () => {
    const { page } = await open(
      shell(),
      `window.ctl = EventLog.attachEventLog(document.getElementById('log'), { interval: 0, entries: ${JSON.stringify([entry('a', 0)])} });`,
    );
    await page.hover('#log-list > li');
    await push(page, [entry('b', 1000)]);
    await page.waitForTimeout(50);
    await page.hover('#log-new');
    await page.waitForTimeout(50);
    expect(await page.$eval('#log-new', (el) => (el as HTMLElement).hidden)).toBe(false);
    expect(await rows(page)).toEqual(['/a']);
    await page.click('#log-new');
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual(['/b', '/a']);
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part'))).toBe(
      'pauseTrigger',
    );
    await page.close();
  });

  it('holds rows while focus is in the list', async () => {
    const { page } = await open(
      shell('log', ''),
      `const ctl = window.ctl = EventLog.attachEventLog(document.getElementById('log'), { interval: 0 });
       document.getElementById('log-list').tabIndex = -1;`,
    );
    await page.focus('#log-list');
    await push(page, [entry('a', 0)]);
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual([]);
    await page.focus('#outside');
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual(['/a']);
    await page.close();
  });

  it('pauses and resumes with the button, firing paused-change, and Show hands focus to it', async () => {
    const { page } = await open(
      shell(),
      `window.changes = [];
       document.addEventListener('paused-change', (e) => window.changes.push(e.detail));
       window.ctl = EventLog.attachEventLog(document.getElementById('log'), { interval: 0 });`,
    );
    await page.click('#log-pause');
    expect(await text(page, '[data-part="pauseLabel"]')).toBe('Resume');
    expect(await page.$eval('#log-pause', (el) => el.hasAttribute('data-paused'))).toBe(true);
    await push(page, [entry('a', 0), entry('b', 10)]);
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual([]);
    expect(await text(page, '[data-part="status"]')).toBe('Paused · 2 new');
    await page.focus('#log-new');
    await page.keyboard.press('Enter');
    expect(await rows(page)).toEqual(['/b', '/a']);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('log-pause');
    expect(await text(page, '[data-part="pauseLabel"]')).toBe('Pause updates');
    expect(
      await page.evaluate(() => (window as unknown as { changes: boolean[] }).changes),
    ).toEqual([true, false]);
    await page.close();
  });

  it('takes window pushes for its id only, and stops on destroy', async () => {
    const { page } = await open(
      shell('one') + shell('two'),
      `window.one = EventLog.attachEventLog(document.getElementById('one'), { interval: 0 });
       window.two = EventLog.attachEventLog(document.getElementById('two'), { interval: 0 });`,
    );
    const fire = (detail: unknown) =>
      page.evaluate(
        (d) => window.dispatchEvent(new CustomEvent('event-log-push', { detail: d })),
        detail,
      );
    await fire({ id: 'two', entries: [entry('a', 0)] });
    await fire({ entries: 'not a list' });
    await page.waitForTimeout(50);
    expect(await rows(page, 'one')).toEqual([]);
    expect(await rows(page, 'two')).toEqual(['/a']);
    await page.evaluate(() => (window as unknown as { two: { destroy(): void } }).two.destroy());
    await fire({ id: 'two', entries: [entry('b', 10)] });
    await page.waitForTimeout(50);
    expect(await rows(page, 'two')).toEqual(['/a']);
    await page.close();
  });

  it('applies new strings without reattaching', async () => {
    const { page } = await open(
      shell(),
      `window.ctl = EventLog.attachEventLog(document.getElementById('log'), {});
       window.ctl.setOptions({ strings: { pause: 'Pausieren', waiting: 'Warten', label: 'Neueste zuerst' } });`,
    );
    expect(await text(page, '[data-part="pauseLabel"]')).toBe('Pausieren');
    expect(await text(page, '[data-part="status"]')).toBe('Warten');
    expect(await page.$eval('#log-list', (el) => el.getAttribute('aria-label'))).toBe(
      'Neueste zuerst',
    );
    await page.close();
  });
});

describe('apuiEventLog (Alpine)', () => {
  it('attaches, mirrors the user pause in paused, and takes pushes', async () => {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent(`<!doctype html><html><body>
${shell('log', '', `x-data="apuiEventLog({ interval: 0 })"`)}
<script>${alpineScript}</script>
<script>document.addEventListener('alpine:init', () => Alpine.data('apuiEventLog', EventLogAlpine.eventLogComponent));</script>
<script>${readFileSync(require.resolve('alpinejs/dist/cdn.min.js'), 'utf8')}</script>
</body></html>`);
    await page.waitForFunction(() => (window as unknown as { Alpine?: unknown }).Alpine);
    await page.waitForTimeout(50);
    const data = () =>
      page.evaluate(() => {
        const w = window as unknown as { Alpine: { $data(el: Element): { paused: boolean } } };
        return w.Alpine.$data(document.getElementById('log')!).paused;
      });
    await page.click('#log-pause');
    await page.waitForTimeout(20);
    expect(await data()).toBe(true);
    await page.evaluate(
      (list) => {
        const w = window as unknown as {
          Alpine: { $data(el: Element): { paused: boolean; push(e: unknown): void } };
        };
        const d = w.Alpine.$data(document.getElementById('log')!);
        d.push(list);
        d.paused = false;
      },
      [entry('a', 0)],
    );
    await page.waitForTimeout(50);
    expect(await rows(page)).toEqual(['/a']);
    expect(await text(page, '[data-part="pauseLabel"]')).toBe('Pause updates');
    expect(errors).toEqual([]);
    await page.close();
  });
});
