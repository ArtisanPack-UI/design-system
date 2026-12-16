/**
 * DatePicker's comparison range (D-072, #174) through the Alpine adapter: the
 * range drawn beside the value, named in each day, picked by click or by
 * keyboard in two picks or one (matchLength), and the pure helpers. React and
 * Vue run the same definition: see date-picker-frameworks.test.ts.
 */
import type { Page } from 'playwright';

import { close, data, open, setData, settle } from './browser';
import { markup } from './date-picker-markup';
import {
  comparisonDayState,
  parseIso,
  pickComparison,
  rangeLength,
  toIso,
} from '../src/widgets/date-picker';

const d = (iso: string) => parseIso(iso)!;
const iso = (dates: ReturnType<typeof pickComparison>) => dates.map((date) => toIso(date));

const comparisonDays = (page: Page) =>
  page.$$eval('[data-part="table-cell-trigger"][data-comparison]', (els) =>
    els.map((el) => el.getAttribute('data-value')),
  );

async function openCalendar(page: Page) {
  await page.click('#dp-trigger');
  await settle(page);
}

afterAll(close);

describe('comparison range helpers', () => {
  it('places a day in, at the start or at the end of the range', () => {
    const range = [d('2026-10-20'), d('2026-10-31')];
    expect(comparisonDayState(d('2026-10-25'), range)).toEqual({
      inComparison: true,
      comparisonStart: false,
      comparisonEnd: false,
    });
    expect(comparisonDayState(d('2026-10-20'), range).comparisonStart).toBe(true);
    expect(comparisonDayState(d('2026-10-31'), range).comparisonEnd).toBe(true);
    expect(comparisonDayState(d('2026-11-01'), range).inComparison).toBe(false);
    // Reversed and one-day ranges.
    expect(comparisonDayState(d('2026-10-25'), [range[1]!, range[0]!]).inComparison).toBe(true);
    expect(comparisonDayState(d('2026-10-20'), [d('2026-10-20')])).toEqual({
      inComparison: true,
      comparisonStart: true,
      comparisonEnd: true,
    });
    expect(comparisonDayState(d('2026-10-20'), undefined).inComparison).toBe(false);
  });

  it('counts a range in days, both ends included', () => {
    expect(rangeLength([d('2026-11-17'), d('2026-12-14')])).toBe(28);
    expect(rangeLength([d('2026-03-01'), d('2026-03-31')])).toBe(31);
    expect(rangeLength([d('2026-11-17')])).toBe(0);
    expect(rangeLength([])).toBe(0);
  });

  it('picks in two steps, in either order, and starts over on a third', () => {
    expect(iso(pickComparison([], d('2026-10-20')))).toEqual(['2026-10-20']);
    expect(iso(pickComparison([d('2026-10-20')], d('2026-10-31')))).toEqual([
      '2026-10-20',
      '2026-10-31',
    ]);
    expect(iso(pickComparison([d('2026-10-31')], d('2026-10-20')))).toEqual([
      '2026-10-20',
      '2026-10-31',
    ]);
    expect(iso(pickComparison([d('2026-10-20'), d('2026-10-31')], d('2026-10-05')))).toEqual([
      '2026-10-05',
    ]);
  });

  it('picks a whole range of the same length in one step', () => {
    expect(iso(pickComparison([], d('2026-10-20'), 28))).toEqual(['2026-10-20', '2026-11-16']);
    expect(iso(pickComparison([], d('2026-12-20'), 14))).toEqual(['2026-12-20', '2027-01-02']);
  });

  it('refuses a whole-range pick that would take in a day it may not', () => {
    const before = [d('2026-10-01'), d('2026-10-03')];
    const notThe22nd = (day: { toString(): string }) => day.toString() !== '2026-10-22';
    expect(iso(pickComparison(before, d('2026-10-20'), 7, notThe22nd))).toEqual([
      '2026-10-01',
      '2026-10-03',
    ]);
    expect(iso(pickComparison(before, d('2026-10-23'), 7, notThe22nd))).toEqual([
      '2026-10-23',
      '2026-10-29',
    ]);
  });
});

describe('comparison range (Alpine)', () => {
  it('leaves a picker without a comparison unchanged', async () => {
    const { page } = await open(markup("{ locale: 'en-US', value: '2026-11-12' }"));
    expect(await comparisonDays(page)).toEqual([]);
    expect(await page.$eval('#dp', (el) => el.hasAttribute('data-selecting'))).toBe(false);
    expect(
      await page.$eval('[data-part="table-cell-trigger"][data-value="2026-11-12"]', (el) =>
        el.getAttribute('aria-label'),
      ),
    ).not.toMatch(/comparison/);
    await page.close();
  });

  it('draws the comparison beside the value, named in each day', async () => {
    const { page, errors } = await open(
      markup(
        "{ locale: 'en-US', mode: 'range', value: ['2026-11-15', '2026-11-21'], comparison: ['2026-11-08', '2026-11-16'], labels: { comparison: 'période de comparaison' } }",
        { range: true },
      ),
    );
    expect(await comparisonDays(page)).toHaveLength(9);
    const day = (value: string) =>
      page.$eval(`[data-part="table-cell-trigger"][data-value="${value}"]`, (el) => ({
        label: el.getAttribute('aria-label'),
        start: el.hasAttribute('data-comparison-start'),
        end: el.hasAttribute('data-comparison-end'),
        inRange: el.hasAttribute('data-in-range'),
      }));
    expect(await day('2026-11-08')).toMatchObject({ start: true, end: false, inRange: false });
    expect((await day('2026-11-08')).label).toMatch(/, période de comparaison$/);
    // Where the two overlap, a day is in both: the value's fill and the comparison's edge.
    expect(await day('2026-11-16')).toMatchObject({ end: true, inRange: true });
    expect((await day('2026-11-18')).label).not.toMatch(/comparaison/);
    // A new comparison from outside (the server) shows at once.
    await setData(page, '#dp', 'comparison', ['2026-11-01', '2026-11-02']);
    await settle(page);
    expect(await comparisonDays(page)).toEqual(['2026-11-01', '2026-11-02']);
    await setData(page, '#dp', 'comparison', []);
    await settle(page);
    expect(await comparisonDays(page)).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('picks the comparison in two clicks without touching the value', async () => {
    const { page } = await open(
      `<div id="events" x-data x-on:comparison-change="$el.dataset.last = JSON.stringify($event.detail.value)"></div>` +
        markup(
          "{ locale: 'en-US', mode: 'range', value: ['2026-11-17', '2026-11-20'], selecting: 'comparison' }",
          { range: true },
        ),
    );
    expect(await page.$eval('#dp', (el) => el.getAttribute('data-selecting'))).toBe('comparison');
    await openCalendar(page);
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-10"]');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual(['2026-11-10']);
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-05"]');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual(['2026-11-05', '2026-11-10']);
    expect(await data(page, '#dp', 'value')).toEqual(['2026-11-17', '2026-11-20']);
    expect(await comparisonDays(page)).toHaveLength(6);
    // The calendar stays open for another try.
    expect(await page.$eval('#dp-content', (el) => el.hasAttribute('hidden'))).toBe(false);
    await page.close();
  });

  it('picks a range of the same length from the keyboard', async () => {
    const { page } = await open(
      markup(
        "{ locale: 'en-US', mode: 'range', value: ['2026-11-17', '2026-11-20'], selecting: 'comparison', matchLength: true }",
        { range: true },
      ),
    );
    await openCalendar(page);
    await page.focus('[data-part="table-cell-trigger"][data-value="2026-11-17"]');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual(['2026-11-10', '2026-11-13']);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press(' ');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual(['2026-11-09', '2026-11-12']);
    expect(await data(page, '#dp', 'value')).toEqual(['2026-11-17', '2026-11-20']);
    // Back to picking the value: a click sets the value again.
    await setData(page, '#dp', 'selecting', 'range');
    await settle(page);
    expect(await page.$eval('#dp', (el) => el.hasAttribute('data-selecting'))).toBe(false);
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-02"]');
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-03"]');
    await settle(page);
    expect(await data(page, '#dp', 'value')).toEqual(['2026-11-02', '2026-11-03']);
    expect(await data(page, '#dp', 'comparison')).toEqual(['2026-11-09', '2026-11-12']);
    await page.close();
  });

  it('refuses a same-length pick that runs past max or over an unavailable day', async () => {
    const { page } = await open(
      markup(
        "{ locale: 'en-US', mode: 'range', value: ['2026-11-17', '2026-11-20'], selecting: 'comparison', matchLength: true, max: '2026-11-25', disabledDates: ['2026-11-10'] }",
        { range: true },
      ),
    );
    await openCalendar(page);
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-08"]');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual([]);
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-24"]');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual([]);
    await page.click('[data-part="table-cell-trigger"][data-value="2026-11-03"]');
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual(['2026-11-03', '2026-11-06']);
    await page.close();
  });

  it('says each comparison pick, and a refused one, through the Announcer', async () => {
    const { page } = await open(
      `<div x-data="apuiAnnouncer({ delay: 10, clearAfter: 0 })" data-scope="announcer" data-part="root">
        <div id="polite" data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
        <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
      </div>
      <div id="events" x-data x-on:comparison-change="$el.dataset.count = Number($el.dataset.count ?? 0) + 1"></div>` +
        markup(
          "{ locale: 'en-US', mode: 'range', value: ['2026-11-17', '2026-11-20'], selecting: 'comparison' }",
          { range: true },
        ),
    );
    const polite = () => page.$eval('#polite', (el) => el.textContent?.trim() ?? '');
    await openCalendar(page);
    await page.focus('[data-part="table-cell-trigger"][data-value="2026-11-17"]');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    expect(await polite()).toBe('Comparison range starts November 10, 2026');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    expect(await polite()).toBe('Comparison range: November 10, 2026 to November 12, 2026');
    await page.close();
  });

  it('says why a same-length pick was refused, and reports no change', async () => {
    const { page } = await open(
      `<div x-data="apuiAnnouncer({ delay: 10, clearAfter: 0 })" data-scope="announcer" data-part="root">
        <div id="polite" data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
        <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
      </div>
      <div id="events" x-data x-on:comparison-change="$el.dataset.count = Number($el.dataset.count ?? 0) + 1"></div>` +
        markup(
          "{ locale: 'en-US', mode: 'range', value: ['2026-11-17', '2026-11-20'], selecting: 'comparison', matchLength: true, max: '2026-11-25', labels: { comparisonRefused: 'Too far' } }",
          { range: true },
        ),
    );
    await openCalendar(page);
    await page.focus('[data-part="table-cell-trigger"][data-value="2026-11-17"]');
    // Down a week to the 24th: four days from there run past max.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    expect(await page.$eval('#polite', (el) => el.textContent?.trim())).toBe('Too far');
    expect(await page.$eval('#events', (el) => el.getAttribute('data-count'))).toBeNull();
    expect(await data(page, '#dp', 'comparison')).toEqual([]);
    await page.close();
  });

  it("doesn't mark another month's filler days", async () => {
    const { page } = await open(
      markup(
        "{ locale: 'en-US', mode: 'range', value: ['2026-11-15', '2026-11-21'], comparison: ['2026-11-28', '2026-12-03'] }",
        { range: true },
      ),
    );
    expect(await comparisonDays(page)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
    expect(
      await page.$$eval('[data-part="table-cell-trigger"][data-outside-range]', (els) =>
        els.map((el) => el.getAttribute('data-value')),
      ),
    ).toContain('2026-12-03');
    expect(
      await page.$$eval('[data-part="table-cell-trigger"][data-outside-range]', (els) =>
        els.some((el) => /comparison/.test(el.getAttribute('aria-label') ?? '')),
      ),
    ).toBe(false);
    await page.close();
  });

  it('never picks an unavailable day', async () => {
    const { page } = await open(
      markup(
        "{ locale: 'en-US', mode: 'range', value: ['2026-11-17', '2026-11-20'], selecting: 'comparison', disabledDates: ['2026-11-10'] }",
        { range: true },
      ),
    );
    await openCalendar(page);
    await page.$eval('[data-part="table-cell-trigger"][data-value="2026-11-10"]', (el) =>
      (el as HTMLElement).click(),
    );
    await settle(page);
    expect(await data(page, '#dp', 'comparison')).toEqual([]);
    await page.close();
  });
});
