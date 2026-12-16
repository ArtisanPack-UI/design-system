/**
 * SettingsLayout's controller in Chromium with the real CSS (#184, D-085):
 * while the save bar shows, it reserves the bar's height at the bottom of
 * the scroll container, so a field that gets focus is never under the
 * stuck bar (WCAG 2.4.11), and it gives the room back when the bar is clean
 * or the controller goes.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/settings-layout.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

let browser: Browser;
let script: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const result = await build({
    stdin: {
      contents: `import { attachSettingsLayout } from './src/widgets/settings-layout';
window.attachSettingsLayout = attachSettingsLayout;`,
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

const fields = Array.from(
  { length: 40 },
  (_, i) => `<label style="display:block">Field ${i + 1} <input id="f${i}"></label>`,
).join('');

const LAYOUT = `
  <div id="root" class="apui-settings-layout" data-scope="settings-layout" data-part="root">
    <nav data-scope="settings-layout" data-part="nav"></nav>
    <div data-scope="settings-layout" data-part="body">
      <div data-scope="settings-layout" data-part="content">${fields}</div>
      <div id="bar" data-scope="settings-layout" data-part="save-bar" role="region" aria-label="Unsaved changes"
        data-state="clean" data-changes="0" data-errors="0" hidden>
        <span data-scope="settings-layout" data-part="save-bar-status">1 unsaved change</span>
        <span data-scope="settings-layout" data-part="save-bar-actions">
          <button type="button" style="block-size: var(--apui-control-height-md)">Discard</button>
          <button type="button" style="block-size: var(--apui-control-height-md)">Save</button>
        </span>
      </div>
    </div>
  </div>`;

async function open(width: number, height: number): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(
    `<!doctype html><html lang="en" data-theme="light"><head><style>${css}</style></head><body style="margin: 0">${LAYOUT}<script>${script}</script></body></html>`,
  );
  await page.evaluate(() => {
    const w = window as unknown as {
      attachSettingsLayout: (root: HTMLElement) => { destroy(): void };
      layout: { destroy(): void };
    };
    w.layout = w.attachSettingsLayout(document.getElementById('root')!);
  });
  return page;
}

const setBar = (page: Page, state: string, changes: number) =>
  page.evaluate(
    ([s, c]) => {
      const bar = document.getElementById('bar')!;
      bar.setAttribute('data-state', s as string);
      bar.setAttribute('data-changes', String(c));
    },
    [state, changes] as const,
  );

const padding = (page: Page) =>
  page.evaluate(() => document.documentElement.style.getPropertyValue('scroll-padding-block-end'));

describe('SettingsLayout controller with the CSS', () => {
  for (const [width, height] of [
    [400, 700],
    [1200, 600],
  ] as const) {
    it(`keeps a focused field clear of the stuck save bar at ${width}×${height}`, async () => {
      const page = await open(width, height);
      await setBar(page, 'dirty', 1);
      await page.waitForTimeout(50);
      await page.focus('#f0');
      for (let i = 1; i < 40; i += 1) {
        await page.keyboard.press('Tab');
        const { field, bar } = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const r = el.getBoundingClientRect();
          const b = document.getElementById('bar')!.getBoundingClientRect();
          return { field: { top: r.top, bottom: r.bottom }, bar: { top: b.top } };
        });
        expect(field.bottom).toBeLessThanOrEqual(bar.top + 0.5);
      }
      await page.close();
    });
  }

  it('reserves the bar while it shows, and gives the room back when clean or destroyed', async () => {
    const page = await open(1200, 600);
    expect(await padding(page)).toBe('');
    await setBar(page, 'dirty', 2);
    await page.waitForTimeout(50);
    const reserved = parseFloat(await padding(page));
    const bar = await page.$eval('#bar', (el) => el.getBoundingClientRect().height);
    // The bar's height plus its 16px offset from the bottom.
    expect(reserved).toBe(Math.ceil(bar + 16));

    await setBar(page, 'clean', 0);
    await page.waitForTimeout(50);
    expect(await padding(page)).toBe('');
    expect(await page.$eval('#bar', (el) => (el as HTMLElement).hidden)).toBe(true);

    await setBar(page, 'dirty', 1);
    await page.waitForTimeout(50);
    expect(await padding(page)).not.toBe('');
    await page.evaluate(() =>
      (window as unknown as { layout: { destroy(): void } }).layout.destroy(),
    );
    expect(await padding(page)).toBe('');
    await page.close();
  });
});
