/**
 * The Markdown toolbar (#157) through the Alpine adapter in Chromium: the
 * buttons edit the visible source and keep it focused, the toolbar is one
 * tab stop with arrow keys inside, Escape returns to the text, shortcuts
 * run commands (remapped or off per instance), edits join the undo history,
 * a handled ⌘K doesn't reach a page-wide listener, and split mode scrolls
 * the source and preview together.
 */
import type { Page } from 'playwright';

import { close, morph, open, settle } from './browser';

/** What the page under test adds to window. */
type TestWindow = Window & {
  Alpine: { $data(el: Element | null): { source: string } };
  globalK: number;
};

const buttons = ['heading2', 'bold', 'italic', 'taskList', 'link']
  .map(
    (command) => `
      <button type="button" id="tb-${command}" data-scope="markdown" data-part="button"
        data-command="${command}" aria-label="${command}"
        x-on:pointerdown.prevent x-on:click="run('${command}')">${command}</button>`,
  )
  .join('');

const markup = (options = '', view = 'write') => `
<div id="md" class="apui-markdown" data-mode="split"
  x-data="apuiMarkdown({ view: '${view}', source: '', ${options} })"
  x-on:value-change="if ($event.target.matches('.apui-tabs')) { view = $event.detail.value }">
  <div class="apui-tabs" x-data="apuiTabs({ value: '${view}' })" x-apui:root>
    <div x-apui:list>
      <button type="button" id="trigger-write" x-apui:trigger="{ value: 'write' }">Write</button>
      <button type="button" id="trigger-split" x-apui:trigger="{ value: 'split' }">Split</button>
    </div>
    <div id="toolbar" data-scope="markdown" data-part="toolbar" role="toolbar" aria-label="Formatting"
      x-ref="toolbar" x-on:keydown="toolbarKeydown($event)">${buttons}</div>
    <div x-apui:content="{ value: 'write' }">
      <div data-scope="markdown" data-part="editor">
        <textarea id="write-source" x-model="source" x-bind:disabled="view === 'split'"
          x-on:keydown="editorKeydown($event)"></textarea>
      </div>
    </div>
    <div x-apui:content="{ value: 'split' }">
      <div data-scope="markdown" data-part="split" style="display: grid; grid-template-columns: 1fr 1fr;">
        <div data-scope="markdown" data-part="editor">
          <textarea id="split-source" style="block-size: 200px" x-model="source"
            x-bind:disabled="view !== 'split'" x-on:keydown="editorKeydown($event)"></textarea>
        </div>
        <div id="preview" data-scope="markdown" data-part="preview" x-html="html"
          style="block-size: 200px; overflow: auto"></div>
      </div>
    </div>
  </div>
</div>
<button id="after">after</button>`;

const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const tabIndexes = (page: Page) =>
  page.$$eval('#toolbar [data-part="button"]', (all) =>
    all.map((button) => (button as HTMLElement).tabIndex),
  );

/** Types text and selects part of it in a source Textarea. */
async function select(page: Page, id: string, text: string, start: number, end: number) {
  await page.fill(`#${id}`, text);
  await page.evaluate(
    ({ id, start, end }) => {
      const textarea = document.getElementById(id) as HTMLTextAreaElement;
      textarea.focus();
      textarea.setSelectionRange(start, end);
    },
    { id, start, end },
  );
}

afterAll(close);

describe('the Markdown toolbar in Alpine', () => {
  it('runs a command on the visible source and keeps the source focused', async () => {
    const { page, errors } = await open(markup());
    await select(page, 'write-source', 'Bring photo ID', 6, 14);
    await page.click('#tb-bold');
    await settle(page);
    expect(await page.inputValue('#write-source')).toBe('Bring **photo ID**');
    expect(await focused(page)).toBe('write-source');
    // x-model saw the edit.
    expect(
      await page.evaluate(
        () => (window as unknown as TestWindow).Alpine.$data(document.getElementById('md')).source,
      ),
    ).toBe('Bring **photo ID**');

    await page.click('#trigger-split');
    await settle(page);
    await select(page, 'split-source', 'Measure the room', 0, 0);
    await page.click('#tb-taskList');
    await settle(page);
    expect(await page.inputValue('#split-source')).toBe('- [ ] Measure the room');
    expect(await page.innerHTML('#preview')).toContain('data-part="task"');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('stays one tab stop, on the same button, after a morph drops the client tabindex', async () => {
    const { page, errors } = await open(markup());
    await page.focus('#tb-heading2');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    expect(await tabIndexes(page)).toEqual([-1, -1, 0, -1, -1]);
    // The server's toolbar has no tabindex: a Livewire morph removes the client's.
    const server = await page.$eval('#toolbar', (toolbar) => {
      const copy = toolbar.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[tabindex]').forEach((el) => el.removeAttribute('tabindex'));
      return copy.outerHTML;
    });
    await morph(page, '#toolbar', server);
    await settle(page);
    expect(await tabIndexes(page)).toEqual([-1, -1, 0, -1, -1]);
    // A plain attribute reset, as a morph without Alpine's plugin would do.
    await page.evaluate(() =>
      document
        .querySelectorAll('#toolbar [tabindex]')
        .forEach((el) => el.removeAttribute('tabindex')),
    );
    await settle(page);
    expect(await tabIndexes(page)).toEqual([-1, -1, 0, -1, -1]);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('is one tab stop with arrow keys, Home and End inside, and Escape returns to the text', async () => {
    const { page } = await open(markup());
    expect(await tabIndexes(page)).toEqual([0, -1, -1, -1, -1]);
    await page.focus('#tb-heading2');
    await page.keyboard.press('ArrowRight');
    expect(await focused(page)).toBe('tb-bold');
    await page.keyboard.press('End');
    expect(await focused(page)).toBe('tb-link');
    await page.keyboard.press('ArrowRight');
    expect(await focused(page)).toBe('tb-heading2');
    await page.keyboard.press('ArrowLeft');
    expect(await focused(page)).toBe('tb-link');
    expect(await tabIndexes(page)).toEqual([-1, -1, -1, -1, 0]);
    await page.keyboard.press('Escape');
    expect(await focused(page)).toBe('write-source');
    await page.close();
  });

  it('follows the text direction under RTL', async () => {
    const { page } = await open(markup(), { dir: 'rtl' });
    await page.focus('#tb-heading2');
    await page.keyboard.press('ArrowLeft');
    expect(await focused(page)).toBe('tb-bold');
    await page.close();
  });

  it('focuses the toolbar with its shortcut, which needs no function key', async () => {
    const { page } = await open(markup());
    await page.focus('#write-source');
    await page.keyboard.press('Alt+Shift+KeyT');
    expect(await focused(page)).toBe('tb-heading2');
    expect(await page.inputValue('#write-source')).toBe('');
    await page.close();
  });

  it('runs shortcuts in the source and from the toolbar, and Undo takes the edit back', async () => {
    const { page } = await open(markup());
    await select(page, 'write-source', 'Bring photo ID', 6, 14);
    await page.keyboard.press('ControlOrMeta+b');
    expect(await page.inputValue('#write-source')).toBe('Bring **photo ID**');
    await page.keyboard.press('ControlOrMeta+z');
    expect(await page.inputValue('#write-source')).toBe('Bring photo ID');

    await page.keyboard.press('ControlOrMeta+Alt+Digit2');
    expect(await page.inputValue('#write-source')).toBe('## Bring photo ID');

    await page.focus('#tb-bold');
    await page.keyboard.press('ControlOrMeta+Shift+Digit9');
    expect(await page.inputValue('#write-source')).toBe('- [ ] ## Bring photo ID');
    expect(await focused(page)).toBe('write-source');
    await page.close();
  });

  it('keeps a handled ⌘K from a page-wide listener, and lets it through when the shortcut is off', async () => {
    const listen = `<script>
      window.globalK = 0;
      window.addEventListener('keydown', (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'k') window.globalK++;
      });
    </script>`;
    const { page } = await open(markup() + listen);
    await select(page, 'write-source', 'the listing', 0, 11);
    await page.keyboard.press('ControlOrMeta+k');
    expect(await page.inputValue('#write-source')).toBe('[the listing](url)');
    const selected = await page.$eval('#write-source', (el) => {
      const textarea = el as HTMLTextAreaElement;
      return textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
    });
    expect(selected).toBe('url');
    expect(await page.evaluate(() => (window as unknown as TestWindow).globalK)).toBe(0);
    await page.close();

    const off = await open(markup(`shortcuts: { link: false, bold: 'ctrl+shift+b' }`) + listen);
    await select(off.page, 'write-source', 'the listing', 0, 11);
    await off.page.keyboard.press('ControlOrMeta+k');
    expect(await off.page.inputValue('#write-source')).toBe('the listing');
    expect(await off.page.evaluate(() => (window as unknown as TestWindow).globalK)).toBe(1);
    await off.page.keyboard.press('Control+Shift+KeyB');
    expect(await off.page.inputValue('#write-source')).toBe('**the listing**');
    await off.page.close();
  });

  it('scrolls the source and the preview together in split mode, both ways', async () => {
    const { page } = await open(markup('', 'split'));
    const long = Array.from({ length: 80 }, (_, i) => `Line ${i + 1}\n`).join('\n');
    await page.fill('#split-source', long);
    await settle(page);
    const ratio = (id: string) =>
      page.$eval(`#${id}`, (el) => el.scrollTop / (el.scrollHeight - el.clientHeight));

    await page.$eval('#split-source', (el) => {
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    });
    await settle(page);
    expect(await ratio('preview')).toBeCloseTo(0.5, 1);

    await page.$eval('#preview', (el) => {
      el.scrollTop = el.scrollHeight;
    });
    await settle(page);
    expect(await ratio('split-source')).toBeCloseTo(1, 1);
    await page.close();
  });

  it('keeps the source where it is when an edit levels the preview', async () => {
    const { page } = await open(markup('', 'split'));
    // A short preview range magnifies any rounding the source would pick up back.
    await page.$eval('#preview', (el) => {
      (el as HTMLElement).style.fontSize = '4px';
    });
    const lines = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) => `Line ${from + i}\n`).join('\n');
    await page.fill('#split-source', lines(1, 80));
    await settle(page);
    await page.$eval('#split-source', (el) => {
      el.scrollTop = 149;
    });
    await settle(page);
    const before = await page.$eval('#split-source', (el) => el.scrollTop);

    await page.$eval(
      '#split-source',
      (el, more) => {
        const textarea = el as HTMLTextAreaElement;
        const top = textarea.scrollTop;
        textarea.value += more;
        textarea.scrollTop = top;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      },
      lines(81, 40),
    );
    await settle(page);
    await settle(page);
    expect(await page.$eval('#split-source', (el) => el.scrollTop)).toBe(before);
    await page.close();
  });

  it('keeps the source where it is when an edit leaves the preview nothing to scroll', async () => {
    const { page } = await open(markup('', 'split'));
    const long = Array.from({ length: 80 }, (_, i) => `Line ${i + 1}\n`).join('\n');
    await page.fill('#split-source', long);
    await settle(page);
    await page.$eval('#split-source', (el) => {
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    });
    await settle(page);
    const before = await page.$eval('#split-source', (el) => el.scrollTop);
    expect(before).toBeGreaterThan(0);

    // Blank lines keep the source tall but render to almost nothing.
    await page.$eval('#split-source', (el) => {
      const textarea = el as HTMLTextAreaElement;
      const top = textarea.scrollTop;
      textarea.value = `x${'\n'.repeat(200)}`;
      textarea.scrollTop = top;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await settle(page);
    await settle(page);
    expect(await page.$eval('#preview', (el) => el.scrollHeight <= el.clientHeight)).toBe(true);
    expect(await page.$eval('#split-source', (el) => el.scrollTop)).toBe(before);
    await page.close();
  });
});
