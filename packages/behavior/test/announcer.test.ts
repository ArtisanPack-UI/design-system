/**
 * Announcer (#175, D-073) in Chromium: the page's one live region. Events
 * from anywhere (an element, a teleported panel, window) are spoken once;
 * messages close together become one utterance; an identical message is
 * read again; throttle and clearAfter hold; a second announcer stays quiet;
 * destroy stops listening. The Alpine component attaches it the same way.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { chromium, type Browser, type Page } from 'playwright';

const require = createRequire(import.meta.url);

let browser: Browser;
let script: string;
let alpineScript: string;

beforeAll(async () => {
  browser = await chromium.launch();
  const bundle = async (entry: string, globalName: string) =>
    (
      await build({
        entryPoints: [join(__dirname, entry)],
        bundle: true,
        format: 'iife',
        globalName,
        target: 'es2020',
        write: false,
      })
    ).outputFiles[0]!.text;
  script = await bundle('../src/widgets/announcer.ts', 'Announcer');
  alpineScript = await bundle('../src/alpine/announcer.ts', 'AnnouncerAlpine');
});

afterAll(async () => {
  await browser?.close();
});

const regions = (id: string, extra = '') => `
<div id="${id}" class="apui-announcer" data-scope="announcer" data-part="root" ${extra}>
  <div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
  <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
</div>`;

async function open(body: string, setup: string): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(
    `<!doctype html><html><body>${body}<button id="widget">Widget</button><script>${script}</script><script>${setup}</script></body></html>`,
  );
  return { page, errors };
}

/** Records every text the polite and assertive regions of `#id` take, in order. */
const record = (page: Page, id = 'a') =>
  page.evaluate((root) => {
    const w = window as unknown as { said: string[] };
    w.said = [];
    for (const part of ['polite', 'assertive']) {
      const region = document.querySelector(`#${root} [data-part="${part}"]`)!;
      new MutationObserver(() => w.said.push(`${part}:${region.textContent}`)).observe(region, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }, id);

const said = (page: Page) => page.evaluate(() => (window as unknown as { said: string[] }).said);
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

describe('attachAnnouncer', () => {
  it('reads messages arriving together as one utterance, once each', async () => {
    const { page, errors } = await open(
      regions('a'),
      "window.ctl = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 40, clearAfter: 0 });",
    );
    await record(page);
    await page.evaluate(() => {
      const widget = document.getElementById('widget')!;
      const fire = (detail: unknown) =>
        widget.dispatchEvent(new CustomEvent('announce', { bubbles: true, detail }));
      fire({ message: 'Filter added:  Country is United States.' });
      fire('Report updating.');
      fire({ message: 'Report updating.' });
      fire({ message: '   ' });
      fire(null);
    });
    await wait(page, 120);
    expect(await said(page)).toEqual([
      'polite:Filter added: Country is United States. Report updating.',
    ]);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('reads an identical message again, and empties the region after clearAfter', async () => {
    const { page } = await open(
      regions('a'),
      "window.ctl = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 10, clearAfter: 300 });",
    );
    await record(page);
    await page.evaluate(() =>
      (window as unknown as { ctl: { announce(m: string): void } }).ctl.announce(
        'Realtime paused.',
      ),
    );
    await wait(page, 60);
    await page.evaluate(() =>
      (window as unknown as { ctl: { announce(m: string): void } }).ctl.announce(
        'Realtime paused.',
      ),
    );
    await wait(page, 200);
    expect(await said(page)).toEqual([
      'polite:Realtime paused.',
      'polite:',
      'polite:Realtime paused.',
    ]);
    await wait(page, 400);
    expect((await said(page)).at(-1)).toBe('polite:');
    await page.close();
  });

  it("keeps a repeat that's waiting out its gap when another message follows quickly", async () => {
    const { page } = await open(
      regions('a'),
      "window.ctl = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 10, clearAfter: 0 });",
    );
    const say = (message: string) =>
      page.evaluate(
        (m) => (window as unknown as { ctl: { announce(m: string): void } }).ctl.announce(m),
        message,
      );
    await say('Realtime paused.');
    await wait(page, 60);
    await record(page);
    // The repeat empties the region and waits 100ms; a new message lands inside that gap.
    await say('Realtime paused.');
    await wait(page, 30);
    await say('3 visitors now.');
    await wait(page, 200);
    expect(await said(page)).toEqual(['polite:', 'polite:Realtime paused. 3 visitors now.']);
    await page.close();
  });

  it('tells announceFrom whether an announcer heard the message', async () => {
    const { page } = await open(regions('a'), '');
    const heard = () =>
      page.evaluate(() => {
        const w = window as unknown as {
          Announcer: { announceFrom(t: EventTarget, m: string): boolean };
        };
        return w.Announcer.announceFrom(document.getElementById('widget')!, 'Saved.');
      });
    expect(await heard()).toBe(false);
    await page.evaluate(() => {
      const w = window as unknown as {
        Announcer: { attachAnnouncer(root: Element, o: object): { destroy(): void } };
        ctl: { destroy(): void };
      };
      w.ctl = w.Announcer.attachAnnouncer(document.getElementById('a')!, { clearAfter: 0 });
    });
    expect(await heard()).toBe(true);
    await page.evaluate(() => (window as unknown as { ctl: { destroy(): void } }).ctl.destroy());
    expect(await heard()).toBe(false);
    await page.close();
  });

  it('speaks assertive messages in their own region', async () => {
    const { page } = await open(
      regions('a'),
      "window.ctl = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 10, clearAfter: 0 });",
    );
    await record(page);
    await page.evaluate(() => {
      Announcer_fire();
      function Announcer_fire() {
        const w = window as unknown as {
          Announcer: { announceFrom(t: EventTarget, m: string, p?: string): void };
        };
        w.Announcer.announceFrom(
          document.getElementById('widget')!,
          "Realtime can't update.",
          'assertive',
        );
        w.Announcer.announceFrom(window, 'Report updated.');
      }
    });
    await wait(page, 80);
    expect((await said(page)).sort()).toEqual([
      "assertive:Realtime can't update.",
      'polite:Report updated.',
    ]);
    await page.close();
  });

  it('throttles utterances and reads what waited together', async () => {
    const { page } = await open(
      regions('a'),
      "window.ctl = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 10, throttle: 250, clearAfter: 0 });",
    );
    await record(page);
    const say = (m: string) =>
      page.evaluate(
        (text) => (window as unknown as { ctl: { announce(m: string): void } }).ctl.announce(text),
        m,
      );
    await say('One.');
    await wait(page, 50);
    await say('Two.');
    await wait(page, 30);
    await say('Three.');
    await wait(page, 60);
    expect(await said(page)).toEqual(['polite:One.']);
    await wait(page, 250);
    expect(await said(page)).toEqual(['polite:One.', 'polite:Two. Three.']);
    await page.close();
  });

  it('lets only the first announcer speak an event, and stops on destroy', async () => {
    const { page } = await open(
      regions('a') + regions('b'),
      `window.one = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 10, clearAfter: 0 });
       window.two = Announcer.attachAnnouncer(document.getElementById('b'), { delay: 10, clearAfter: 0 });`,
    );
    await record(page, 'a');
    await page.evaluate(() =>
      document
        .getElementById('widget')!
        .dispatchEvent(
          new CustomEvent('announce', { bubbles: true, detail: { message: 'Once.' } }),
        ),
    );
    await wait(page, 60);
    expect(await said(page)).toEqual(['polite:Once.']);
    expect(await page.$eval('#b [data-part="polite"]', (el) => el.textContent)).toBe('');

    await page.evaluate(() => (window as unknown as { one: { destroy(): void } }).one.destroy());
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('announce', { detail: { message: 'Second.' } })),
    );
    await wait(page, 60);
    expect(await page.$eval('#b [data-part="polite"]', (el) => el.textContent)).toBe('Second.');
    expect(await page.$eval('#a [data-part="polite"]', (el) => el.textContent)).toBe('');
    await page.close();
  });

  it("listen: 'none' speaks only through announce(); clear() drops the queue", async () => {
    const { page } = await open(
      regions('a'),
      "window.ctl = Announcer.attachAnnouncer(document.getElementById('a'), { delay: 30, clearAfter: 0, listen: 'none' });",
    );
    await record(page);
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('announce', { detail: 'Ignored.' }));
      const ctl = (window as unknown as { ctl: { announce(m: string): void; clear(): void } }).ctl;
      ctl.announce('Dropped.');
      ctl.clear();
      ctl.announce('Kept.');
    });
    await wait(page, 100);
    expect((await said(page)).filter((s) => s !== 'polite:')).toEqual(['polite:Kept.']);
    await page.close();
  });
});

describe('apuiAnnouncer (Alpine)', () => {
  it('attaches to the rendered root and hears $dispatch', async () => {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent(`<!doctype html><html><body>
${regions('a', `x-data="apuiAnnouncer({ delay: 10, clearAfter: 0 })"`)}
<div x-data><button id="add" @click="$dispatch('announce', { message: 'Filter added.' })">Add</button></div>
<script>${alpineScript}</script>
<script>document.addEventListener('alpine:init', () => Alpine.data('apuiAnnouncer', AnnouncerAlpine.announcerComponent));</script>
<script>${readFileSync(require.resolve('alpinejs/dist/cdn.min.js'), 'utf8')}</script>
</body></html>`);
    await page.waitForFunction(() => (window as unknown as { Alpine?: unknown }).Alpine);
    await page.click('#add');
    await wait(page, 60);
    expect(await page.$eval('#a [data-part="polite"]', (el) => el.textContent)).toBe(
      'Filter added.',
    );
    await page.evaluate(() => {
      const w = window as unknown as {
        Alpine: { $data(el: Element): { announce(m: string, p?: string): void } };
      };
      w.Alpine.$data(document.getElementById('a')!).announce('Retrying.', 'assertive');
    });
    await wait(page, 60);
    expect(await page.$eval('#a [data-part="assertive"]', (el) => el.textContent)).toBe(
      'Retrying.',
    );
    expect(errors).toEqual([]);
    await page.close();
  });
});
