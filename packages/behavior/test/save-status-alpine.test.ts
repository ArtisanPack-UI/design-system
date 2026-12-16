/**
 * SaveStatus (#156) through the Alpine adapter in Chromium, as Livewire
 * drives it: the server renders the state on the root, a morph changes it,
 * and the bound label, icon and live region follow. The state the page
 * loads with isn't announced; "Saved" is announced once across autosaves.
 */
import type { Page } from 'playwright';

import { close, morph, open, settle } from './browser';

/** The markup Livewire UI Components renders, with the state as attributes. */
const markup = (state: string, label: string, extra = '') => `
<span id="save" class="apui-save-status" data-scope="save-status" data-part="root" data-state="${state}" ${extra}
  x-data="apuiSaveStatus({ throttle: 0, locale: 'en' })">
  <span id="icon" data-scope="save-status" data-part="icon" x-html="icon"></span>
  <span id="label" data-scope="save-status" data-part="label" x-text="label">${label}</span>
  <span id="announcer" class="apui-sr-only" data-scope="save-status" data-part="announcer" role="status" x-text="announcement"></span>
</span>`;

const text = (page: Page, selector: string) =>
  page.$eval(selector, (el) => (el.textContent ?? '').trim());

afterAll(close);

describe('apuiSaveStatus (Alpine)', () => {
  it('follows morphs and announces changes of meaning only', async () => {
    const { page, errors } = await open(
      markup('saved', 'Saved', 'data-saved-at="2026-12-14T11:58:00Z"'),
    );
    expect(await text(page, '#label')).toMatch(/^Saved /);
    expect(await page.$eval('#icon', (el) => el.innerHTML)).toContain('M20 6 9 17l-5-5');
    expect(await text(page, '#announcer')).toBe('');

    await morph(page, '#save', markup('saving', 'Saving…'));
    expect(await text(page, '#label')).toBe('Saving…');
    expect(await text(page, '#announcer')).toBe('');

    await morph(page, '#save', markup('saved', 'Saved'));
    expect(await text(page, '#announcer')).toBe('');

    await morph(page, '#save', markup('error', "Couldn't save"));
    expect(await text(page, '#announcer')).toBe("Couldn't save");

    await morph(page, '#save', markup('offline', 'Offline', 'data-queued="2"'));
    expect(await text(page, '#label')).toBe('Offline · 2 changes waiting');
    expect(await text(page, '#announcer')).toBe('Offline');

    await morph(page, '#save', markup('saved', 'Saved'));
    expect(await text(page, '#label')).toBe('Saved');
    expect(await text(page, '#announcer')).toBe('Saved');
    expect(errors).toEqual([]);
    await page.close();
  });

  it('set() from script shows and announces a state', async () => {
    const { page, errors } = await open(markup('idle', 'All changes saved'));
    await page.evaluate(() => {
      const w = window as unknown as {
        Alpine: { $data(el: Element): { set(state: string, details?: object): void } };
      };
      w.Alpine.$data(document.querySelector('#save')!).set('conflict', {
        message: 'Sam edited this note',
      });
    });
    await settle(page);
    expect(await page.$eval('#save', (el) => el.getAttribute('data-state'))).toBe('conflict');
    expect(await text(page, '#label')).toBe('Sam edited this note');
    expect(await text(page, '#announcer')).toBe('Sam edited this note');
    expect(errors).toEqual([]);
    await page.close();
  });

  it("speaks through the page's Announcer and keeps its own region empty", async () => {
    const { page } = await open(
      `<div x-data="apuiAnnouncer({ delay: 10, clearAfter: 0 })" data-scope="announcer" data-part="root">
        <div id="polite" data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
        <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
      </div>` + markup('saved', 'Saved'),
    );
    await morph(page, '#save', markup('error', "Couldn't save"));
    await page.waitForTimeout(60);
    expect(await text(page, '#polite')).toBe("Couldn't save");
    expect(await text(page, '#announcer')).toBe('');
    await page.close();
  });
});
