/**
 * Stat's live value (#173, D-068) in Chromium: a changed value crossfades
 * through a hidden ghost of the old one, the box never shrinks, reduced
 * motion swaps instantly, nothing is announced, a morph that replaces the
 * value node keeps working, and detaching cleans up.
 */
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

let browser: Browser;
let script: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const result = await build({
    entryPoints: [join(__dirname, '../src/data/stat-live.ts')],
    bundle: true,
    format: 'iife',
    globalName: 'StatLive',
    target: 'es2020',
    write: false,
  });
  script = result.outputFiles[0]!.text;
});

afterAll(async () => {
  await browser?.close();
});

const markup = `<div id="stat" class="apui-stat" data-scope="stat" data-part="root">
  <div data-scope="stat" data-part="top"><span data-scope="stat" data-part="label">Visitors right now</span></div>
  <span id="value" data-scope="stat" data-part="value" data-live style="display: inline-block">1,284</span>
</div>`;

async function open(reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> {
  const page = await browser.newPage();
  await page.emulateMedia({ reducedMotion });
  await page.setContent(
    `<!doctype html><html><head><style>:root { --apui-motion-duration-fast: 150ms; } body { font: 16px sans-serif; }</style></head><body>${markup}<script>${script}</script><script>window.detach = StatLive.attachStatLive(document.getElementById('stat'));</script></body></html>`,
  );
  return page;
}

const setValue = (page: Page, text: string) =>
  page.evaluate((t) => {
    const value = document.getElementById('value')!;
    for (const node of Array.from(value.childNodes)) {
      if (!(node instanceof Element && node.getAttribute('data-part') === 'valueGhost'))
        node.remove();
    }
    value.prepend(t);
  }, text);

const tick = (page: Page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))),
  );

const width = (page: Page) =>
  page.$eval('#value', (el) => parseFloat((el as HTMLElement).style.minInlineSize || '0'));

describe('attachStatLive', () => {
  it('crossfades a changed value through a hidden ghost, then removes it', async () => {
    const page = await open();
    await setValue(page, '1,301');
    // Read in the same task as the change: the crossfade only lasts 150 ms,
    // so a separate round trip could land after it on a busy machine.
    const during = await page.evaluate(async () => {
      await Promise.resolve();
      const ghost = document.querySelector('#value [data-part="valueGhost"]');
      return {
        text: ghost?.textContent ?? null,
        hidden: ghost?.getAttribute('aria-hidden') ?? null,
        changing: document.getElementById('value')!.hasAttribute('data-changing'),
      };
    });
    expect(during).toEqual({ text: '1,284', hidden: 'true', changing: true });
    await page.waitForFunction(() => !document.querySelector('[data-part="valueGhost"]'), null, {
      timeout: 1000,
    });
    expect(await page.$eval('#value', (el) => el.hasAttribute('data-changing'))).toBe(false);
    expect(await page.$eval('#value', (el) => el.textContent)).toBe('1,301');
    await page.close();
  });

  it('never lets the box shrink, and adds no live region', async () => {
    const page = await open();
    const start = await width(page);
    expect(start).toBeGreaterThan(0);
    await setValue(page, '12,301,284');
    await tick(page);
    const wide = await width(page);
    expect(wide).toBeGreaterThan(start);
    await setValue(page, '7');
    await tick(page);
    expect(await width(page)).toBe(wide);
    expect(await page.$$('[aria-live], [role="status"]')).toHaveLength(0);
    await page.close();
  });

  it('swaps instantly under reduced motion', async () => {
    const page = await open('reduce');
    await setValue(page, '1,301');
    await tick(page);
    expect(await page.$$('[data-part="valueGhost"]')).toHaveLength(0);
    expect(await page.$eval('#value', (el) => el.hasAttribute('data-changing'))).toBe(false);
    await page.close();
  });

  it('keeps working when a morph replaces the value node', async () => {
    const page = await open();
    await setValue(page, '99,999,999');
    await tick(page);
    const wide = await width(page);
    await page.evaluate(() => {
      document.getElementById('value')!.outerHTML =
        '<span id="value" data-scope="stat" data-part="value" data-live style="display: inline-block">12</span>';
    });
    await tick(page);
    expect(await width(page)).toBe(wide);
    expect(await page.$eval('#value [data-part="valueGhost"]', (el) => el.textContent)).toBe(
      '99,999,999',
    );
    await page.close();
  });

  it('cleans up when detached', async () => {
    const page = await open();
    await setValue(page, '1,301');
    await tick(page);
    await page.evaluate(() => (window as unknown as { detach(): void }).detach());
    expect(await page.$$('[data-part="valueGhost"]')).toHaveLength(0);
    expect(await width(page)).toBe(0);
    await setValue(page, '2,000');
    await tick(page);
    expect(await page.$$('[data-part="valueGhost"]')).toHaveLength(0);
    await page.close();
  });

  it('puts the width lock back when a morph resets the inline style', async () => {
    const page = await open();
    await setValue(page, '98');
    await tick(page);
    const locked = await width(page);
    expect(locked).toBeGreaterThan(0);
    // The server's markup has no lock: a morph sets the style back to it.
    await page.evaluate(() =>
      document.getElementById('value')!.setAttribute('style', 'display: inline-block'),
    );
    await tick(page);
    expect(await width(page)).toBe(locked);
    await page.close();
  });

  it('copies the old value into the ghost as text, never as markup', async () => {
    const page = await open();
    await page.evaluate(() => {
      document.getElementById('value')!.innerHTML = '<b data-x="1">2,000</b>';
    });
    await tick(page);
    await setValue(page, '2,001');
    const ghost = await page.evaluate(async () => {
      await Promise.resolve();
      const element = document.querySelector('[data-part="valueGhost"]')!;
      return { text: element.textContent, elements: element.children.length };
    });
    expect(ghost).toEqual({ text: '2,000', elements: 0 });
    await page.close();
  });

  it('keeps the old unit as a unit part in the ghost, and nothing else as markup', async () => {
    const page = await open();
    await page.evaluate(() => {
      document.getElementById('value')!.innerHTML =
        '37<span data-scope="stat" data-part="unit" onclick="1">now</span>';
    });
    await tick(page);
    await page.evaluate(() => {
      document.getElementById('value')!.innerHTML =
        '38<span data-scope="stat" data-part="unit">now</span>';
    });
    const ghost = await page.evaluate(async () => {
      await Promise.resolve();
      const element = document.querySelector('[data-part="valueGhost"]')!;
      const unit = element.querySelector('[data-part="unit"]');
      return {
        number: element.firstChild?.textContent,
        unit: unit?.textContent,
        scope: unit?.getAttribute('data-scope'),
        attributes: unit?.getAttributeNames().sort(),
        elements: element.children.length,
      };
    });
    expect(ghost).toEqual({
      number: '37',
      unit: 'now',
      scope: 'stat',
      attributes: ['data-part', 'data-scope'],
      elements: 1,
    });
    await page.close();
  });

  it('keeps the number/unit split current when the text stays the same', async () => {
    const page = await open();
    const set = (html: string) =>
      page.evaluate((h) => {
        document.getElementById('value')!.innerHTML = h;
      }, html);
    await set('41<span data-scope="stat" data-part="unit">%</span>');
    await tick(page);
    // Same text, no unit part: no crossfade, but the split is now "41%" and "".
    await set('41%');
    await tick(page);
    expect(await page.$('[data-part="valueGhost"]')).toBeNull();
    await set('42%');
    const ghost = await page.evaluate(async () => {
      await Promise.resolve();
      const element = document.querySelector('[data-part="valueGhost"]')!;
      return {
        text: element.textContent,
        units: element.querySelectorAll('[data-part="unit"]').length,
      };
    });
    expect(ghost).toEqual({ text: '41%', units: 0 });
    await page.close();
  });

  it('restarts the fade-in when the value changes again mid-fade', async () => {
    const page = await open();
    await setValue(page, '1,301');
    await tick(page);
    const restarted = await page.evaluate(async () => {
      const value = document.getElementById('value')!;
      // Removed and set again in one task: two records for the attribute.
      let records = 0;
      new MutationObserver((list) => {
        records += list.filter((record) => record.attributeName === 'data-changing').length;
      }).observe(value, { attributes: true, attributeFilter: ['data-changing'] });
      for (const node of Array.from(value.childNodes)) {
        if (!(node instanceof Element)) node.remove();
      }
      value.prepend('1,302');
      await new Promise((resolve) => setTimeout(resolve, 0));
      const removed = records >= 2;
      return { removed, changing: value.hasAttribute('data-changing') };
    });
    expect(restarted).toEqual({ removed: true, changing: true });
    await page.close();
  });
});
