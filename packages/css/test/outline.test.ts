/**
 * Outline (#155) in a real browser (Chromium): the rail and the current
 * link's indicator, color and weight; nested links indented while every
 * indicator stays on the rail (in LTR and RTL); the collapsible layout's
 * panel, hidden content and chevron, which stops turning under reduced
 * motion; and the hidden root.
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

async function open(body: string, htmlAttributes = 'data-theme="light"'): Promise<Page> {
  const page = await browser.newPage();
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

const rect = (page: Page, selector: string) =>
  page.$eval(selector, (element) => {
    const { left, right } = element.getBoundingClientRect();
    return { left: Math.round(left), right: Math.round(right) };
  });

const link = (id: string, label: string, current = false, children = '') =>
  `<li data-scope="outline" data-part="item"><a id="${id}" data-scope="outline" data-part="link" href="#${id}"${
    current ? ' aria-current="location"' : ''
  }>${label}</a>${children}</li>`;

const list = (items: string) => `<ul data-scope="outline" data-part="list">${items}</ul>`;

const LIST = list(
  link(
    'a',
    'Getting started',
    false,
    list(link('a1', 'Install', true, list(link('a1x', 'On macOS')))),
  ) + link('b', 'Usage'),
);

const panel = `
  <nav id="toc" class="apui-outline" data-scope="outline" data-part="root" data-layout="panel" aria-labelledby="t" style="inline-size: 240px">
    <p id="t" data-scope="outline" data-part="title">On this page</p>
    <div id="content" data-scope="outline" data-part="content">${LIST}</div>
  </nav>`;

const collapsible = (open: boolean) => `
  <nav id="toc" class="apui-outline" data-scope="outline" data-part="root" data-layout="collapsible" data-state="${
    open ? 'open' : 'closed'
  }" aria-labelledby="t" style="inline-size: 240px">
    <button id="trigger" type="button" data-scope="outline" data-part="trigger" aria-expanded="${open}" aria-controls="content">
      <span id="t" data-scope="outline" data-part="title">On this page</span>
      <span id="icon" data-scope="outline" data-part="icon" aria-hidden="true"><svg viewBox="0 0 24 24"></svg></span>
    </button>
    <div id="content" data-scope="outline" data-part="content"${open ? '' : ' hidden'}>${LIST}</div>
  </nav>`;

describe('Outline', () => {
  it('marks the current link with the indicator, the primary text color and weight', async () => {
    const page = await open(panel);
    expect(await style(page, '#a', 'color')).toBe(await resolved(page, '--apui-text-muted'));
    expect(await style(page, '#a', 'border-inline-start-color')).toBe('rgba(0, 0, 0, 0)');
    expect(await style(page, '#a1', 'color')).toBe(
      await resolved(page, '--apui-color-primary-text'),
    );
    expect(await style(page, '#a1', 'border-inline-start-color')).toBe(
      await resolved(page, '--apui-color-primary'),
    );
    expect(Number(await style(page, '#a1', 'font-weight'))).toBeGreaterThan(
      Number(await style(page, '#a', 'font-weight')),
    );
    expect(await style(page, '#t', 'color')).toBe(await resolved(page, '--apui-text-default'));
    expect(await style(page, '#content > ul', 'border-inline-start-style')).toBe('solid');
    expect(await style(page, '#a ~ ul', 'border-inline-start-style')).toBe('none');
    await page.close();
  });

  it('indents nested links while every indicator stays on the rail, in LTR and RTL', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const page = await open(panel, `data-theme="light" dir="${dir}"`);
      const edge = dir === 'ltr' ? 'left' : 'right';
      const rail = (await rect(page, '#content > ul'))[edge];
      const indicators = await Promise.all(['#a', '#a1', '#a1x', '#b'].map((id) => rect(page, id)));
      // The indicator overlaps the rail: one border-width outside it.
      expect(new Set(indicators.map((r) => r[edge])).size).toBe(1);
      expect(Math.abs(indicators[0]![edge] - rail)).toBeLessThanOrEqual(1);
      const indents = await Promise.all(
        ['#a', '#a1', '#a1x'].map((id) => style(page, id, 'padding-inline-start')),
      );
      expect(indents).toEqual(['12px', '24px', '36px']);
      await page.close();
    }
  });

  it('collapses behind its title, hides the list and turns the chevron', async () => {
    const page = await open(collapsible(false));
    expect(await style(page, '#toc', 'border-top-style')).toBe('solid');
    expect(await style(page, '#content', 'display')).toBe('none');
    expect(await style(page, '#icon', 'rotate')).toBe('none');
    expect(await style(page, '#trigger', 'cursor')).toBe('pointer');
    expect((await rect(page, '#trigger')).right - (await rect(page, '#trigger')).left).toBe(238);
    await page.setContent(
      `<!doctype html><html data-theme="light"><head><style>${apui}</style></head><body>${collapsible(true)}</body></html>`,
    );
    expect(await style(page, '#content', 'display')).toBe('block');
    expect(await style(page, '#icon', 'rotate')).toBe('180deg');
    expect(await style(page, '#icon', 'transition-duration')).not.toBe('0s');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await style(page, '#icon', 'transition-duration')).toBe('0s');
    await page.close();
  });

  it('hides the root when it has nothing to list', async () => {
    const page = await open(panel.replace('data-layout="panel"', 'data-layout="panel" hidden'));
    expect(await style(page, '#toc', 'display')).toBe('none');
    await page.close();
  });

  it('keeps the current link and the focus ring visible in forced colors', async () => {
    const page = await open(panel);
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await style(page, '#a1', 'border-inline-start-style')).toBe('solid');
    await page.focus('#b');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await style(page, '#b', 'outline-style')).toBe('solid');
    await page.close();
  });
});
