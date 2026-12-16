/**
 * TruncateMiddle's controller in Chromium, through its Alpine component
 * (#182, D-083): data-truncated and truncated-change as the width changes,
 * the tooltip (whole value, text only, aria-hidden, never a description) on
 * hover, keyboard focus and Escape, the tab stop only while cut and not
 * inside a control, a new value after a morph, and cleanup on destroy.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

const require = createRequire(import.meta.url);
const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/tooltip.css'),
  join(__dirname, '../../css/src/components/truncate-middle.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

let browser: Browser;
let script: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const result = await build({
    stdin: {
      contents: `import { truncateMiddleComponent } from './src/alpine/truncate-middle';
import { truncateMiddleParts } from './src/data/truncate-middle';
window.truncateMiddleParts = truncateMiddleParts;
document.addEventListener('alpine:init', () => window.Alpine.data('apuiTruncateMiddle', truncateMiddleComponent));`,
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

const PATH = '/blog/2026/11/how-we-measure-engaged-time-without-cookies';

const truncate = (
  id: string,
  start: string,
  end: string,
  options = '{ delay: 0, closeDelay: 0 }',
) =>
  `<span id="${id}" class="apui-truncate-middle" data-scope="truncate-middle" data-part="root" data-kind="path" dir="ltr" x-data="apuiTruncateMiddle(${options})"><span data-scope="truncate-middle" data-part="label">${start}${end}</span><span data-scope="truncate-middle" data-part="start" aria-hidden="true">${start}</span><span data-scope="truncate-middle" data-part="end" aria-hidden="true">${end}</span><span class="apui-tooltip" data-scope="truncate-middle" data-part="tooltip" aria-hidden="true" hidden></span></span>`;

async function open(body: string, dir = 'ltr'): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(`<!doctype html><html dir="${dir}" lang="en" data-theme="light"><head><style>${css}</style></head><body style="margin: 40px">
${body}
<script>window.changes = []; document.addEventListener('truncated-change', (e) => window.changes.push(e.detail.truncated));</script>
<script>${script}</script>
<script>${readFileSync(require.resolve('alpinejs/dist/cdn.min.js'), 'utf8')}</script>
</body></html>`);
  await page.waitForFunction(() => (window as unknown as { Alpine?: unknown }).Alpine);
  await page.waitForTimeout(80);
  return { page, errors };
}

const [START, END] = ['/blog/2026/11/how-we-measure-engaged-time', '-without-cookies'];

describe('TruncateMiddle controller', () => {
  it('marks a cut value, follows the width, and dispatches truncated-change', async () => {
    const { page, errors } = await open(
      `<div id="box" style="inline-size: 180px">${truncate('t', START, END)}</div>`,
    );
    expect(await page.$eval('#t', (el) => el.hasAttribute('data-truncated'))).toBe(true);
    // The kept end is whole; the ellipsis is in the start.
    const [startCut, endCut] = await page.$eval('#t', (el) =>
      Array.from(el.querySelectorAll<HTMLElement>('[data-part="start"], [data-part="end"]')).map(
        (part) => part.scrollWidth > part.clientWidth,
      ),
    );
    expect(startCut).toBe(true);
    expect(endCut).toBe(false);
    await page.$eval('#box', (el) => ((el as HTMLElement).style.inlineSize = '900px'));
    await page.waitForTimeout(80);
    expect(await page.$eval('#t', (el) => el.hasAttribute('data-truncated'))).toBe(false);
    // Once when the first measure finds it cut, once when it fits again.
    expect(
      await page.evaluate(() => (window as unknown as { changes: boolean[] }).changes),
    ).toEqual([true, false]);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('makes the whole value the accessible name, once, and the tooltip never a description', async () => {
    const { page } = await open(
      `<div style="inline-size: 180px"><button id="b" type="button">${truncate('t', START, END)}</button></div>`,
    );
    await page.hover('#t');
    await page.waitForTimeout(50);
    const snapshot = await page.locator('#b').ariaSnapshot();
    expect(snapshot).toContain(PATH);
    expect(snapshot.split(PATH).length - 1).toBe(1);
    expect(await page.$eval('#b', (el) => el.getAttribute('aria-describedby'))).toBeNull();
    expect(await page.$eval('[data-part="tooltip"]', (el) => el.getAttribute('aria-hidden'))).toBe(
      'true',
    );
    await page.close();
  });

  it('shows the whole value as text on hover, and hides on leave and Escape', async () => {
    const { page } = await open(
      `<div style="inline-size: 180px">${truncate('t', '/a/&lt;img src=x onerror=alert(1)&gt;', '/very-long-final-segment')}</div>`,
    );
    await page.hover('#t');
    await page.waitForTimeout(50);
    const tip = '#t [data-part="tooltip"]';
    expect(await page.$eval(tip, (el) => (el as HTMLElement).hidden)).toBe(false);
    expect(await page.$eval(tip, (el) => el.textContent)).toBe(
      '/a/<img src=x onerror=alert(1)>/very-long-final-segment',
    );
    expect(await page.$eval(tip, (el) => el.querySelector('img'))).toBeNull();
    await page.keyboard.press('Escape');
    expect(await page.$eval(tip, (el) => (el as HTMLElement).hidden)).toBe(true);
    await page.hover('#t');
    await page.waitForTimeout(50);
    await page.mouse.move(600, 600);
    await page.waitForTimeout(50);
    expect(await page.$eval(tip, (el) => (el as HTMLElement).hidden)).toBe(true);
    await page.close();
  });

  it('never shows a tooltip for a value that fits', async () => {
    const { page } = await open(truncate('t', '/pricing', ''));
    await page.hover('#t');
    await page.waitForTimeout(50);
    expect(await page.$eval('#t [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      true,
    );
    expect(await page.$eval('#t', (el) => el.hasAttribute('tabindex'))).toBe(false);
    await page.close();
  });

  it('adds a tab stop only while cut and outside a control, and shows on keyboard focus', async () => {
    const { page } = await open(
      `<div id="box" style="inline-size: 180px">${truncate('t', START, END)}</div>
       <div style="inline-size: 180px"><a id="link" href="#x">${truncate('u', START, END)}</a></div>`,
    );
    expect(await page.$eval('#t', (el) => el.getAttribute('tabindex'))).toBe('0');
    expect(await page.$eval('#u', (el) => el.hasAttribute('tabindex'))).toBe(false);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('t');
    expect(await page.$eval('#t [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      false,
    );
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('link');
    expect(await page.$eval('#t [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      true,
    );
    expect(await page.$eval('#u [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      false,
    );
    await page.$eval('#box', (el) => ((el as HTMLElement).style.inlineSize = '900px'));
    await page.waitForTimeout(80);
    expect(await page.$eval('#t', (el) => el.hasAttribute('tabindex'))).toBe(false);
    await page.close();
  });

  it('treats a tabindex=-1 landmark or dialog as a container, not the control it sits in', async () => {
    const { page } = await open(
      `<main id="main" tabindex="-1"><div style="inline-size: 180px">${truncate('t', START, END)}</div>
       <button id="other" type="button">Other</button></main>
       <div role="grid"><div role="row"><div id="cell" role="gridcell" tabindex="-1" style="inline-size: 180px">${truncate('g', START, END)}</div></div></div>`,
    );
    // Its own tab stop inside the skip target; the grid's roving cell stays the control.
    expect(await page.$eval('#t', (el) => el.getAttribute('tabindex'))).toBe('0');
    expect(await page.$eval('#g', (el) => el.hasAttribute('tabindex'))).toBe(false);
    // Focus moving elsewhere in <main> never shows its tooltip.
    await page.focus('#other');
    expect(await page.$eval('#t [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      true,
    );
    await page.focus('#cell');
    expect(await page.$eval('#g [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      false,
    );
    await page.close();
  });

  it('measures and retitles after the value changes', async () => {
    const { page } = await open(
      `<div style="inline-size: 240px">${truncate('t', '/short', '')}</div>`,
    );
    expect(await page.$eval('#t', (el) => el.hasAttribute('data-truncated'))).toBe(false);
    await page.evaluate(
      ([start, end]) => {
        document.querySelector('#t [data-part="label"]')!.textContent = `${start}${end}`;
        document.querySelector('#t [data-part="start"]')!.textContent = start!;
        document.querySelector('#t [data-part="end"]')!.textContent = end!;
      },
      [START, END],
    );
    await page.waitForTimeout(80);
    expect(await page.$eval('#t', (el) => el.hasAttribute('data-truncated'))).toBe(true);
    await page.hover('#t');
    await page.waitForTimeout(50);
    expect(await page.$eval('#t [data-part="tooltip"]', (el) => el.textContent)).toBe(PATH);
    await page.close();
  });

  it('keeps a path left to right in an RTL page', async () => {
    const { page } = await open(
      `<div style="inline-size: 180px">${truncate('t', START, END)}</div>`,
      'rtl',
    );
    expect(await page.$eval('#t', (el) => getComputedStyle(el).direction)).toBe('ltr');
    expect(await page.$eval('#t', (el) => getComputedStyle(el).unicodeBidi)).toBe('isolate');
    const [start, end] = await page.$$eval('#t [data-part="start"], #t [data-part="end"]', (els) =>
      els.map((el) => el.getBoundingClientRect().left),
    );
    expect(start!).toBeLessThan(end!);
    await page.close();
  });

  it('puts the tooltip at the trigger for text in an RTL page', async () => {
    const { page } = await open(
      `<div style="inline-size: 180px">${truncate('t', 'كيف نقيس وقت التفاعل دون', ' ملفات تعريف الارتباط').replace('data-kind="path" dir="ltr"', 'data-kind="text"')}</div>`,
      'rtl',
    );
    await page.hover('#t');
    await page.waitForTimeout(80);
    const tip = '#t [data-part="tooltip"]';
    expect(await page.$eval(tip, (el) => (el as HTMLElement).hidden)).toBe(false);
    const viewport = page.viewportSize()!;
    const [root, box] = await Promise.all([
      page.$eval('#t', (el) => el.getBoundingClientRect().toJSON()),
      page.$eval(tip, (el) => el.getBoundingClientRect().toJSON()),
    ]);
    // On screen, and beside the trigger rather than pushed off the right edge.
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(viewport.width);
    expect(box.left).toBeLessThan(root.right);
    expect(box.right).toBeGreaterThan(root.left);
    await page.close();
  });

  it('removes its tab stop, tooltip and listeners on destroy', async () => {
    const { page } = await open(
      `<div id="box" style="inline-size: 180px">${truncate('t', START, END)}</div>`,
    );
    await page.evaluate(() => {
      const el = document.getElementById('t')!;
      (window as unknown as { Alpine: { destroyTree(el: Element): void } }).Alpine.destroyTree(el);
    });
    expect(await page.$eval('#t', (el) => el.hasAttribute('tabindex'))).toBe(false);
    await page.hover('#t');
    await page.waitForTimeout(50);
    expect(await page.$eval('#t [data-part="tooltip"]', (el) => (el as HTMLElement).hidden)).toBe(
      true,
    );
    await page.close();
  });
});
