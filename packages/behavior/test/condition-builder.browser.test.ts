/**
 * ConditionBuilder in Chromium, through its Alpine component and reference
 * markup (#183, D-084): rows from the value, focus to a new row and, after a
 * removal, to the next row or Add (never the page), announcements through
 * the `announce` event, min and max, a property change resetting its row,
 * value-change, validation, and the controller after destroy.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

const require = createRequire(import.meta.url);
const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/condition-builder.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

let browser: Browser;
let script: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const result = await build({
    stdin: {
      contents: `import { conditionBuilderComponent } from './src/alpine/condition-builder';
import { attachConditionBuilder } from './src/widgets/condition-builder';
window.attachConditionBuilder = attachConditionBuilder;
document.addEventListener('alpine:init', () => window.Alpine.data('apuiConditionBuilder', conditionBuilderComponent));`,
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

const PROPERTIES = [
  {
    key: 'plan',
    label: 'Plan',
    type: 'enum',
    values: [
      { value: 'pro', label: 'Pro' },
      { value: 'team', label: 'Team' },
    ],
  },
  { key: 'seats', label: 'Seats', type: 'number' },
  { key: 'coupon', label: 'Coupon' },
  { key: 'secret', label: 'Secret', filterable: false },
];

const ROWS = [
  { id: 'a', property: 'plan', operator: 'is', value: 'pro' },
  { id: 'b', property: 'seats', operator: 'gt', value: '5' },
  { id: 'c', property: 'coupon', operator: 'is', value: 'SPRING' },
];

const builder = (options: Record<string, unknown>) => `
<fieldset id="root" class="apui-condition-builder" data-scope="condition-builder" data-part="root" data-size="sm"
  x-data='apuiConditionBuilder(${JSON.stringify(options)})'>
  <legend data-scope="condition-builder" data-part="legend">Conditions</legend>
  <div data-scope="condition-builder" data-part="list" role="list">
    <template x-for="(row, index) in value" :key="row.id">
      <div data-scope="condition-builder" data-part="row" role="group" :data-id="row.id" :aria-label="rowLabel(index)">
        <label data-scope="condition-builder" data-part="property">
          <span data-scope="condition-builder" data-part="fieldLabel">Property</span>
          <select :id="'p-' + row.id" x-on:change="set(row.id, 'property', $event.target.value)">
            <template x-for="p in properties" :key="p.key"><option :value="p.key" :selected="p.key === row.property" x-text="p.label"></option></template>
          </select>
        </label>
        <label data-scope="condition-builder" data-part="operator">
          <span data-scope="condition-builder" data-part="fieldLabel">Condition</span>
          <select :id="'o-' + row.id" x-on:change="set(row.id, 'operator', $event.target.value)">
            <template x-for="o in operators(row)" :key="o.value"><option :value="o.value" :selected="o.value === row.operator" x-text="o.label"></option></template>
          </select>
        </label>
        <label data-scope="condition-builder" data-part="value">
          <span data-scope="condition-builder" data-part="fieldLabel">Value</span>
          <input :id="'v-' + row.id" :value="row.value" x-on:input="set(row.id, 'value', $event.target.value)">
        </label>
        <button type="button" :id="'r-' + row.id" data-scope="condition-builder" data-part="remove" x-show="canRemove" :aria-label="removeLabel(index, row)" x-on:click="remove(row.id)">×</button>
        <p data-scope="condition-builder" data-part="rowError" x-show="errorFor(row.id, 'value')" x-text="errorFor(row.id, 'value')"></p>
      </div>
    </template>
  </div>
  <button type="button" id="add" data-scope="condition-builder" data-part="add" x-show="canAdd" x-on:click="add()">Add condition</button>
  <p id="limit" data-scope="condition-builder" data-part="limit" x-show="!canAdd" x-text="limitText"></p>
</fieldset>`;

async function open(options: Record<string, unknown>): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(`<!doctype html><html lang="en" data-theme="light"><head><style>${css}</style></head><body style="margin: 24px">
<div style="inline-size: 720px">${builder(options)}</div>
<script>window.announced = []; window.changes = [];
document.addEventListener('announce', (e) => window.announced.push(e.detail.message));
document.addEventListener('value-change', (e) => window.changes.push({ value: e.detail.value, target: e.target.id }));</script>
<script>${script}</script>
<script>${readFileSync(require.resolve('alpinejs/dist/cdn.min.js'), 'utf8')}</script>
</body></html>`);
  await page.waitForFunction(() => (window as unknown as { Alpine?: unknown }).Alpine);
  await page.waitForTimeout(50);
  return { page, errors };
}

const focused = (page: Page) =>
  page.evaluate(() => document.activeElement?.id ?? document.activeElement?.tagName);
const ids = (page: Page) =>
  page.$$eval('[data-part="row"]', (rows) => rows.map((row) => (row as HTMLElement).dataset.id));
const announced = (page: Page) =>
  page.evaluate(() => (window as unknown as { announced: string[] }).announced);

describe('ConditionBuilder', () => {
  it('renders the rows, offers only filterable properties, and announces nothing on load', async () => {
    const { page, errors } = await open({ value: ROWS, properties: PROPERTIES });
    expect(await ids(page)).toEqual(['a', 'b', 'c']);
    expect(
      await page.$$eval('#p-a option', (o) => o.map((x) => (x as HTMLOptionElement).value)),
    ).toEqual(['plan', 'seats', 'coupon']);
    expect(await page.$eval('#r-b', (el) => el.getAttribute('aria-label'))).toBe(
      'Remove condition 2: Seats is greater than 5',
    );
    expect(await page.$eval('[data-id="c"]', (el) => el.getAttribute('aria-label'))).toBe(
      'Condition 3',
    );
    expect(await announced(page)).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('focuses the new row after Add and announces it', async () => {
    const { page } = await open({ value: ROWS.slice(0, 1), properties: PROPERTIES });
    await page.click('#add');
    await page.waitForTimeout(30);
    const rows = await ids(page);
    expect(rows).toHaveLength(2);
    expect(await focused(page)).toBe(`p-${rows[1]}`);
    expect(await announced(page)).toEqual(['Condition added.']);
    const changes = await page.evaluate(
      () => (window as unknown as { changes: { value: unknown[]; target: string }[] }).changes,
    );
    // `{ value }` like every other Alpine value-change, from the root, not the Add button.
    expect(changes.at(-1)?.value).toHaveLength(2);
    expect(changes.at(-1)?.target).toBe('root');
    await page.close();
  });

  it("sends value-change from the root after a row's remove button", async () => {
    const { page } = await open({ value: ROWS, properties: PROPERTIES });
    await page.click('#r-b');
    await page.waitForTimeout(30);
    const changes = await page.evaluate(
      () => (window as unknown as { changes: { value: unknown[]; target: string }[] }).changes,
    );
    expect(changes.at(-1)?.value).toHaveLength(2);
    expect(changes.at(-1)?.target).toBe('root');
    await page.close();
  });

  it('settles at max rows when min is over max, without hanging', async () => {
    const { page, errors } = await open({ value: [], properties: PROPERTIES, min: 3, max: 2 });
    expect(await ids(page)).toHaveLength(2);
    // Clamped to max, so remove stays hidden at two rows.
    const first = (await ids(page))[0];
    expect(await page.$eval(`#r-${first}`, (el) => getComputedStyle(el).display)).toBe('none');
    expect(errors).toEqual([]);
    await page.close();
  });

  it("ignores a nested builder's Add and remove, so focus and announcements stay with it", async () => {
    const page = await browser.newPage();
    const part = (name: string, extra = '') =>
      `data-scope="condition-builder" data-part="${name}" ${extra}`;
    await page.setContent(`<!doctype html><html lang="en"><body>
<fieldset id="outer" ${part('root')}>
  <div ${part('row', 'data-id="o1"')}>
    <select id="o1-p"><option>Plan</option></select>
    <fieldset id="inner" ${part('root')}>
      <div ${part('row', 'data-id="i1"')}><input id="i1-v"><button type="button" id="i1-r" ${part('remove')}>×</button></div>
      <div ${part('row', 'data-id="i2"')}><input id="i2-v"><button type="button" id="i2-r" ${part('remove')}>×</button></div>
      <button type="button" id="inner-add" ${part('add')}>Add</button>
    </fieldset>
    <button type="button" id="o1-r" ${part('remove')}>×</button>
  </div>
  <button type="button" id="outer-add" ${part('add')}>Add</button>
</fieldset>
<script>window.announced = [];
document.addEventListener('announce', (e) => window.announced.push(e.target.id + ':' + e.detail.message));</script>
<script>${script}</script>
<script>
attachConditionBuilder(document.getElementById('outer'));
attachConditionBuilder(document.getElementById('inner'));
document.getElementById('inner').addEventListener('click', (e) => {
  const remove = e.target.closest('[data-part="remove"]');
  if (remove) remove.closest('[data-part="row"]').remove();
});
</script></body></html>`);
    await page.click('#i1-r');
    await page.waitForTimeout(30);
    expect(await focused(page)).toBe('i2-v');
    // Something else changes the outer rows later: nothing pending there to settle.
    await page.evaluate(() =>
      document.getElementById('o1-p')!.after(document.createElement('span')),
    );
    await page.waitForTimeout(30);
    expect(await focused(page)).toBe('i2-v');
    expect(await announced(page)).toEqual(['inner:Condition removed.']);
    await page.close();
  });

  it('moves focus to the next row after a removal, then to Add, never the page', async () => {
    const { page } = await open({ value: ROWS, properties: PROPERTIES });
    await page.focus('#r-a');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(30);
    expect(await ids(page)).toEqual(['b', 'c']);
    expect(await focused(page)).toBe('p-b');
    await page.focus('#r-c');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(30);
    expect(await focused(page)).toBe('add');
    await page.focus('#r-b');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(30);
    expect(await ids(page)).toEqual([]);
    expect(await focused(page)).toBe('add');
    expect(await announced(page)).toEqual([
      'Condition removed.',
      'Condition removed.',
      'Condition removed.',
    ]);
    await page.close();
  });

  it('falls back to the previous row when Add is still hidden after a removal', async () => {
    const { page } = await open({ value: ROWS, properties: PROPERTIES });
    // A stack that keeps Add out of the layout a while longer (an async transition).
    await page.addStyleTag({ content: '#add { display: none !important; }' });
    await page.focus('#r-c');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(30);
    expect(await ids(page)).toEqual(['a', 'b']);
    expect(await focused(page)).toBe('p-b');
    await page.close();
  });

  it('re-renders the property options after setProperties', async () => {
    const { page } = await open({ value: ROWS.slice(0, 1), properties: PROPERTIES });
    await page.evaluate(() => {
      const data = (
        window as unknown as {
          Alpine: { $data(el: Element): { setProperties(next: unknown[]): void } };
        }
      ).Alpine.$data(document.getElementById('root')!);
      data.setProperties([
        { key: 'plan', label: 'Plan', type: 'enum', values: [{ value: 'pro', label: 'Pro' }] },
        { key: 'country', label: 'Country' },
      ]);
    });
    await page.waitForTimeout(30);
    expect(await page.$$eval('#p-a option', (els) => els.map((el) => el.textContent))).toEqual([
      'Plan',
      'Country',
    ]);
    await page.close();
  });

  it('keeps min rows, hides Add at max and shows the limit', async () => {
    const { page } = await open({ value: [], properties: PROPERTIES, min: 1, max: 2 });
    const rows = await ids(page);
    expect(rows).toHaveLength(1);
    expect(await page.$eval(`#r-${rows[0]}`, (el) => getComputedStyle(el).display)).toBe('none');
    await page.click('#add');
    await page.waitForTimeout(30);
    expect(await page.$eval('#add', (el) => getComputedStyle(el).display)).toBe('none');
    expect(await page.$eval('#limit', (el) => el.textContent)).toBe('Up to 2 conditions.');
    await page.close();
  });

  it('resets the operator and value when the property changes, and validates', async () => {
    const { page } = await open({ value: ROWS.slice(1, 2), properties: PROPERTIES });
    await page.selectOption('#p-b', 'plan');
    await page.waitForTimeout(30);
    expect(await page.$eval('#o-b', (el) => (el as HTMLSelectElement).value)).toBe('is');
    expect(await page.$eval('#v-b', (el) => (el as HTMLInputElement).value)).toBe('');
    const errors = await page.evaluate(() => {
      const data = (
        window as unknown as { Alpine: { $data(el: Element): { validate(): unknown } } }
      ).Alpine.$data(document.getElementById('root')!);
      return data.validate();
    });
    expect(errors).toEqual({ b: { value: 'Enter a value.' } });
    await page.waitForTimeout(30);
    expect(await page.$eval('[data-id="b"] [data-part="rowError"]', (el) => el.textContent)).toBe(
      'Enter a value.',
    );
    await page.fill('#v-b', 'pro');
    await page.waitForTimeout(30);
    expect(
      await page.$eval(
        '[data-id="b"] [data-part="rowError"]',
        (el) => getComputedStyle(el).display,
      ),
    ).toBe('none');
    await page.close();
  });

  it('stops moving focus and announcing after destroy', async () => {
    const { page } = await open({ value: ROWS, properties: PROPERTIES });
    await page.evaluate(() => {
      const root = document.getElementById('root')!;
      (window as unknown as { Alpine: { destroyTree(el: Element): void } }).Alpine.destroyTree(
        root,
      );
    });
    await page.focus('#add');
    await page.click('#add');
    await page.evaluate(() => {
      const row = document.createElement('div');
      row.dataset.scope = 'condition-builder';
      row.dataset.part = 'row';
      row.dataset.id = 'late';
      row.innerHTML = '<input id="late-input">';
      document.querySelector('[data-part="list"]')!.append(row);
    });
    await page.waitForTimeout(30);
    expect(await focused(page)).toBe('add');
    expect(await announced(page)).toEqual([]);
    await page.close();
  });
});
