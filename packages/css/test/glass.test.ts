/**
 * Glass levels (#145, D-089) in a real browser (Chromium): each level paints
 * its pane and blur, the glass rule swaps in the photo-safe tokens for
 * everything inside the pane, status and accent text step up again on the
 * subtle level, every level is opaque in high-contrast, and every level
 * falls back to a plain pane in forced colors and under reduced
 * transparency.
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

async function open(body: string, theme = 'dark'): Promise<Page> {
  const page = await browser.newPage();
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><style>${apui}</style></head><body>${body}</body></html>`,
  );
  return page;
}

const style = (page: Page, selector: string, property: string) =>
  page.$eval(
    selector,
    (element, prop) => getComputedStyle(element).getPropertyValue(prop).trim(),
    property,
  );

/** The color a custom property resolves to inside `within`, as computed style writes it. */
const resolved = (page: Page, name: string, within = 'body') =>
  page.evaluate(
    ([n, w]) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${n})`;
      document.querySelector(w!)!.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    },
    [name, within],
  );

const LEVELS = ['glass-subtle', 'glass', 'glass-strong'] as const;

const panes = LEVELS.map(
  (level) => `<div class="apui-card" id="${level}" data-surface="${level}"><p>Content</p></div>`,
).join('');

describe('glass levels', () => {
  it.each([
    ['glass-subtle', '--apui-surface-glass-subtle'],
    ['glass', '--apui-surface-glass'],
    ['glass-strong', '--apui-surface-glass-strong'],
  ])('%s paints the pane with %s', async (level, token) => {
    const page = await open(panes);
    expect(await style(page, `#${level}`, 'background-color')).toBe(await resolved(page, token));
    expect(await style(page, `#${level}`, 'border-top-color')).toBe(
      await resolved(page, '--apui-surface-glass-border'),
    );
    await page.close();
  });

  it('blurs overlays harder than chrome and content', async () => {
    const page = await open(panes);
    expect(await style(page, '#glass-subtle', 'backdrop-filter')).toContain('blur(20px)');
    expect(await style(page, '#glass', 'backdrop-filter')).toContain('blur(20px)');
    expect(await style(page, '#glass-strong', 'backdrop-filter')).toContain('blur(32px)');
    await page.close();
  });

  it('the subtle level is the most see-through and the strong level the least', async () => {
    const page = await open(panes);
    const alpha = async (level: string) => {
      const color = await style(page, `#${level}`, 'background-color');
      return Number(/[\d.]+(?=\))/.exec(color)![0]);
    };
    const [subtle, glass, strong] = [
      await alpha('glass-subtle'),
      await alpha('glass'),
      await alpha('glass-strong'),
    ];
    expect(subtle).toBeLessThan(glass);
    expect(glass).toBeLessThan(strong);
    await page.close();
  });

  it.each(['dialog', 'drawer', 'dropdown-menu', 'toast', 'navbar', 'alert', 'table'])(
    '%s takes the levels too',
    async (component) => {
      const page = await open(
        `<div class="apui-${component}" id="pane" data-surface="glass-strong" data-state="open" open></div>`,
      );
      expect(await style(page, '#pane', 'background-color')).toBe(
        await resolved(page, '--apui-surface-glass-strong'),
      );
      await page.close();
    },
  );
});

describe('the glass rule', () => {
  it.each(['light', 'dark'])(
    'swaps muted and subtle text, control edges and wells in %s',
    async (theme) => {
      const page = await open(panes, theme);
      for (const level of LEVELS) {
        const within = `#${level}`;
        const muted = await resolved(page, '--apui-text-muted-glass');
        expect(await resolved(page, '--apui-text-muted', within)).toBe(muted);
        expect(await resolved(page, '--apui-text-subtle', within)).toBe(muted);
        expect(await resolved(page, '--apui-border-default', within)).toBe(
          await resolved(page, '--apui-border-default-glass'),
        );
        expect(await resolved(page, '--apui-surface-sunken', within)).toBe(
          await resolved(page, '--apui-surface-glass-inset'),
        );
      }
      // Outside glass the tokens are untouched.
      expect(await resolved(page, '--apui-border-default')).not.toBe(
        await resolved(page, '--apui-border-default-glass'),
      );
      await page.close();
    },
  );

  it('steps role text up on every level, and status and accent text again on the subtle level', async () => {
    const page = await open(panes);
    for (const level of LEVELS) {
      for (const role of ['primary', 'secondary', 'neutral']) {
        expect(await resolved(page, `--apui-color-${role}-text`, `#${level}`)).toBe(
          await resolved(page, `--apui-color-${role}-text-glass`),
        );
      }
      for (const role of ['accent', 'success', 'warning', 'error', 'info']) {
        const token =
          level === 'glass-subtle'
            ? `--apui-color-${role}-text-glass-subtle`
            : `--apui-color-${role}-text-glass`;
        expect(await resolved(page, `--apui-color-${role}-text`, `#${level}`)).toBe(
          await resolved(page, token),
        );
      }
    }
    // Dark role text is its 300 step on glass, one step lighter than off glass.
    expect(await resolved(page, '--apui-color-primary-text', '#glass')).toBe(
      await resolved(page, '--apui-steel-300'),
    );
    expect(await resolved(page, '--apui-color-success-text', '#glass-subtle')).toBe(
      await resolved(page, '--apui-green-200'),
    );
    await page.close();
  });

  it('steps chart series up on every level', async () => {
    const page = await open(panes);
    for (const level of LEVELS) {
      for (let series = 1; series <= 6; series += 1) {
        expect(await resolved(page, `--apui-chart-${series}`, `#${level}`)).toBe(
          await resolved(page, `--apui-chart-${series}-glass`),
        );
      }
    }
    expect(await resolved(page, '--apui-chart-1', '#glass')).not.toBe(
      await resolved(page, '--apui-chart-1'),
    );
    await page.close();
  });

  it('reaches controls inside the pane', async () => {
    const page = await open(
      `<div class="apui-card" data-surface="glass-subtle"><div class="apui-input"><div data-scope="input" data-part="box" id="input"><input data-scope="input" data-part="control"></div></div></div>`,
    );
    expect(await style(page, '#input', 'border-top-color')).toBe(
      await resolved(page, '--apui-border-default-glass'),
    );
    await page.close();
  });
});

describe('a theme or preset on the glass element itself', () => {
  /** A custom property caught in a var() cycle computes to the empty string. */
  const computed = (page: Page, name: string) =>
    page.$eval('#pane', (el, n) => getComputedStyle(el).getPropertyValue(n).trim(), name);

  it.each(['light', 'dark', 'high-contrast'])(
    'resolves every swapped token in %s, without a cycle',
    async (theme) => {
      const page = await open(
        `<div class="apui-card" id="pane" data-theme="${theme}" data-surface="glass-subtle"><p>Content</p></div>`,
      );
      const swapped = [
        '--apui-border-default',
        '--apui-surface-sunken',
        '--apui-text-muted',
        '--apui-text-subtle',
        ...['primary', 'secondary', 'accent', 'neutral', 'success', 'warning', 'error', 'info'].map(
          (role) => `--apui-color-${role}-text`,
        ),
        ...['1', '2', '3', '4', '5', '6', 'other', 'hatch'].map((mark) => `--apui-chart-${mark}`),
      ];
      for (const name of swapped) {
        expect(await computed(page, name), name).not.toBe('');
      }
      await page.close();
    },
  );

  it("keeps Ledger's primary text on glass with the preset on the same element", async () => {
    const page = await open(
      `<div class="apui-card" id="pane" data-preset="ledger" data-surface="glass"><p>Content</p></div>`,
      'light',
    );
    expect(await resolved(page, '--apui-color-primary-text', '#pane')).toBe('rgb(31, 83, 184)');
    await page.close();
  });
});

describe('high-contrast', () => {
  it.each(LEVELS)('%s is opaque', async (level) => {
    const page = await open(panes, 'high-contrast');
    expect(await style(page, `#${level}`, 'background-color')).toBe('rgb(255, 255, 255)');
    await page.close();
  });

  it('has no scrim', async () => {
    const page = await open('', 'high-contrast');
    expect(await resolved(page, '--apui-backdrop-scrim')).toMatch(/\/ 0\)$|rgba\(0, 0, 0, 0\)/);
    await page.close();
  });
});

/** A Card and a DropdownMenu pane on every level: the surfaces whose fallbacks D-089 says cover every level. */
const FALLBACK_PANES = LEVELS.map(
  (level) =>
    `<div class="apui-card" id="card-${level}" data-surface="${level}"><p>Content</p></div>` +
    `<div class="apui-dropdown-menu" id="menu-${level}" data-surface="${level}" role="menu"><div role="menuitem">Item</div></div>`,
).join('');

/** The color a system color keyword computes to. */
const system = (page: Page, keyword: string) =>
  page.evaluate((k) => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = k;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, keyword);

describe('fallbacks on every level (D-089)', () => {
  it.each(LEVELS)('%s is a plain Canvas pane in forced colors', async (level) => {
    const page = await open(FALLBACK_PANES);
    await page.emulateMedia({ forcedColors: 'active' });
    const canvas = await system(page, 'Canvas');
    for (const id of [`#card-${level}`, `#menu-${level}`]) {
      expect(await style(page, id, 'background-color'), id).toBe(canvas);
      expect(await style(page, id, 'backdrop-filter'), id).toBe('none');
    }
    await page.close();
  });

  it.each(LEVELS)('%s is opaque and unblurred under reduced transparency', async (level) => {
    const page = await open(FALLBACK_PANES);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    expect(
      await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches),
    ).toBe(true);
    expect(await style(page, `#card-${level}`, 'background-color')).toBe(
      await resolved(page, '--apui-surface-raised'),
    );
    expect(await style(page, `#menu-${level}`, 'background-color')).toBe(
      await resolved(page, '--apui-surface-overlay'),
    );
    for (const id of [`#card-${level}`, `#menu-${level}`]) {
      expect(await style(page, id, 'backdrop-filter'), id).toBe('none');
    }
    await page.close();
  });
});
