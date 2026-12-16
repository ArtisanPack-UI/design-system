/**
 * FilterChip (#154): the value summary and clear label, then the chip
 * through the Alpine component and the React and Vue hooks: Popover's
 * trigger in the chip's scope, the panel named by the chip's label, and a
 * clear button that tells the page and returns focus to the trigger.
 */
import { join } from 'node:path';

import { build } from 'esbuild';
import type { Page } from 'playwright';

import {
  FILTER_CHIP_STRINGS,
  filterChipClearLabel,
  filterChipFormat,
  filterChipStrings,
  filterChipParts,
  filterChipSummary,
  filterChipValues,
} from '../src/widgets/filter-chip';
import { close, data, launch, morph, open, settle } from './browser';

afterAll(close);

describe('filterChipValues', () => {
  it('cleans a value into a list of strings', () => {
    expect(filterChipValues(undefined)).toEqual([]);
    expect(filterChipValues(null)).toEqual([]);
    expect(filterChipValues('')).toEqual([]);
    expect(filterChipValues('  Bug ')).toEqual(['Bug']);
    expect(filterChipValues(3)).toEqual(['3']);
    expect(filterChipValues(['Bug', ' ', 'Docs', 0])).toEqual(['Bug', 'Docs', '0']);
    expect(filterChipValues([{} as never, 'Bug'])).toEqual(['Bug']);
  });
});

describe('filterChipSummary', () => {
  it('is inactive with no value and active with one', () => {
    expect(filterChipSummary([])).toEqual({
      active: false,
      values: [],
      text: '',
      more: 0,
      moreText: '',
      moreAccessible: '',
    });
    expect(filterChipSummary('Bug')).toMatchObject({ active: true, text: 'Bug', more: 0 });
  });

  it('spells out two values and counts the rest, for the eye and the ear', () => {
    expect(filterChipSummary(['Bug', 'Docs', 'Feature', 'Chore'])).toMatchObject({
      text: 'Bug, Docs',
      more: 2,
      moreText: '+2',
      moreAccessible: 'and 2 more',
    });
  });

  it('takes maxValues, never below one', () => {
    expect(filterChipSummary(['a', 'b', 'c'], { maxValues: 3 }).more).toBe(0);
    expect(filterChipSummary(['a', 'b', 'c'], { maxValues: 0 })).toMatchObject({
      text: 'a',
      more: 2,
    });
    expect(filterChipSummary(['a', 'b'], { maxValues: Number.NaN }).text).toBe('a');
  });

  it('lets active override the value', () => {
    expect(filterChipSummary([], { active: true }).active).toBe(true);
    expect(filterChipSummary(['Bug'], { active: false }).active).toBe(false);
    expect(filterChipSummary(['Bug'], { active: null }).active).toBe(true);
  });

  it('translates through strings', () => {
    expect(
      filterChipSummary(['a', 'b', 'c'], {
        maxValues: 1,
        strings: { join: ' · ', more: '(+{count})', moreAccessible: 'y {count} más' },
      }),
    ).toMatchObject({ text: 'a', moreText: '(+2)', moreAccessible: 'y 2 más' });
    expect(filterChipSummary(['a', 'b'], { strings: { join: ' · ' } }).text).toBe('a · b');
  });
});

describe('strings', () => {
  it('names the clear button after the filter', () => {
    expect(filterChipClearLabel(' Label ')).toBe('Clear Label filter');
    expect(filterChipClearLabel('Etiqueta', { clear: 'Quitar filtro {label}' })).toBe(
      'Quitar filtro Etiqueta',
    );
  });

  it('keeps defaults for missing or non-string strings and leaves unknown placeholders', () => {
    expect(filterChipStrings({ more: undefined, clear: 3 as never })).toEqual(FILTER_CHIP_STRINGS);
    expect(filterChipFormat('{label} {other}', { label: 'A' })).toBe('A {other}');
    expect(filterChipFormat('{constructor} {toString}', {})).toBe('{constructor} {toString}');
  });
});

describe('filterChipParts', () => {
  const api = {
    getTriggerProps: () => ({
      id: 'p-trigger',
      'data-scope': 'popover',
      'data-part': 'trigger',
      'aria-haspopup': 'dialog',
    }),
    getContentProps: () => ({ id: 'p-content', 'data-scope': 'popover', role: 'dialog' }),
  };

  it('puts the trigger in the chip scope and names the panel by the label', () => {
    const parts = filterChipParts(api, 'l1', { label: 'Label', value: ['Bug'] });
    expect(parts.getTriggerProps()).toMatchObject({
      'data-scope': 'filter-chip',
      'data-part': 'trigger',
      'data-active': '',
      'aria-haspopup': 'dialog',
    });
    expect(parts.getRootProps()).toMatchObject({ 'data-part': 'root', 'data-active': '' });
    expect(parts.getLabelProps()).toEqual({
      id: 'l1',
      'data-scope': 'filter-chip',
      'data-part': 'label',
    });
    expect(parts.getContentProps()['aria-labelledby']).toBe('l1');
    expect(parts.showClear).toBe(true);
  });

  it('keeps a title the panel already has, and hides clear when inactive or not clearable', () => {
    const titled = {
      ...api,
      getContentProps: () => ({ id: 'p-content', 'aria-labelledby': 'p-title' }),
    };
    expect(filterChipParts(titled, 'l1', { label: 'L' }).getContentProps()['aria-labelledby']).toBe(
      'p-title',
    );
    const inactive = filterChipParts(api, 'l1', { label: 'L' });
    expect(inactive.showClear).toBe(false);
    expect(inactive.getTriggerProps()['data-active']).toBeUndefined();
    expect(filterChipParts(api, 'l1', { label: 'L', value: 'x', clearable: false }).showClear).toBe(
      false,
    );
  });
});

// ---------------------------------------------------------------------------
// Alpine

const chipMarkup = (values: string[] = ['Bug', 'Docs', 'Feature']) => `
<div style="padding: 160px">
  <div id="chip" class="apui-filter-chip" data-scope="filter-chip" data-part="root"
       ${values.length ? 'data-active' : ''} x-data="apuiFilterChip()">
    <button id="c-trigger" type="button" x-apui:trigger>
      <span id="c-label" data-scope="filter-chip" data-part="label">Label</span>
      ${values.length ? '<span data-scope="filter-chip" data-part="separator">:</span>' : ''}
      ${values.length ? `<span id="c-value" data-scope="filter-chip" data-part="value">${values.slice(0, 2).join(', ')}</span>` : ''}
    </button>
    ${values.length ? '<button id="c-clear" type="button" aria-label="Clear Label filter" x-apui:clear></button>' : ''}
    <template x-teleport="body">
      <div id="c-positioner" x-apui:positioner>
        <div id="c-content" class="apui-popover" x-apui:content>
          <label><input id="bug" type="checkbox" checked /> Bug</label>
        </div>
      </div>
    </template>
  </div>
  <button id="outside">Outside</button>
</div>`;

const attr = (page: Page, selector: string, name: string) =>
  page.$eval(selector, (el, n) => el.getAttribute(n), name);
const shown = (page: Page, id: string) => page.$eval(`#${id}`, (el) => !el.hasAttribute('hidden'));
const focusedId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '');

describe('filter chip (Alpine)', () => {
  it("binds Popover's trigger in the chip's scope and names the panel by the label", async () => {
    const { page, errors } = await open(chipMarkup());
    expect(await attr(page, '#c-trigger', 'data-scope')).toBe('filter-chip');
    expect(await attr(page, '#c-trigger', 'data-part')).toBe('trigger');
    expect(await attr(page, '#c-trigger', 'aria-haspopup')).toBe('dialog');
    expect(await attr(page, '#c-trigger', 'aria-expanded')).toBe('false');
    expect(await attr(page, '#c-trigger', 'aria-controls')).toBe('c-content');
    expect(await attr(page, '#c-clear', 'data-scope')).toBe('filter-chip');
    expect(await attr(page, '#c-clear', 'data-part')).toBe('clear');
    expect(await attr(page, '#c-content', 'data-scope')).toBe('popover');
    expect(await attr(page, '#c-content', 'aria-labelledby')).toBe('c-label');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('opens the panel, moves focus in, and returns it on Escape', async () => {
    const { page } = await open(chipMarkup());
    await page.click('#c-trigger');
    await settle(page);
    await settle(page);
    expect(await shown(page, 'c-content')).toBe(true);
    expect(await attr(page, '#c-trigger', 'aria-expanded')).toBe('true');
    expect(await attr(page, '#c-trigger', 'data-state')).toBe('open');
    expect(await focusedId(page)).toBe('bug');
    expect(await data(page, '#chip', 'open')).toBe(true);
    await page.keyboard.press('Escape');
    await settle(page);
    await settle(page);
    expect(await shown(page, 'c-content')).toBe(false);
    expect(await focusedId(page)).toBe('c-trigger');
    await page.close();
  });

  it('dispatches clear and keeps focus on the trigger through the re-render', async () => {
    const { page, errors } = await open(chipMarkup());
    await page.evaluate(() => {
      const w = window as unknown as { cleared: number; detail: unknown };
      w.cleared = 0;
      document.body.addEventListener('clear', (event) => {
        w.cleared += 1;
        w.detail = (event as CustomEvent).detail;
      });
    });
    await page.focus('#c-clear');
    await page.keyboard.press('Enter');
    await settle(page);
    expect(await page.evaluate(() => (window as unknown as { cleared: number }).cleared)).toBe(1);
    expect(await page.evaluate(() => (window as unknown as { detail: unknown }).detail)).toEqual({
      label: 'Label',
    });
    expect(await focusedId(page)).toBe('c-trigger');
    // The server re-renders the chip without a value, as Livewire would.
    const markup = chipMarkup([]);
    const html = markup.slice(
      markup.indexOf('<div id="chip"'),
      markup.indexOf('<button id="outside"'),
    );
    await morph(page, '#chip', html);
    expect(await page.$('#c-clear')).toBeNull();
    expect(await focusedId(page)).toBe('c-trigger');
    expect(await attr(page, '#c-trigger', 'data-scope')).toBe('filter-chip');
    expect(errors).toEqual([]);
    await page.close();
  });
});

// ---------------------------------------------------------------------------
// React and Vue

type Stack = 'react' | 'vue';
const scripts = new Map<Stack, string>();

async function fixture(stack: Stack): Promise<string> {
  const cached = scripts.get(stack);
  if (cached) return cached;
  const result = await build({
    entryPoints: [
      join(__dirname, `fixtures/filter-chip-${stack}.${stack === 'react' ? 'tsx' : 'ts'}`),
    ],
    bundle: true,
    format: 'iife',
    target: 'es2020',
    jsx: 'automatic',
    write: false,
    define: {
      'process.env.NODE_ENV': '"development"',
      __VUE_OPTIONS_API__: 'false',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  });
  scripts.set(stack, result.outputFiles[0]!.text);
  return scripts.get(stack)!;
}

async function mountStack(stack: Stack, values: string[], extra: object = {}) {
  const page = await (await launch()).newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
  });
  await page.setContent(
    `<!doctype html><html><head><style>[hidden]{display:none!important}</style></head><body><div id="root"></div><script>${await fixture(stack)}</script></body></html>`,
  );
  await page.evaluate(
    (v) =>
      (
        window as unknown as { filterChipFixture: { mount(o: object): void } }
      ).filterChipFixture.mount(v),
    { values, ...extra },
  );
  await settle(page);
  return { page, errors };
}

describe.each(['react', 'vue'] as const)('filter chip (%s)', (stack) => {
  it('renders the same scopes and ARIA as Alpine, with the summary', async () => {
    const { page, errors } = await mountStack(stack, ['Bug', 'Docs', 'Feature']);
    expect(await attr(page, '#c-trigger', 'data-scope')).toBe('filter-chip');
    expect(await attr(page, '#c-trigger', 'aria-haspopup')).toBe('dialog');
    expect(await attr(page, '#c-trigger', 'data-active')).toBe('');
    expect(await attr(page, '#chip', 'data-active')).toBe('');
    const labelId = await page.$eval('[data-part="label"]', (el) => el.id);
    expect(labelId).not.toBe('');
    expect(await attr(page, '#c-content', 'aria-labelledby')).toBe(labelId);
    expect(await page.textContent('#value')).toBe('Bug, Docs');
    expect(await page.textContent('#more')).toBe('+1');
    expect(await attr(page, '#clear', 'aria-label')).toBe('Clear Label filter');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('opens on the trigger', async () => {
    const { page } = await mountStack(stack, []);
    expect(await page.$('#clear')).toBeNull();
    await page.click('#c-trigger');
    await settle(page);
    await settle(page);
    expect(await shown(page, 'c-content')).toBe(true);
    expect(await focusedId(page)).toBe('bug');
    await page.close();
  });

  it('clears through onClear and focuses the trigger', async () => {
    const { page, errors } = await mountStack(stack, ['Bug']);
    await page.focus('#clear');
    await page.keyboard.press('Enter');
    await settle(page);
    const events = await page.evaluate(
      () =>
        (window as unknown as { filterChipFixture: { events: unknown[] } }).filterChipFixture
          .events,
    );
    expect(events).toEqual([['clear', null]]);
    expect(await page.$('#clear')).toBeNull();
    expect(await attr(page, '#c-trigger', 'data-active')).toBe(null);
    expect(await focusedId(page)).toBe('c-trigger');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('disables the trigger and the clear button and writes size and disabled on the root', async () => {
    const { page, errors } = await mountStack(stack, ['Bug'], { disabled: true, size: 'sm' });
    expect(await attr(page, '#chip', 'data-disabled')).toBe('');
    expect(await attr(page, '#chip', 'data-size')).toBe('sm');
    expect(await page.$eval('#c-trigger', (el) => (el as HTMLButtonElement).disabled)).toBe(true);
    expect(await page.$eval('#clear', (el) => (el as HTMLButtonElement).disabled)).toBe(true);
    await page.click('#c-trigger', { force: true });
    await page.click('#clear', { force: true });
    await settle(page);
    expect(await shown(page, 'c-content')).toBe(false);
    const events = await page.evaluate(
      () =>
        (window as unknown as { filterChipFixture: { events: unknown[] } }).filterChipFixture
          .events,
    );
    expect(events).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('follows active over the value', async () => {
    const forced = await mountStack(stack, [], { active: true });
    expect(await attr(forced.page, '#chip', 'data-active')).toBe('');
    expect(await forced.page.$('#clear')).not.toBeNull();
    await forced.page.close();
    const off = await mountStack(stack, ['Bug'], { active: false });
    expect(await attr(off.page, '#chip', 'data-active')).toBe(null);
    expect(await off.page.$('#clear')).toBeNull();
    expect(await off.page.$('#value')).toBeNull();
    expect(await attr(off.page, '#chip', 'data-size')).toBe('md');
    await off.page.close();
  });
});
