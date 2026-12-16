/**
 * EventLog's store (#180, D-079): batched inserts at most once per
 * interval, newest first, capped; repeats grouped over the rate threshold;
 * pausing for any reason holds new rows behind a count; ids are taken once;
 * the strings and plurals; timers stop on destroy.
 */
import {
  createEventLog,
  eventLogClock,
  eventLogPlural,
  eventLogRows,
  eventLogSpan,
  eventLogStatus,
  EVENT_LOG_STRINGS,
  type EventLogEntry,
  type EventLogOptions,
} from '../src/data/event-log';
import { type TranslationCatalogue, translateStrings } from '../src/i18n';
import { BEHAVIOR_STRINGS } from '../src/strings';
import ar from '../lang/ar.json';

const T0 = Date.UTC(2026, 11, 14, 19, 46, 0);

/** A store on a fake clock: `tick(ms)` moves time and runs due timers in order. */
function harness(options: EventLogOptions = {}) {
  let clock = T0;
  let seq = 0;
  const timers = new Map<number, { at: number; cb: () => void }>();
  const store = createEventLog({
    ...options,
    now: () => clock,
    setTimeout: (cb, ms) => {
      seq += 1;
      timers.set(seq, { at: clock + ms, cb });
      return seq;
    },
    clearTimeout: (handle) => timers.delete(handle as number),
  });
  const tick = (ms: number) => {
    const end = clock + ms;
    for (;;) {
      const due = [...timers.entries()]
        .filter(([, t]) => t.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      clock = Math.max(clock, due[1].at);
      due[1].cb();
    }
    clock = end;
  };
  return { store, tick, timers, now: () => clock };
}

let n = 0;
const ev = (over: Partial<EventLogEntry> = {}, offset = 0): EventLogEntry => {
  n += 1;
  return {
    id: `e${n}`,
    time: T0 + offset,
    type: 'pageview',
    label: 'Page view',
    pluralLabel: 'page views',
    target: '/pricing',
    meta: ['US', 'Desktop'],
    icon: 'eye',
    ...over,
  };
};

beforeEach(() => {
  n = 0;
});

describe('batched inserts', () => {
  it('shows the first batch at once, then at most once per interval, newest first', () => {
    const { store, tick } = harness();
    store.push([ev({}, 1000), ev({ target: '/' }, 3000), ev({ target: '/docs' }, 2000)]);
    expect(store.getState().rows).toHaveLength(0);
    tick(0);
    expect(store.getState().rows.map((r) => r.target)).toEqual(['/', '/docs', '/pricing']);
    expect(store.getState().rows.every((r) => r.isNew)).toBe(true);

    store.push(ev({ target: '/a' }, 4000));
    tick(500);
    expect(store.getState().rows).toHaveLength(3);
    tick(500);
    expect(store.getState().rows[0]!.target).toBe('/a');
    // Only the latest batch is new; the highlight ends after a second.
    expect(
      store
        .getState()
        .rows.filter((r) => r.isNew)
        .map((r) => r.target),
    ).toEqual(['/a']);
    tick(1000);
    expect(store.getState().rows.some((r) => r.isNew)).toBe(false);
  });

  it('keeps at most cap rows', () => {
    const { store, tick } = harness({ cap: 5, groupAbove: 1000 });
    store.push(Array.from({ length: 8 }, (_, i) => ev({ target: `/p${i}` }, i * 10)));
    tick(0);
    expect(store.getState().rows.map((r) => r.target)).toEqual(['/p7', '/p6', '/p5', '/p4', '/p3']);
  });

  it('takes each id once and skips entries without an id or a time', () => {
    const { store, tick } = harness();
    const first = ev();
    store.push([first, { ...first }, { ...ev(), id: '' }, { ...ev(), time: 'not a date' }]);
    store.push(first);
    tick(0);
    expect(store.getState().rows.map((r) => r.id)).toEqual([first.id]);
  });

  it('keeps data as text: non-string fields are dropped, never passed through', () => {
    const { store, tick } = harness();
    store.push({
      ...ev(),
      label: { toString: () => '<b>x</b>' } as unknown as string,
      meta: ['US', 5 as unknown as string, {} as unknown as string],
    });
    tick(0);
    const row = store.getState().rows[0]!;
    expect(row.label).toBe('');
    expect(row.meta).toEqual(['US', '5']);
  });
});

describe('grouping repeats', () => {
  it('groups repeats on the same target within the window once the rate is over groupAbove', () => {
    const { store, tick } = harness({ groupAbove: 5 });
    store.push(Array.from({ length: 10 }, (_, i) => ev({ target: '/pricing' }, i * 500)));
    tick(0);
    const rows = store.getState().rows;
    expect(store.getState().grouping).toBe(true);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: 'group', count: 10, label: '+10 page views' });
    expect(eventLogSpan(rows[0]!)).toBe('last 5s');
  });

  it('never rewrites a single row already on screen, but a group on screen keeps gathering', () => {
    const { store, tick } = harness({ groupAbove: 5 });
    store.push(ev({ target: '/pricing' }, 0));
    tick(0);
    expect(store.getState().rows[0]!.kind).toBe('event');
    store.push(Array.from({ length: 8 }, (_, i) => ev({ target: '/pricing' }, 1000 + i * 100)));
    tick(1000);
    let rows = store.getState().rows;
    expect(rows.map((r) => [r.kind, r.count])).toEqual([
      ['group', 8],
      ['event', 1],
    ]);
    const groupId = rows[0]!.id;
    store.push(Array.from({ length: 3 }, (_, i) => ev({ target: '/pricing' }, 3000 + i * 100)));
    tick(1000);
    rows = store.getState().rows;
    expect(rows[0]).toMatchObject({ id: groupId, kind: 'group', count: 11, isNew: true });
    expect(rows).toHaveLength(2);
  });

  it('keeps different targets and events apart, and a custom key decides', () => {
    const { store, tick } = harness({ groupAbove: 1 });
    store.push([
      ev({ target: '/a' }, 0),
      ev({ target: '/a' }, 100),
      ev({ target: '/b' }, 200),
      ev({ type: 'goal', label: 'Goal completed', target: '/a' }, 300),
      ev({ target: '/c', key: 'same' }, 400),
      ev({ target: '/d', key: 'same' }, 500),
    ]);
    tick(0);
    expect(store.getState().rows.map((r) => [r.target, r.count])).toEqual([
      ['/c', 2],
      ['/a', 1],
      ['/b', 1],
      ['/a', 2],
    ]);
  });

  it('picks the plural form by count and locale', () => {
    const { store, tick } = harness({ groupAbove: 1, locale: 'ru' });
    store.push(
      Array.from({ length: 3 }, (_, i) =>
        ev({ pluralLabel: { one: 'просмотр', few: 'просмотра', many: 'просмотров' } }, i),
      ),
    );
    tick(0);
    expect(store.getState().rows[0]!.label).toBe('+3 просмотра');
  });

  it('does not group under the rate', () => {
    const { store, tick } = harness();
    store.push([ev({}, 0), ev({}, 100)]);
    tick(0);
    expect(store.getState().grouping).toBe(false);
    expect(store.getState().rows).toHaveLength(2);
  });
});

describe('pausing', () => {
  it('holds rows for any reason, counts them, and lets them in when nothing holds', () => {
    const { store, tick } = harness();
    store.pause('pointer');
    store.pause('focus');
    store.push([ev(), ev()]);
    tick(5000);
    expect(store.getState()).toMatchObject({ rows: [], pending: 2, paused: true });
    expect(store.getState().pausedBy).toEqual(['pointer', 'focus']);
    store.resume('pointer');
    tick(1000);
    expect(store.getState().rows).toHaveLength(0);
    store.resume('focus');
    tick(1000);
    expect(store.getState()).toMatchObject({ pending: 0, paused: false });
    expect(store.getState().rows).toHaveLength(2);
  });

  it('showNew lifts every reason and shows the waiting rows at once', () => {
    const { store } = harness();
    store.pause('user');
    store.pause('pointer');
    store.push(ev());
    store.showNew();
    expect(store.getState()).toMatchObject({ paused: false, pending: 0 });
    expect(store.getState().rows).toHaveLength(1);
  });

  it('keeps at most cap rows waiting, but counts every event', () => {
    const { store } = harness({ cap: 3, groupAbove: 10_000 });
    store.pause();
    store.push(Array.from({ length: 10 }, (_, i) => ev({ target: `/p${i}` }, i)));
    expect(store.getState().pending).toBe(10);
    store.showNew();
    expect(store.getState().rows.map((r) => r.target)).toEqual(['/p9', '/p8', '/p7']);
  });

  it('ignores a resume for a reason that is not holding it', () => {
    const { store } = harness();
    store.pause('user');
    store.resume('pointer');
    expect(store.getState().paused).toBe(true);
  });
});

describe('rate and status', () => {
  it('counts events a minute and lets the rate fall back once they stop', () => {
    const { store, tick } = harness();
    store.push(Array.from({ length: 24 }, (_, i) => ev({ target: `/p${i}` }, i)));
    tick(0);
    // 24 seen in the first 10 s reads as 144 a minute; the 5 s refresh brings it down to 24 over 55 s.
    expect(store.getState().rate).toBe(144);
    tick(55_000);
    expect(store.getState().rate).toBe(Math.round((24 * 60) / 55));
    tick(10_000);
    expect(store.getState().rate).toBe(0);
  });

  it('words the status for the rate, grouping and each pause', () => {
    const base = { paused: false, pausedBy: [], pending: 0, rate: 24, grouping: false };
    expect(eventLogStatus(base)).toBe('About 24 events a minute');
    expect(eventLogStatus({ ...base, rate: 1 })).toBe('About 1 event a minute');
    expect(eventLogStatus({ ...base, rate: 0 })).toBe('Waiting for events');
    expect(eventLogStatus({ ...base, rate: 140, grouping: true })).toBe(
      'About 140 events a minute · grouping repeats',
    );
    expect(eventLogStatus({ ...base, paused: true, pausedBy: ['pointer'], pending: 8 })).toBe(
      'Paused while you read · 8 new',
    );
    expect(eventLogStatus({ ...base, paused: true, pausedBy: ['focus', 'user'], pending: 0 })).toBe(
      'Paused',
    );
    expect(eventLogStatus({ ...base, rate: 1240 }, {}, 'de-DE')).toBe(
      'About 1.240 events a minute',
    );
  });

  it('uses a translated base string for every count when no plural form is given', () => {
    expect(eventLogPlural({ showNew: '{count} neue · Anzeigen' }, 'showNew', 1, 'de')).toBe(
      '1 neue · Anzeigen',
    );
    expect(eventLogPlural(undefined, 'showNew', 1)).toBe('1 new event · Show');
    expect(eventLogPlural({ showNewFew: '{count} nowe' }, 'showNew', 3, 'pl')).toBe('3 nowe');
  });

  it('formats times in the locale and time zone, and survives a bad zone', () => {
    expect(eventLogClock(T0, 'en-US', 'America/Chicago')).toBe('1:46:00 PM');
    expect(() => eventLogClock(T0, 'en-US', 'Not/AZone')).not.toThrow();
  });

  it('has every string the status and buttons need', () => {
    for (const name of ['label', 'pause', 'resume', 'showNew', 'empty', 'group', 'groupSpan']) {
      expect(EVENT_LOG_STRINGS).toHaveProperty(name);
    }
  });
});

describe('lifecycle', () => {
  it('notifies subscribers and stops every timer on destroy', () => {
    const { store, timers } = harness();
    const seen: number[] = [];
    const off = store.subscribe((state) => seen.push(state.rows.length));
    store.push(ev());
    expect(seen.length).toBeGreaterThan(0);
    off();
    store.destroy();
    expect(timers.size).toBe(0);
    store.push(ev());
    expect(store.getState().pending).toBe(1);
  });

  it('trims the rows when the cap shrinks', () => {
    const { store, tick } = harness({ groupAbove: 1000 });
    store.push(Array.from({ length: 6 }, (_, i) => ev({ target: `/p${i}` }, i)));
    tick(0);
    store.setOptions({ cap: 2 });
    expect(store.getState().rows).toHaveLength(2);
  });
});

describe('eventLogRows', () => {
  it('gives the first rows for a server render: newest first, capped, none new, nothing grouped', () => {
    const rows = eventLogRows(
      Array.from({ length: 4 }, (_, i) => ev({ target: '/same' }, i * 10)),
      { cap: 3 },
    );
    expect(rows.map((r) => [r.kind, r.isNew])).toEqual([
      ['event', false],
      ['event', false],
      ['event', false],
    ]);
    expect(rows[0]!.time).toBe(T0 + 30);
  });
});

describe('seeding', () => {
  it('shows the first batch as rendered: never grouped, never counted toward the rate', () => {
    const { store } = harness({ groupAbove: 60 });
    store.seed(Array.from({ length: 50 }, (_, i) => ev({}, i * 3000)));
    const state = store.getState();
    expect(state.rows).toHaveLength(50);
    expect(state.rows.every((row) => row.kind === 'event' && !row.isNew)).toBe(true);
    expect(state.rate).toBe(0);
    expect(state.grouping).toBe(false);
    expect(state.pending).toBe(0);
    expect(eventLogStatus(state)).toBe(EVENT_LOG_STRINGS.waiting);
  });

  it('shows the seed while paused and holds only what comes later', () => {
    const { store, tick } = harness();
    store.pause('user');
    store.seed([ev({}, 0), ev({}, 10)]);
    expect(store.getState().rows).toHaveLength(2);
    store.push(ev({}, 20));
    tick(2000);
    expect(store.getState().rows).toHaveLength(2);
    expect(store.getState().pending).toBe(1);
  });
});

describe('untrusted entries', () => {
  it('drops events dated more than five minutes ahead, so they cannot pin the top', () => {
    const { store, tick } = harness({ cap: 5 });
    store.push(Array.from({ length: 5 }, () => ev({}, 8.64e15 - T0)));
    store.push(ev({}, 4 * 60_000));
    store.push(ev({}, 6 * 60_000));
    tick(2000);
    expect(store.getState().rows.map((row) => row.time)).toEqual([T0 + 4 * 60_000]);
  });

  it('never shows an id twice, even when a poll is longer than the remembered ids', () => {
    const { store, tick } = harness({ cap: 10 });
    const poll = Array.from({ length: 50 }, (_, i) => ev({ id: `p${i}`, target: `/${i}` }, i));
    store.push(poll);
    tick(2000);
    store.push(poll);
    store.push(poll);
    tick(2000);
    const ids = store.getState().rows.map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(store.getState().pending).toBe(0);
  });

  it.each([150, 500])(
    'counts exactly one new event per poll when the app passes the latest %i, newest first',
    (size) => {
      const { store } = harness();
      store.pause('user');
      const all: EventLogEntry[] = [];
      const latest = () => all.slice(-size).reverse();
      for (let i = 0; i < size; i += 1) all.push(ev({ id: `q${i}` }, i));
      store.push(latest());
      const start = store.getState().pending;
      for (let poll = 1; poll <= 120; poll += 1) {
        all.push(ev({ id: `q${size + poll}` }, size + poll));
        store.push(latest());
        expect(store.getState().pending).toBe(start + poll);
      }
    },
  );

  it('takes a flood in cheaply, counting every event but working through the newest only', () => {
    const { store, tick } = harness({ cap: 50 });
    const flood = Array.from({ length: 200_000 }, (_, i) =>
      ev({ id: `f${i}`, target: `/${i % 7}` }, i % 60_000),
    );
    const start = performance.now();
    store.push(flood);
    expect(performance.now() - start).toBeLessThan(3000);
    expect(store.getState().pending).toBe(200_000);
    tick(2000);
    expect(store.getState().rows.length).toBeLessThanOrEqual(50);
  });
});

describe('Laravel-style locales', () => {
  it('uses the Portuguese rules and digits for pt_BR', () => {
    expect(eventLogPlural(undefined, 'rate', 1000, 'pt_BR')).toBe('About 1.000 events a minute');
  });
});

describe('Arabic plural forms (D-093)', () => {
  const strings = translateStrings(BEHAVIOR_STRINGS, ar as TranslationCatalogue).eventLog;

  it('picks the form for the count from a |-separated translation', () => {
    expect(eventLogPlural(strings, 'rate', 2, 'ar')).toBe('نحو حدثين في الدقيقة');
    expect(eventLogPlural(strings, 'rate', 11, 'ar')).toBe(
      `نحو ${new Intl.NumberFormat('ar').format(11)} حدثًا في الدقيقة`,
    );
  });
});
