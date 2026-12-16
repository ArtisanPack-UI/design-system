/**
 * Headless mode (#25): the same stylesheet without the apui.components layer.
 * Markup, ARIA and behavior are identical; only the visual CSS goes. The
 * reset, tokens, presets and utilities (.apui-sr-only, the focus ring) stay,
 * so hidden text stays hidden and headless markup can still use the tokens.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { buildDist, bundle, formatAssetsPhp, LAYERS } from '../build.mjs';

const fixtures = join(__dirname, 'fixtures', 'headless');
const fixture = join(fixtures, 'index.css');
const full = bundle(fixture);
const headless = bundle(fixture, { headless: true });
const dist = buildDist();
let browser: Browser;

/** Markup the Livewire, React and Vue packages render identically in both modes. */
const MARKUP = `
  <div id="root" class="apui-disclosure" data-state="open">
    <button id="trigger" type="button" data-scope="disclosure" data-part="trigger"
      aria-expanded="true" aria-controls="panel">
      Shipping details
      <span class="apui-sr-only">(expanded)</span>
    </button>
    <div id="panel" role="region" aria-labelledby="trigger" data-scope="disclosure" data-part="content">
      Ships in two days.
    </div>
  </div>`;

/** The disclosure's behavior: toggles state and ARIA, as the behavior engine will. */
const BEHAVIOR = `
  document.getElementById('trigger').addEventListener('click', (event) => {
    const root = document.getElementById('root');
    const open = root.dataset.state !== 'open';
    root.dataset.state = open ? 'open' : 'closed';
    event.currentTarget.setAttribute('aria-expanded', String(open));
    document.getElementById('panel').hidden = !open;
  });`;

async function open(css: string): Promise<Page> {
  const page = await browser.newPage();
  await page.setContent(
    `<!doctype html><html><head><style>${css}</style></head><body>${MARKUP}<script>${BEHAVIOR}</script></body></html>`,
  );
  return page;
}

/** The DOM, the accessibility tree and the trigger's state, before and after a click. */
async function snapshot(page: Page) {
  const read = async () => ({
    html: await page.$eval('#root', (el) => el.outerHTML),
    aria: await page.locator('body').ariaSnapshot(),
  });
  const before = await read();
  await page.click('#trigger');
  const after = await read();
  await page.keyboard.press('Tab');
  return { before, after };
}

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

describe('the headless bundle', () => {
  it('leaves out component stylesheets and nothing else', () => {
    expect(full).toContain('.apui-disclosure {');
    expect(headless).not.toContain('.apui-disclosure');
    expect(headless).toContain('/* headless: ./components/disclosure.css left out */');
    const component = readFileSync(join(fixtures, 'components', 'disclosure.css'), 'utf8');
    expect(headless).toBe(
      full.replace(component.trimEnd(), '/* headless: ./components/disclosure.css left out */'),
    );
  });

  it('keeps the layer order, reset, tokens and utilities', () => {
    expect(headless).toContain('@layer apui.reset, apui.tokens, apui.components, apui.utilities;');
    for (const layer of ['apui.reset', 'apui.tokens', 'apui.utilities']) {
      expect(headless).toContain(`@layer ${layer} {`);
    }
    expect(headless).toMatch(/\.apui-sr-only[\s,{]/);
  });

  it('ships as dist/headless.css, built from the same entry as dist/index.css', () => {
    expect(dist['headless.css']).toBe(bundle(undefined, { headless: true }));
    expect(dist['index.css']).toBe(bundle());
    expect(dist['headless.css']).toContain('[data-preset="ledger"]');
  });
});

describe('markup, ARIA and behavior are unchanged', () => {
  it('in the DOM and the accessibility tree, before and after interaction', async () => {
    const styled = await open(full);
    const bare = await open(headless);
    const [a, b] = [await snapshot(styled), await snapshot(bare)];
    expect(b).toEqual(a);
    expect(a.after.html).toContain('aria-expanded="false"');
    expect(a.before.aria).toContain('region "Shipping details (expanded)"');
    await Promise.all([styled.close(), bare.close()]);
  });

  it('while the visual CSS is gone', async () => {
    const styled = await open(full);
    const bare = await open(headless);
    const background = (page: Page) =>
      page.$eval('#trigger', (el) => getComputedStyle(el).backgroundColor);
    expect(await background(styled)).not.toBe(await background(bare));
    await Promise.all([styled.close(), bare.close()]);
  });

  it('keeps visually hidden text hidden', async () => {
    const bare = await open(headless);
    expect(await bare.$eval('.apui-sr-only', (el) => getComputedStyle(el).position)).toBe(
      'absolute',
    );
    await bare.close();
  });
});

/** 1.1 components whose state is in markup (`hidden`, D-012), as the stacks render them. */
const STATEFUL = `
  <div class="apui-global-bar" data-scope="global-bar" data-part="root">
    <section data-scope="global-bar" data-part="bar" aria-label="Report scope and filters">
      <div data-scope="global-bar" data-part="scope">
        <button type="button" data-scope="global-bar" data-part="copyLink" aria-expanded="false"><span data-scope="global-bar" data-part="copyLabel">Copy link</span></button>
        <div data-scope="global-bar" data-part="linkPanel" data-state="closed" hidden>
          <input data-scope="global-bar" data-part="linkInput" readonly aria-label="Link to this view" value="https://example.com/">
        </div>
      </div>
      <div data-scope="global-bar" data-part="filters" role="group" aria-label="Filters, 2 active">
        <div data-scope="global-bar" data-part="filterList">
          <div data-scope="global-bar" data-part="filter" data-key="country"><button type="button">Country is United States</button></div>
          <div data-scope="global-bar" data-part="filter" data-key="page" data-overflow hidden><button type="button">Page is /docs</button></div>
          <div data-scope="global-bar" data-part="more" data-count="1"><button type="button" data-scope="global-bar" data-part="moreTrigger" aria-label="Show 1 more filter">+1 more</button></div>
        </div>
      </div>
    </section>
    <ul data-scope="global-bar" data-part="overflowList">
      <li data-scope="global-bar" data-part="overflowItem" data-key="country" hidden><button type="button">Country is United States</button></li>
      <li data-scope="global-bar" data-part="overflowItem" data-key="page" data-overflow><button type="button">Page is /docs</button></li>
    </ul>
  </div>
  <div class="apui-settings-layout" data-scope="settings-layout" data-part="root">
    <div data-scope="settings-layout" data-part="body">
      <div data-scope="settings-layout" data-part="save-bar" role="region" aria-label="Unsaved changes" data-state="clean" data-changes="0" data-errors="0" hidden>
        <button type="button">Discard</button><button type="button">Save changes</button>
      </div>
    </div>
  </div>
  <div class="apui-app-shell apui-report-shell" data-state="ready">
    <main data-scope="app-shell" data-part="main">
      <div data-scope="report-shell" data-part="global-bar">
        <div data-scope="report-shell" data-part="busy" hidden><div class="apui-progress" data-indeterminate role="progressbar" aria-label="Report updating"></div></div>
      </div>
      <div data-scope="app-shell" data-part="content">Report</div>
    </main>
  </div>
  <div id="announcer" class="apui-announcer" data-scope="announcer" data-part="root"><div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true">Report updated.</div><div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div></div>
  <span class="apui-truncate-middle" data-scope="truncate-middle" data-part="root" data-kind="path" dir="ltr"><span id="tm-label" class="apui-sr-only" data-scope="truncate-middle" data-part="label">/blog/2026/11/engaged-time</span><span data-scope="truncate-middle" data-part="start" aria-hidden="true">/blog/2026/11/</span><span data-scope="truncate-middle" data-part="end" aria-hidden="true">engaged-time</span></span>`;

describe('state carried in markup (D-012)', () => {
  async function page(css: string): Promise<Page> {
    const p = await browser.newPage();
    await p.setContent(
      `<!doctype html><html><head><style>${css}</style></head><body>${STATEFUL}</body></html>`,
    );
    return p;
  }

  it('gives GlobalBar, SettingsLayout and ReportShell the same accessibility tree in both modes', async () => {
    const styled = await page(dist['index.css']!);
    const bare = await page(dist['headless.css']!);
    const [a, b] = [
      await styled.locator('body').ariaSnapshot(),
      await bare.locator('body').ariaSnapshot(),
    ];
    expect(b).toEqual(a);
    // Folded chips, the closed link panel, the clean save bar and the idle busy line are gone in both.
    for (const gone of ['Link to this view', 'Unsaved changes', 'Report updating']) {
      expect(a, gone).not.toContain(gone);
    }
    // The folded chip shows once, in the overflow list, not in the row too.
    expect(a.split('Page is /docs').length - 1).toBe(1);
    expect(a.split('Country is United States').length - 1).toBe(1);
    await Promise.all([styled.close(), bare.close()]);
  });

  it("keeps the Announcer's messages and TruncateMiddle's label out of sight in headless mode", async () => {
    const bare = await page(dist['headless.css']!);
    for (const id of ['#announcer', '#tm-label']) {
      const rect = await bare.$eval(id, (el) => el.getBoundingClientRect());
      expect(rect.width, id).toBeLessThanOrEqual(1);
      expect(rect.height, id).toBeLessThanOrEqual(1);
      expect(await bare.$eval(id, (el) => getComputedStyle(el).clipPath), id).toBe('inset(50%)');
    }
    await bare.close();
  });
});

describe('the Livewire switch', () => {
  it('lists the entry points for the published assets (#42)', () => {
    const php = formatAssetsPhp();
    expect(php).toContain("'default'  => 'index.css',");
    expect(php).toContain("'headless' => 'headless.css',");
    expect(php).toContain(`'layers'  => [ ${LAYERS.map((l: string) => `'${l}'`).join(', ')} ],`);
    expect(dist['assets.php']).toBe(php);
  });
});
