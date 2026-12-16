/**
 * GlobalBar's controller in Chromium, through its Alpine component and the
 * reference markup (#176, D-074): folding chips into "+N more" and back on
 * resize and change, Copy link and its fallback panel, focus after a chip
 * or every chip is removed, the ring on a new chip, the `announce` event,
 * and the narrow layout's sheet trigger.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

const require = createRequire(import.meta.url);
const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/filter-chip.css'),
  join(__dirname, '../../css/src/components/global-bar.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

let browser: Browser;
let script: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const result = await build({
    stdin: {
      contents: `import { globalBarComponent } from './src/alpine/global-bar';
document.addEventListener('alpine:init', () => window.Alpine.data('apuiGlobalBar', globalBarComponent));`,
      resolveDir: join(__dirname, '..'),
      loader: 'ts',
    },
    bundle: true,
    format: 'iife',
    target: 'es2020',
    write: false,
  });
  script = result.outputFiles[0]!.text;
});

afterAll(async () => {
  await browser?.close();
});

const FILTERS: [string, string, string][] = [
  ['country', 'Country', 'United States'],
  ['device', 'Device', 'Mobile'],
  ['source', 'Source', 'google.com'],
  ['page', 'Page', '/docs'],
  ['browser', 'Browser', 'Safari'],
  ['campaign', 'Campaign', 'spring-sale'],
  ['entry', 'Entry page', '/pricing'],
];

const chip = (key: string, dimension: string, value: string) => `
  <div class="apui-filter-chip" data-scope="filter-chip" data-part="root" data-active>
    <button type="button" data-scope="filter-chip" data-part="trigger" aria-haspopup="dialog" aria-expanded="false" data-active>
      <span data-scope="global-bar" data-part="filterDimension">${dimension}</span>
      <span data-scope="global-bar" data-part="filterOperator">is</span>
      <span data-scope="global-bar" data-part="filterValue">${value}</span>
    </button>
    <button type="button" id="clear-${key}" data-scope="filter-chip" data-part="clear" aria-label="Remove filter: ${dimension} is ${value}">×</button>
  </div>`;

function bar(
  filters = FILTERS,
  options = '{ copiedFor: 300, addedFor: 300 }',
  { portal = false, mode = '' } = {},
): string {
  const items = filters
    .map(
      ([key, dimension, value]) =>
        `<div data-scope="global-bar" data-part="filter" data-key="${key}" id="f-${key}">${chip(key, dimension, value)}</div>`,
    )
    .join('');
  const overflow = filters
    .map(
      ([key, dimension, value]) =>
        `<li data-scope="global-bar" data-part="overflowItem" data-key="${key}" id="o-${key}" hidden>${chip(`o-${key}`, dimension, value)}</li>`,
    )
    .join('');
  return `
  <div id="root" class="apui-global-bar" data-scope="global-bar" data-part="root" x-data="apuiGlobalBar(${options})">
    <section data-scope="global-bar" data-part="bar" aria-label="Report scope and filters">
      <div data-scope="global-bar" data-part="scope">
        <button type="button" id="site">acme.com</button>
        <span data-scope="global-bar" data-part="timeZone"><span data-scope="global-bar" data-part="timeZoneText">America/Chicago · UTC−06:00</span></span>
        <button type="button" id="copy" data-scope="global-bar" data-part="copyLink" aria-controls="panel" aria-expanded="false"><span data-scope="global-bar" data-part="copyLabel">Copy link</span></button>
        <div id="panel" data-scope="global-bar" data-part="linkPanel" data-state="closed" hidden>
          <input id="link" data-scope="global-bar" data-part="linkInput" readonly aria-label="Link to this view">
        </div>
      </div>
      <div data-scope="global-bar" data-part="filters" role="group" aria-label="Filters, ${filters.length} active">
        <span data-scope="global-bar" data-part="filtersLabel">Filters</span>
        <div id="list" data-scope="global-bar" data-part="filterList">
          ${items}
          <div id="more" data-scope="global-bar" data-part="more" hidden>
            <button type="button" id="more-trigger" data-scope="global-bar" data-part="moreTrigger"${portal ? ' aria-controls="more-panel"' : ''}><span data-scope="global-bar" data-part="moreLabel"></span></button>
          </div>
        </div>
        <button type="button" id="add" data-scope="global-bar" data-part="addFilter">Add filter</button>
        <button type="button" id="clear-all" data-scope="global-bar" data-part="clearAll">Clear all</button>
      </div>
      <button type="button" id="sheet" data-scope="global-bar" data-part="sheetTrigger">Filters (${filters.length})</button>
    </section>
    ${portal ? '' : `<ul data-scope="global-bar" data-part="overflowList">${overflow}</ul>`}
    ${mode}
  </div>
  ${portal ? `<div id="more-panel" class="apui-global-bar"><ul data-scope="global-bar" data-part="overflowList">${overflow}</ul></div>` : ''}`;
}

const modeStrip = (text: string) =>
  `<div id="mode" data-scope="global-bar" data-part="mode"><span data-scope="global-bar" data-part="modeText">${text}</span><button type="button" data-scope="global-bar" data-part="modeAction">Exclude bots</button></div>`;

/** Removes a filter the way a re-render would, a moment after its clear button is pressed. */
const PAGE_SCRIPT = `
window.announced = [];
window.linkCopies = [];
document.addEventListener('announce', (e) => window.announced.push(e.detail));
document.addEventListener('link-copy', (e) => window.linkCopies.push(e.detail));
document.addEventListener('click', (e) => {
  const clear = e.target.closest('[data-scope="filter-chip"][data-part="clear"]');
  if (clear) {
    const key = clear.closest('[data-key]').dataset.key;
    setTimeout(() => document.querySelectorAll('[data-key="' + key + '"]').forEach((el) => el.remove()), 20);
  }
  if (e.target.closest('#clear-all')) {
    setTimeout(() => document.querySelectorAll('[data-key]').forEach((el) => el.remove()), 20);
  }
});`;

async function open(
  body: string,
  width = 1100,
  dir = 'ltr',
  styles = css,
): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(`<!doctype html><html dir="${dir}" lang="en" data-theme="light"><head><style>${styles}</style></head><body style="margin: 0">
<div id="frame" style="inline-size: ${width}px">${body}</div>
<script>${PAGE_SCRIPT}</script>
<script>${script}</script>
<script>${readFileSync(require.resolve('alpinejs/dist/cdn.min.js'), 'utf8')}</script>
</body></html>`);
  await page.waitForFunction(() => (window as unknown as { Alpine?: unknown }).Alpine);
  await page.waitForTimeout(50);
  return { page, errors };
}

const folded = (page: Page) =>
  page.$$eval('#list > [data-part="filter"][data-overflow]', (els) =>
    els.map((el) => el.dataset.key),
  );
const inOverflow = (page: Page) =>
  page.$$eval('[data-part="overflowItem"][data-overflow]', (els) =>
    els.map((el) => el.dataset.key),
  );
const tops = (page: Page) =>
  page.$$eval('#list > [data-part="filter"]:not([data-overflow]), #more[data-count]', (els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().top)),
  );
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id ?? null);

describe('GlobalBar', () => {
  it('keeps every chip in the row when they fit, with no more chip', async () => {
    const { page, errors } = await open(bar(FILTERS.slice(0, 2)));
    expect(await folded(page)).toEqual([]);
    expect(await page.$eval('#more', (el) => el.hasAttribute('data-count'))).toBe(false);
    expect(await page.$eval('#more', (el) => getComputedStyle(el).display)).toBe('none');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('folds the chips that would wrap into "+N more", on one row, and lists them in its popover', async () => {
    const { page } = await open(bar(), 760);
    const hidden = await folded(page);
    expect(hidden.length).toBeGreaterThan(0);
    // The folded chips are the last ones, in order.
    expect(hidden).toEqual(FILTERS.slice(FILTERS.length - hidden.length).map(([key]) => key));
    expect(await inOverflow(page)).toEqual(hidden);
    expect(new Set(await tops(page)).size).toBe(1);
    expect(await page.$eval('#more', (el) => el.getAttribute('data-count'))).toBe(
      String(hidden.length),
    );
    expect(await page.textContent('#more-trigger')).toBe(`+${hidden.length} more`);
    expect(await page.getAttribute('#more-trigger', 'aria-label')).toBe(
      hidden.length === 1 ? 'Show 1 more filter' : `Show ${hidden.length} more filters`,
    );
    await page.close();
  });

  it('carries the fold in `hidden`: folded row chips, unfolded overflow items, an empty more chip (D-012)', async () => {
    const { page } = await open(bar(), 760);
    const hidden = await folded(page);
    expect(hidden.length).toBeGreaterThan(0);
    const state = () =>
      page.evaluate(() => ({
        row: Array.from(document.querySelectorAll<HTMLElement>('#list > [data-part="filter"]'))
          .filter((el) => el.hidden)
          .map((el) => el.dataset.key),
        overflow: Array.from(document.querySelectorAll<HTMLElement>('[data-part="overflowItem"]'))
          .filter((el) => !el.hidden)
          .map((el) => el.dataset.key),
        more: (document.getElementById('more') as HTMLElement).hidden,
      }));
    expect(await state()).toEqual({ row: hidden, overflow: hidden, more: false });
    await page.$eval('#frame', (el) => (el.style.inlineSize = '1600px'));
    await page.waitForTimeout(100);
    expect(await state()).toEqual({ row: [], overflow: [], more: true });
    await page.close();
  });

  it('folds nothing in headless mode, where the list is not a row, and keeps the more chip hidden', async () => {
    const tokens = readFileSync(join(__dirname, '../../tokens/generated/tokens.css'), 'utf8');
    const { page, errors } = await open(bar(), 760, 'ltr', tokens);
    expect(await folded(page)).toEqual([]);
    expect(await page.$eval('#more', (el) => (el as HTMLElement).hidden)).toBe(true);
    expect(await page.$eval('#more', (el) => getComputedStyle(el).display)).toBe('none');
    expect(await page.$eval('#panel', (el) => getComputedStyle(el).display)).toBe('none');
    expect(
      await page.$$eval('[data-part="overflowItem"]', (els) =>
        els.every((el) => getComputedStyle(el).display === 'none'),
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('names the more chip in the singular when one chip folds', async () => {
    const { page } = await open(bar(), 1600);
    let width = 1600;
    while ((await folded(page)).length !== 1 && width > 400) {
      width -= 10;
      await page.$eval('#frame', (el, w) => (el.style.inlineSize = `${w}px`), width);
      await page.waitForTimeout(30);
    }
    expect(await folded(page)).toHaveLength(1);
    expect(await page.getAttribute('#more-trigger', 'aria-label')).toBe('Show 1 more filter');
    expect(await page.textContent('#more-trigger')).toBe('+1 more');
    await page.close();
  });

  it('folds again when the bar resizes or a chip goes', async () => {
    const { page } = await open(bar(), 760);
    const before = (await folded(page)).length;
    await page.$eval('#frame', (el) => (el.style.inlineSize = '1600px'));
    await page.waitForTimeout(100);
    expect(await folded(page)).toEqual([]);
    await page.$eval('#frame', (el) => (el.style.inlineSize = '680px'));
    await page.waitForTimeout(100);
    expect((await folded(page)).length).toBeGreaterThan(before);
    expect(new Set(await tops(page)).size).toBe(1);
    await page.close();
  });

  it('works the same in RTL', async () => {
    const { page } = await open(bar(), 760, 'rtl');
    expect((await folded(page)).length).toBeGreaterThan(0);
    expect(new Set(await tops(page)).size).toBe(1);
    await page.close();
  });

  it('moves focus to the next chip after a removal, then the previous, then Add filter', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 2)));
    await page.focus('#clear-country');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    expect(
      await page.evaluate(() =>
        document.activeElement?.closest('[data-key]')?.getAttribute('data-key'),
      ),
    ).toBe('device');
    await page.focus('#clear-device');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    expect(await focused(page)).toBe('add');
    await page.close();
  });

  it('still moves focus when the page removes the chip and calls update() in the same task', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 2)));
    // A React re-render: the handler at the container (above the bar) removes the chip, then an effect calls update().
    await page.evaluate(() => {
      document.getElementById('frame')!.addEventListener('click', (event) => {
        if (!(event.target as Element).closest('#clear-country')) return;
        document.querySelectorAll('[data-key="country"]').forEach((el) => el.remove());
        (
          window as unknown as {
            Alpine: { $data(el: Element): Record<string, (...a: unknown[]) => void> };
          }
        ).Alpine.$data(document.getElementById('root')!).update!();
      });
    });
    await page.focus('#clear-country');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    expect(
      await page.evaluate(() =>
        document.activeElement?.closest('[data-key]')?.getAttribute('data-key'),
      ),
    ).toBe('device');
    await page.close();
  });

  it('moves focus to the previous chip when the last one goes', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 2)));
    await page.click('#clear-device');
    await page.waitForTimeout(100);
    expect(
      await page.evaluate(() =>
        document.activeElement?.closest('[data-key]')?.getAttribute('data-key'),
      ),
    ).toBe('country');
    await page.close();
  });

  it('moves focus to Add filter after Clear all', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 3)));
    await page.click('#clear-all');
    await page.waitForTimeout(100);
    expect(await focused(page)).toBe('add');
    await page.close();
  });

  it('copies the link, reads Copied for a moment and announces it', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 1)));
    await page.evaluate(() => {
      (window as unknown as { copied: string[] }).copied = [];
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) =>
            (window as unknown as { copied: string[] }).copied.push(text),
        },
      });
    });
    await page.click('#copy');
    await page.waitForTimeout(30);
    expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([
      'about:blank',
    ]);
    expect(await page.textContent('#copy')).toBe('Copied');
    expect(
      await page.evaluate(() => (window as unknown as { linkCopies: unknown[] }).linkCopies),
    ).toEqual([{ url: 'about:blank', copied: true }]);
    expect(await page.$eval('#copy', (el) => el.hasAttribute('data-copied'))).toBe(true);
    expect(
      await page.evaluate(() => (window as unknown as { announced: unknown[] }).announced),
    ).toEqual([{ message: 'Link to this view copied', politeness: 'polite' }]);
    await page.waitForTimeout(400);
    expect(await page.textContent('#copy')).toBe('Copy link');
    expect(await page.$eval('#copy', (el) => el.hasAttribute('data-copied'))).toBe(false);
    await page.close();
  });

  it('opens the link panel with the URL selected when the clipboard fails, and Escape closes it', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 1)));
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('denied')) },
      });
    });
    expect(await page.$eval('#panel', (el) => getComputedStyle(el).display)).toBe('none');
    await page.click('#copy');
    await page.waitForTimeout(30);
    expect(await page.getAttribute('#panel', 'data-state')).toBe('open');
    expect(
      await page.evaluate(() => (window as unknown as { linkCopies: unknown[] }).linkCopies),
    ).toEqual([{ url: 'about:blank', copied: false }]);
    expect(await page.getAttribute('#copy', 'aria-expanded')).toBe('true');
    expect(await focused(page)).toBe('link');
    expect(
      await page.$eval('#link', (el) => {
        const input = el as HTMLInputElement;
        return [input.value, input.selectionStart, input.selectionEnd];
      }),
    ).toEqual(['about:blank', 0, 'about:blank'.length]);
    expect(await page.$eval('#panel', (el) => (el as HTMLElement).hidden)).toBe(false);
    await page.keyboard.press('Escape');
    expect(await page.getAttribute('#panel', 'data-state')).toBe('closed');
    expect(await page.$eval('#panel', (el) => (el as HTMLElement).hidden)).toBe(true);
    expect(await focused(page)).toBe('copy');
    await page.close();
  });

  it('rings and focuses a chip that was just added, and announces through the event', async () => {
    const { page } = await open(bar(FILTERS.slice(0, 2)));
    await page.evaluate(() => {
      const data = (
        window as unknown as {
          Alpine: { $data(el: Element): Record<string, (...a: unknown[]) => void> };
        }
      ).Alpine.$data(document.getElementById('root')!);
      data.markAdded!('device');
      data.announce!('Filter added: Device is Mobile. Report updating.');
    });
    expect(await page.$eval('#f-device', (el) => el.hasAttribute('data-added'))).toBe(true);
    expect(await page.$eval('#f-device', (el) => getComputedStyle(el).outlineStyle)).toBe('solid');
    expect(await page.evaluate(() => document.activeElement?.closest('[data-key]')?.id)).toBe(
      'f-device',
    );
    expect(
      await page.evaluate(() => (window as unknown as { announced: unknown[] }).announced),
    ).toEqual([
      { message: 'Filter added: Device is Mobile. Report updating.', politeness: 'polite' },
    ]);
    await page.waitForTimeout(400);
    expect(await page.$eval('#f-device', (el) => el.hasAttribute('data-added'))).toBe(false);
    await page.close();
  });

  it('collapses into the sheet trigger on a narrow bar, keeping Copy link named', async () => {
    const { page } = await open(bar(), 420);
    expect(await page.$eval('[data-part="filters"]', (el) => getComputedStyle(el).display)).toBe(
      'none',
    );
    expect(await page.$eval('#sheet', (el) => getComputedStyle(el).display)).not.toBe('none');
    expect(await page.$eval('[data-part="timeZone"]', (el) => getComputedStyle(el).display)).toBe(
      'none',
    );
    expect(await page.$eval('#copy', (el) => (el as HTMLElement).innerText.trim())).toBe(
      'Copy link',
    );
    // Nothing is folded while the list isn't shown.
    expect(await folded(page)).toEqual([]);
    await page.close();
  });

  it('keeps focus on the page when the last folded chip is removed from the popover', async () => {
    const { page } = await open(bar(), 760);
    let hidden = await folded(page);
    expect(hidden.length).toBeGreaterThan(0);
    while (hidden.length) {
      await page.focus(`#clear-o-${hidden[hidden.length - 1]}`);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
      const target = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return el && el !== document.body && el.getClientRects().length > 0
          ? el.id || el.tagName
          : null;
      });
      expect(target).not.toBeNull();
      hidden = await folded(page);
    }
    expect(await page.$eval('#more', (el) => el.hasAttribute('data-count'))).toBe(false);
    await page.close();
  });

  it('focuses the more chip when markAdded names a chip that folds', async () => {
    const { page } = await open(bar(), 760);
    await page.evaluate(
      (html) => {
        const list = document.getElementById('list')!;
        const item = document.createElement('div');
        item.dataset.scope = 'global-bar';
        item.dataset.part = 'filter';
        item.dataset.key = 'goal';
        item.id = 'f-goal';
        item.innerHTML = html;
        list.insertBefore(item, document.getElementById('more'));
        (
          window as unknown as {
            Alpine: { $data(el: Element): Record<string, (...a: unknown[]) => void> };
          }
        ).Alpine.$data(document.getElementById('root')!).markAdded!('goal');
      },
      chip('goal', 'Goal', 'Signup'),
    );
    expect(await folded(page)).toContain('goal');
    expect(await focused(page)).toBe('more-trigger');
    await page.waitForTimeout(100);
    expect(await focused(page)).toBe('more-trigger');
    await page.close();
  });

  it('hands focus to the more chip when a resize folds the focused chip', async () => {
    const { page } = await open(bar(), 1600);
    expect(await folded(page)).toEqual([]);
    await page.focus('#f-entry [data-part="trigger"]');
    await page.$eval('#frame', (el) => (el.style.inlineSize = '680px'));
    await page.waitForTimeout(100);
    expect(await folded(page)).toContain('entry');
    expect(await focused(page)).toBe('more-trigger');
    await page.close();
  });

  it('marks and listens to a teleported more popover through aria-controls', async () => {
    const { page, errors } = await open(bar(FILTERS, undefined, { portal: true }), 760);
    const hidden = await folded(page);
    expect(hidden.length).toBeGreaterThan(0);
    expect(await inOverflow(page)).toEqual(hidden);
    const last = hidden[hidden.length - 1]!;
    await page.focus(`#clear-o-${last}`);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    const after = await folded(page);
    expect(after).not.toContain(last);
    expect(await inOverflow(page)).toEqual(after);
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('announces the mode strip when it appears or changes, not the one the page loads with', async () => {
    const { page } = await open(
      bar(FILTERS.slice(0, 1), undefined, {
        mode: modeStrip('Bots included. 9,870 bot sessions.'),
      }),
    );
    const announced = () =>
      page.evaluate(() =>
        (window as unknown as { announced: { message: string }[] }).announced.map((a) => a.message),
      );
    expect(await announced()).toEqual([]);
    await page.$eval(
      '#mode [data-part="modeText"]',
      (el) => (el.textContent = 'Only bots. 9,870 bot sessions.'),
    );
    await page.waitForTimeout(100);
    expect(await announced()).toEqual(['Only bots. 9,870 bot sessions.']);
    await page.$eval('#mode', (el) => el.remove());
    await page.waitForTimeout(100);
    expect(await announced()).toEqual(['Only bots. 9,870 bot sessions.']);
    await page.$eval(
      '#root',
      (root, html) => root.insertAdjacentHTML('beforeend', html),
      modeStrip('Bots included.'),
    );
    await page.waitForTimeout(100);
    expect(await announced()).toEqual(['Only bots. 9,870 bot sessions.', 'Bots included.']);
    expect(await page.getAttribute('#mode', 'role')).toBeNull();
    await page.close();
  });
});
