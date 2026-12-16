/**
 * Outline (#155) through the Alpine adapter in Chromium, as Livewire renders
 * it: server-rendered items, or a list built from a target's headings (and
 * built again when they change), the current section following the scroll
 * of the window or of a scrolling pane, jumps (instant under reduced motion,
 * focus on the heading, the id in the URL) and the collapsible layout.
 */
import { join } from 'node:path';

import { build } from 'esbuild';
import type { Page } from 'playwright';

import { close, data, morph, open, settle } from './browser';

/** A long article: each section is taller than the viewport's reading area. */
const article = (ids = false) => {
  const id = (value: string) => (ids ? ` id="${value}"` : '');
  return `
<article id="doc">
  <h1>Notes</h1>
  <p style="height: 300px">Intro</p>
  <h2${id('getting-started')}>Getting started</h2><p style="height: 900px">…</p>
  <h3${id('install')}>Install</h3><p style="height: 900px">…</p>
  <h2${id('usage')}>Usage</h2><p style="height: 900px">…</p>
  <h2${id('last-words')}>Last words</h2><p style="height: 100px">…</p>
</article>`;
};

const link = (id: string, label: string, children = '') =>
  `<li data-scope="outline" data-part="item"><a data-scope="outline" data-part="link" href="#${id}"
    x-bind:aria-current="isCurrent($el) ? 'location' : null">${label}</a>${children}</li>`;

/** The panel Livewire renders from items. */
const panel = (options = '{ offset: 0 }', items = '') => `
<nav id="toc" class="apui-outline" data-scope="outline" data-part="root" data-layout="panel"
  aria-labelledby="toc-title" x-data="apuiOutline(${options})"
  style="position: fixed; inset-block-start: 0; inset-inline-end: 0">
  <p id="toc-title" data-scope="outline" data-part="title">On this page</p>
  <div id="toc-content" data-scope="outline" data-part="content" x-on:click="click($event)">
    <ul data-scope="outline" data-part="list">${
      items ||
      link(
        'getting-started',
        'Getting started',
        `<ul data-scope="outline" data-part="list">${link('install', 'Install')}</ul>`,
      ) +
        link('usage', 'Usage') +
        link('last-words', 'Last words')
    }</ul>
  </div>
</nav>`;

/** The collapsible layout with a target: the server renders the content empty. */
const collapsible = (target = '#doc', extra = '') => `
<nav id="toc" class="apui-outline" data-scope="outline" data-part="root" data-layout="collapsible"
  data-state="closed" aria-labelledby="toc-title" hidden
  x-data="apuiOutline({ target: '${target}' ${extra} })"
  x-bind:data-state="open ? 'open' : 'closed'" x-bind:hidden="empty"
  style="position: fixed; inset-block-start: 0; inset-inline-end: 0">
  <button id="toc-trigger" type="button" data-scope="outline" data-part="trigger"
    aria-controls="toc-content" x-bind:aria-expanded="open" x-on:click="toggle()">
    <span id="toc-title" data-scope="outline" data-part="title">On this page</span>
  </button>
  <div id="toc-content" data-scope="outline" data-part="content" x-bind:hidden="!open"
    x-on:click="click($event)"></div>
</nav>`;

const current = (page: Page) =>
  page.$$eval('#toc [aria-current]', (links) =>
    links.map((a) => `${a.getAttribute('href')}=${a.getAttribute('aria-current')}`),
  );

/** Scrolls the window (or an element) and lets the spy measure. */
async function scrollTo(page: Page, top: number, selector?: string) {
  await page.evaluate(
    ([y, sel]) => {
      const target = sel ? document.querySelector(sel as string)! : window;
      target.scrollTo({ top: y as number, behavior: 'instant' });
    },
    [top, selector] as const,
  );
  await settle(page);
  await settle(page);
}

/** Scrolls the window so a heading sits `below` px under the top. */
async function scrollToHeading(page: Page, id: string, below = 0) {
  const y = await page.$eval(
    `#${id}`,
    (el, px) => el.getBoundingClientRect().top + window.scrollY - px,
    below,
  );
  await scrollTo(page, y);
}

const top = (page: Page, id: string) =>
  page.$eval(`#${id}`, (el) => Math.round(el.getBoundingClientRect().top));

afterAll(close);

describe('apuiOutline (Alpine)', () => {
  it('marks the section being read as the window scrolls', async () => {
    const { page, errors } = await open(article(true) + panel());
    expect(await current(page)).toEqual([]);

    await scrollToHeading(page, 'install');
    expect(await current(page)).toEqual(['#install=location']);
    expect(await data(page, '#toc', 'current')).toBe('install');

    // Partway into a section, it's still the current one.
    await scrollToHeading(page, 'usage', -200);
    expect(await current(page)).toEqual(['#usage=location']);
    await scrollToHeading(page, 'usage', 100);
    expect(await current(page)).toEqual(['#install=location']);

    // At the end the last section is current, though it can't reach the top.
    await scrollTo(page, 1e6);
    expect(await current(page)).toEqual(['#last-words=location']);

    // A morph (Livewire re-render) keeps the mark through the binding.
    await morph(page, '#toc', panel());
    expect(await current(page)).toEqual(['#last-words=location']);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('jumps on click: instantly under reduced motion, focus on the heading, the id in the URL', async () => {
    const { page, errors } = await open(article(true) + panel('{ offset: 40 }'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('#toc a[href="#usage"]');
    await settle(page);
    expect(await top(page, 'usage')).toBe(40);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('usage');
    expect(await page.$eval('#usage', (el) => el.getAttribute('tabindex'))).toBe('-1');
    expect(await page.evaluate(() => location.hash)).toBe('#usage');
    expect(await current(page)).toEqual(['#usage=location']);

    // A jump to a section that can't reach the line still marks it, until the reader scrolls.
    await page.click('#toc a[href="#install"]');
    await settle(page);
    expect(await current(page)).toEqual(['#install=location']);
    await page.waitForTimeout(200);
    await scrollTo(page, 1e6);
    expect(await current(page)).toEqual(['#last-words=location']);

    // A modified click keeps the browser's meaning: no jump.
    const before = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => {
      const a = document.querySelector('#toc a[href="#usage"]')!;
      a.addEventListener('click', (event) => event.preventDefault(), { once: true });
      a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
    });
    await settle(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('scrolls smoothly when motion is allowed', async () => {
    const { page, errors } = await open(article(true) + panel());
    await page.click('#toc a[href="#usage"]');
    await settle(page);
    // Mid-flight: not there yet, but already marked.
    expect(await top(page, 'usage')).toBeGreaterThan(0);
    expect(await current(page)).toEqual(['#usage=location']);
    await page.waitForFunction(
      () => document.getElementById('usage')!.getBoundingClientRect().top < 1,
    );
    expect(errors).toEqual([]);
    await page.close();
  });

  it('builds the list from a target, collapsed, and builds it again when the content changes', async () => {
    const { page, errors } = await open(article() + collapsible());
    expect(await page.$eval('#toc', (el) => (el as HTMLElement).hidden)).toBe(false);
    expect(await page.$eval('#toc-content', (el) => (el as HTMLElement).hidden)).toBe(true);
    expect(await page.$eval('#toc-trigger', (el) => el.getAttribute('aria-expanded'))).toBe(
      'false',
    );
    expect(
      await page.$$eval('#toc-content a', (links) =>
        links.map((a) => [a.getAttribute('href'), a.closest('ul')!.parentElement!.tagName]),
      ),
    ).toEqual([
      ['#getting-started', 'DIV'],
      ['#install', 'LI'],
      ['#usage', 'DIV'],
      ['#last-words', 'DIV'],
    ]);
    expect(await page.$eval('#doc h3', (h) => h.id)).toBe('install');

    await page.evaluate(() => {
      const w = window as unknown as { changes: boolean[] };
      w.changes = [];
      document.addEventListener('open-change', (event) =>
        w.changes.push((event as CustomEvent<{ open: boolean }>).detail.open),
      );
    });
    await page.click('#toc-trigger');
    await settle(page);
    expect(await page.$eval('#toc', (el) => el.getAttribute('data-state'))).toBe('open');
    expect(await page.$eval('#toc-content', (el) => (el as HTMLElement).hidden)).toBe(false);

    // A jump closes it again; focus is on the heading, not lost in the hidden list.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('#toc a[href="#usage"]');
    await settle(page);
    expect(await page.$eval('#toc-content', (el) => (el as HTMLElement).hidden)).toBe(true);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('usage');
    expect(
      await page.evaluate(() => (window as unknown as { changes: boolean[] }).changes),
    ).toEqual([true, false]);

    await page.evaluate(() => {
      document.querySelector('#doc')!.insertAdjacentHTML('beforeend', '<h2>Appendix</h2>');
      document.querySelector('#doc h3')!.textContent = 'Install it';
    });
    await settle(page);
    await settle(page);
    expect(await page.$$eval('#toc-content a', (links) => links.map((a) => a.textContent))).toEqual(
      ['Getting started', 'Install it', 'Usage', 'Last words', 'Appendix'],
    );
    // The heading keeps the id it was given, so links into the page still work.
    expect(await page.$eval('#doc h3', (h) => h.id)).toBe('install');
    expect(await page.$eval('#toc a[href="#usage"]', (a) => a.getAttribute('aria-current'))).toBe(
      'location',
    );
    expect(errors).toEqual([]);
    await page.close();
  });

  it('lists a target that appears after init, and follows it when it is replaced', async () => {
    const { page, errors } = await open('<main id="main"></main>' + collapsible());
    expect(await page.$eval('#toc', (el) => (el as HTMLElement).hidden)).toBe(true);
    await page.evaluate(() => {
      document.getElementById('main')!.innerHTML =
        '<div id="doc"><h2>Overview</h2><h2>Details</h2></div>';
    });
    await settle(page);
    await settle(page);
    expect(await page.$eval('#toc', (el) => (el as HTMLElement).hidden)).toBe(false);
    expect(await page.$$eval('#toc-content a', (links) => links.map((a) => a.textContent))).toEqual(
      ['Overview', 'Details'],
    );
    // A morph swaps in a new container: the list follows it, and its changes.
    await page.evaluate(() => {
      const next = document.createElement('div');
      next.id = 'doc';
      next.innerHTML = '<h2>Summary</h2>';
      document.getElementById('doc')!.replaceWith(next);
    });
    await settle(page);
    await settle(page);
    expect(await page.$$eval('#toc-content a', (links) => links.map((a) => a.textContent))).toEqual(
      ['Summary'],
    );
    await page.evaluate(() =>
      document.getElementById('doc')!.insertAdjacentHTML('beforeend', '<h2>Appendix</h2>'),
    );
    await settle(page);
    await settle(page);
    expect(await page.$$eval('#toc-content a', (links) => links.map((a) => a.textContent))).toEqual(
      ['Summary', 'Appendix'],
    );
    // Gone again: nothing to list.
    await page.evaluate(() => document.getElementById('doc')!.remove());
    await settle(page);
    await settle(page);
    expect(await page.$eval('#toc', (el) => (el as HTMLElement).hidden)).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('stays hidden with nothing to list, and follows a scrolling pane', async () => {
    const empty = await open('<article id="doc"><p>No headings</p></article>' + collapsible());
    expect(await empty.page.$eval('#toc', (el) => (el as HTMLElement).hidden)).toBe(true);
    expect(empty.errors).toEqual([]);
    await empty.page.close();

    const pane = `<div id="pane" style="overflow-y: auto; height: 400px">${article()}</div>`;
    const { page, errors } = await open(pane + collapsible('#doc', ', minLevel: 2, maxLevel: 2'));
    expect(await page.$$eval('#toc-content a', (links) => links.map((a) => a.textContent))).toEqual(
      ['Getting started', 'Usage', 'Last words'],
    );
    await scrollTo(
      page,
      await page.$eval(
        '#usage',
        (el) =>
          (el as HTMLElement).offsetTop -
          (el.parentElement!.parentElement as HTMLElement).offsetTop,
      ),
      '#pane',
    );
    expect(await current(page)).toEqual(['#usage=location']);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('follows the window past an ancestor that only clips, and skips headings hidden by CSS', async () => {
    const { page, errors } = await open(
      `<main style="overflow-x: hidden">${article()}</main>` + collapsible('#doc'),
    );
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('#doc h3')!.style.display = 'none';
    });
    await settle(page);
    await settle(page);
    expect(await page.$$eval('#toc-content a', (links) => links.map((a) => a.textContent))).toEqual(
      ['Getting started', 'Usage', 'Last words'],
    );
    await scrollToHeading(page, 'usage', -10);
    expect(await current(page)).toEqual(['#usage=location']);
    await scrollTo(page, 0);
    expect(await current(page)).toEqual([]);

    // Showing it again (x-show, a tab) lists it again.
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('#doc h3')!.style.display = '';
    });
    await settle(page);
    await settle(page);
    expect(await page.$$eval('#toc-content a', (links) => links.length)).toBe(4);
    expect(errors).toEqual([]);
    await page.close();
  });

  it("takes a heading's own scroll-margin-top as its reading line", async () => {
    const { page, errors } = await open(
      `<style>#doc :is(h2, h3) { scroll-margin-top: 64px }</style>${article(true)}${panel()}`,
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('#toc a[href="#usage"]');
    await settle(page);
    expect(await top(page, 'usage')).toBe(64);
    await page.waitForTimeout(200);
    await scrollTo(page, (await page.evaluate(() => window.scrollY)) + 20);
    expect(await current(page)).toEqual(['#usage=location']);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('measures the new headings after a re-render replaces them under the same ids', async () => {
    const engine = (
      await build({
        stdin: {
          contents: "export * from './widgets/outline';",
          resolveDir: join(__dirname, '../src'),
          loader: 'ts',
        },
        bundle: true,
        format: 'iife',
        globalName: 'Outline',
        target: 'es2020',
        write: false,
      })
    ).outputFiles[0]!.text;
    const { page, errors } = await open(article(true));
    await page.addScriptTag({ content: engine });
    await page.evaluate(() => {
      const w = window as unknown as {
        Outline: typeof import('../src/widgets/outline');
        seen: (string | null)[];
      };
      w.seen = [];
      w.Outline.createOutlineSpy({
        ids: () => ['getting-started', 'install', 'usage', 'last-words'],
        onChange: (id) => w.seen.push(id),
      });
      const doc = document.getElementById('doc')!;
      // A re-render: new heading elements under the same ids.
      const markup = doc.innerHTML;
      doc.innerHTML = markup;
    });
    await scrollToHeading(page, 'install', -50);
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen.at(-1))).toBe(
      'install',
    );
    expect(errors).toEqual([]);
    await page.close();
  });

  it('lists a target once an ancestor reveals it, and follows ids and visibility the page changes', async () => {
    const { page, errors } = await open(
      `<div id="tab" hidden>${article()}</div>` + collapsible('#doc'),
    );
    expect(await page.$eval('#toc', (el) => (el as HTMLElement).hidden)).toBe(true);
    await page.evaluate(() => document.getElementById('tab')!.removeAttribute('hidden'));
    await settle(page);
    await settle(page);
    expect(await page.$$eval('#toc-content a', (links) => links.length)).toBe(4);

    await page.evaluate(() => {
      document.getElementById('usage')!.id = 'how-to-use';
      document.querySelector<HTMLElement>('#doc h3')!.style.visibility = 'hidden';
    });
    await settle(page);
    await settle(page);
    expect(
      await page.$$eval('#toc-content a', (links) => links.map((a) => a.getAttribute('href'))),
    ).toEqual(['#getting-started', '#how-to-use', '#last-words']);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('reads the scroll margins again when a media query changes them', async () => {
    const { page, errors } = await open(
      `<style>@media (min-width: 1000px) { #doc :is(h2, h3) { scroll-margin-top: 200px } }</style>` +
        article(true) +
        panel(),
    );
    await page.setViewportSize({ width: 800, height: 600 });
    await settle(page);
    await scrollToHeading(page, 'usage', 100);
    expect(await current(page)).toEqual(['#install=location']);
    await page.setViewportSize({ width: 1100, height: 600 });
    await scrollToHeading(page, 'usage', 100);
    await settle(page);
    expect(await current(page)).toEqual(['#usage=location']);
    expect(errors).toEqual([]);
    await page.close();
  });
});
