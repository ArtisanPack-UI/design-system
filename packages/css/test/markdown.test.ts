/**
 * Markdown's editing layout (#157) in a real browser (Chromium): in split
 * mode the source sets the row's height and the preview scrolls inside it,
 * so the two can scroll together; stacked on a narrow screen the preview
 * grows again. The toolbar's buttons are small, icon-only and focusable.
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

async function open(body: string, width = 1000): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.setContent(
    `<!doctype html><html data-theme="light"><head><style>${apui}</style></head><body>${body}</body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string) =>
  page.$eval(
    selector,
    (element, prop) => getComputedStyle(element).getPropertyValue(prop).trim(),
    property,
  );

const height = (page: Page, selector: string) =>
  page.$eval(selector, (element) => element.getBoundingClientRect().height);

const paragraphs = Array.from({ length: 40 }, (_, i) => `<p>Paragraph ${i + 1}</p>`).join('');

const split = `
  <div class="apui-markdown" data-mode="split">
    <div id="split" data-scope="markdown" data-part="split">
      <div data-scope="markdown" data-part="editor">
        <textarea id="source" style="display: block; block-size: 240px; box-sizing: border-box"></textarea>
      </div>
      <div id="preview" class="apui-prose" data-scope="markdown" data-part="preview">${paragraphs}</div>
    </div>
  </div>`;

describe('Markdown split mode', () => {
  it('sizes the row from the source and scrolls the preview inside it', async () => {
    const page = await open(split);
    expect(await height(page, '#split')).toBe(240);
    expect(await height(page, '#preview')).toBe(240);
    expect(await style(page, '#preview', 'overflow-y')).toBe('auto');
    const scrolls = await page.$eval('#preview', (el) => el.scrollHeight > el.clientHeight);
    expect(scrolls).toBe(true);
    await page.close();
  });

  it('lets a short preview fill the row', async () => {
    const page = await open(split.replace(paragraphs, '<p>Short</p>'));
    expect(await height(page, '#preview')).toBe(240);
    await page.close();
  });

  it('stacks on a narrow screen, with the preview growing to its content', async () => {
    const page = await open(split, 400);
    expect(await height(page, '#preview')).toBeGreaterThan(240);
    expect(await style(page, '#preview', 'overflow-y')).toBe('visible');
    await page.close();
  });
});

describe('Markdown toolbar', () => {
  const toolbar = `
    <div id="toolbar" data-scope="markdown" data-part="toolbar" role="toolbar" aria-label="Formatting">
      <button id="bold" type="button" data-scope="markdown" data-part="button" data-command="bold" aria-label="Bold">
        <svg viewBox="0 0 24 24"></svg>
      </button>
      <span id="divider" data-scope="markdown" data-part="divider"></span>
      <button id="link" type="button" data-scope="markdown" data-part="button" data-command="link" aria-label="Link" disabled>
        <svg viewBox="0 0 24 24"></svg>
      </button>
    </div>`;

  it('lays out square icon buttons and a divider in one row', async () => {
    const page = await open(toolbar);
    expect(await style(page, '#toolbar', 'display')).toBe('flex');
    const box = await page.$eval('#bold', (el) => el.getBoundingClientRect());
    expect(box.width).toBe(box.height);
    expect(await style(page, '#bold', 'background-color')).toBe('rgba(0, 0, 0, 0)');
    expect(await height(page, '#divider')).toBeGreaterThan(0);
    expect(await style(page, '#link', 'cursor')).toBe('not-allowed');
    await page.close();
  });

  it('shows the focus ring on keyboard focus', async () => {
    const page = await open(toolbar);
    await page.focus('#bold');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await style(page, '#bold', 'box-shadow')).not.toBe('none');
    await page.close();
  });
});
