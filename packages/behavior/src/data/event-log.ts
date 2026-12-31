/**
 * EventLog's store (#180, G23, D-079): a capped, newest-first log of live
 * events that stays readable at any rate.
 *
 * - **Batched inserts.** `push()` queues events; they reach `rows` at most
 *   once per `interval` (1000 ms), all together, newest first, each marked
 *   `isNew` for `highlight` ms (the CSS fades it, instantly under reduced
 *   motion).
 * - **Grouped repeats.** Over `groupAbove` events a minute (60), repeats of
 *   the same event on the same target (`key`, else `type` and `target`)
 *   within `groupWindow` ms (10 s) become one group row, "+12 page views",
 *   which keeps gathering while the repeats keep coming. Rows already on
 *   screen are never rewritten into a group.
 * - **Pausing.** `pause(reason)` holds new events back for as long as any
 *   reason holds: `user` (the Pause button), `pointer` (hovering the list)
 *   or `focus` (focus inside it, for rows that hold something focusable). Held events wait; `pending` counts them
 *   for "8 new events · Show", and `showNew()` lets them in at once.
 * - **Bounded.** At most `cap` rows (50) are kept, and at most `cap` rows
 *   wait while paused (older waiting ones drop; `pending` still counts
 *   them). The rate is counted in one-second buckets over the last minute.
 *   One push takes in at most its newest `cap × 20` events (the rest only
 *   count toward `pending`), so a flood stays cheap; servers should still
 *   limit each push.
 * - **Untrusted times.** An event dated more than five minutes past now is
 *   dropped, so a forged future time can't pin rows to the top. Servers
 *   send the time they received an event, not the visitor's clock.
 * - **Seeding.** `seed()` shows a first batch as is: newest first, capped,
 *   never grouped, never counted toward the rate, and shown even while
 *   paused, so a server's first render stays exactly as it was rendered.
 *
 * It holds data only and never touches the DOM, so the DOM controller
 * (`attachEventLog`, Alpine `apuiEventLog`) and React and Vue
 * (`useEventLog`) share it. Every text it produces is plain text: event
 * names, pages and targets are visitor-controlled, so a renderer must set
 * them as text, never as HTML. The log is a list, not a live region: new
 * rows are never announced (analytics#163).
 */
import { formatNumber } from './number';
import { normalizeLocale, pluralForm } from '../i18n';

/** One event as the app passes it in. Only what's shown: no visitor ids, IPs or user agents. */
export interface EventLogEntry {
  /** Unique per event. */
  id: string | number;
  /** When it happened: ISO, epoch ms or a `Date`. */
  time: string | number | Date;
  /** The event's kind, such as `pageview`, for the default group key and the row's `data-type`. */
  type: string;
  /** What happened, translated: "Page view", "Goal completed". */
  label: string;
  /**
   * The group's word for several, such as "page views", or one per plural
   * category ({ one, few, many, other }) for languages with more forms.
   * Without it a group repeats `label`.
   */
  pluralLabel?: string | Partial<Record<Intl.LDMLPluralRule, string>>;
  /** The page, event name or goal it's about: "/pricing", "video_play · /features". */
  target?: string;
  /** Short facts after it, such as the country code and the device class. */
  meta?: string[];
  /** An icon name from the icon set. */
  icon?: string;
  /** What counts as a repeat. @defaultValue `${type}\u0000${target}` */
  key?: string;
}

/** A row in the log: one event, or a group of repeats. */
export interface EventLogRow {
  /** Stable while the row is shown; a group keeps the id of the event that started it. */
  id: string;
  kind: 'event' | 'group';
  /** The newest event's time, epoch ms. */
  time: number;
  /** The oldest grouped event's time, epoch ms (a group's span starts here). */
  since: number;
  /** How many events the row stands for (1 for an event). */
  count: number;
  type: string;
  key: string;
  /** The event's label, or a group's "+12 page views". */
  label: string;
  target?: string;
  meta: string[];
  icon?: string;
  /** Inserted in the last `highlight` ms. */
  isNew: boolean;
}

/** Why the log is holding events back. */
export type EventLogPauseReason = 'user' | 'pointer' | 'focus';

/** A snapshot of the log. */
export interface EventLogState {
  /** Shown, newest first. */
  rows: EventLogRow[];
  /** Events waiting behind "N new events" (all of them, even past the cap). */
  pending: number;
  paused: boolean;
  /** Every reason holding it, in pause order. */
  pausedBy: EventLogPauseReason[];
  /** Events a minute, over the last minute. */
  rate: number;
  /** Whether repeats are being grouped (the rate is over `groupAbove`). */
  grouping: boolean;
}

/** The built-in strings. Plural ones also take `Zero`, `One`, `Two`, `Few` and `Many` forms (rateOne, …). */
export const EVENT_LOG_STRINGS = {
  label: 'Recent events, newest first',
  pause: 'Pause updates',
  resume: 'Resume',
  rate: 'About {count} events a minute',
  rateOne: 'About {count} event a minute',
  waiting: 'Waiting for events',
  grouping: '{status} · grouping repeats',
  paused: 'Paused',
  pausedNew: 'Paused · {count} new',
  reading: 'Paused while you read',
  readingNew: 'Paused while you read · {count} new',
  showNew: '{count} new events · Show',
  showNewOne: '{count} new event · Show',
  group: '+{count} {label}',
  groupSpan: 'last {duration}',
  empty: 'No events yet. New ones appear here as they happen.',
} as const;

/** Replacement strings, by name; plural names may add a category suffix (`rateFew`). */
export type EventLogStrings = Partial<Record<string, string>>;

/** The store's options. */
export interface EventLogOptions {
  /** Rows kept. @defaultValue 50 */
  cap?: number;
  /** Least ms between two inserts. @defaultValue 1000 */
  interval?: number;
  /** Events a minute over which repeats group. @defaultValue 60 */
  groupAbove?: number;
  /** How far apart repeats can be and still group, in ms. @defaultValue 10000 */
  groupWindow?: number;
  /** How long a new row is marked new, in ms. @defaultValue 1000 */
  highlight?: number;
  /** BCP 47 locale for numbers and times. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Replacement strings. */
  strings?: EventLogStrings;
  /** The clock, for tests. */
  now?: () => number;
  /** Timers, for tests. */
  setTimeout?: (callback: () => void, ms: number) => unknown;
  clearTimeout?: (handle: unknown) => void;
}

/** The store. */
export interface EventLogStore {
  getState(): EventLogState;
  /** Calls `listener` after every change; returns the unsubscribe. */
  subscribe(listener: (state: EventLogState) => void): () => void;
  /** Queues events (any order); they're shown at the next insert. An id already taken in is skipped. */
  push(entries: EventLogEntry | ReadonlyArray<EventLogEntry>): void;
  /**
   * Shows a first batch at once, as `eventLogRows` renders it: newest first,
   * capped, not new, not grouped and not counted toward the rate. Shown even
   * while paused; later pushes wait as usual.
   */
  seed(entries: ReadonlyArray<EventLogEntry>): void;
  /** Holds new events back for `reason` (default `user`). */
  pause(reason?: EventLogPauseReason): void;
  /** Lifts `reason` (default `user`); with nothing left holding it, waiting events come in. */
  resume(reason?: EventLogPauseReason): void;
  /** Lifts every reason and shows what's waiting now; `highlight: false` shows it without marking it new. */
  showNew(options?: { highlight?: boolean }): void;
  /** Changes options; rows already shown are kept. */
  setOptions(options: EventLogOptions): void;
  /** Stops every timer. */
  destroy(): void;
}

const DEFAULTS = { cap: 50, interval: 1000, groupAbove: 60, groupWindow: 10_000, highlight: 1000 };
const MINUTE = 60_000;
/** How far past now an event's time may be before it's dropped as forged or broken. */
export const EVENT_LOG_MAX_SKEW = 5 * MINUTE;
/** One push takes in at most this many times `cap` events; the rest only count toward `pending`. */
const PUSH_LIMIT = 20;
/** The most ids the store remembers, whatever the batch size. */
const SEEN_LIMIT = 10_000;
const RATE_TICK = 5000;
const PLURAL_SUFFIX: Record<Intl.LDMLPluralRule, string> = {
  zero: 'Zero',
  one: 'One',
  two: 'Two',
  few: 'Few',
  many: 'Many',
  other: '',
};

/** A locale `Intl` accepts, else `undefined`. */
function safeLocale(locale: string | undefined): string | undefined {
  const tag = normalizeLocale(locale);
  if (!tag) return undefined;
  try {
    return Intl.PluralRules.supportedLocalesOf(tag).length ? tag : undefined;
  } catch {
    return undefined;
  }
}

/** Fills `{name}` placeholders. */
function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? (values[name] ?? match) : match,
  );
}

/** A string by name, the caller's first, then the built-in one. */
export function eventLogString(strings: EventLogStrings | undefined, name: string): string {
  const own = strings?.[name];
  if (typeof own === 'string' && own !== '') return own;
  return (EVENT_LOG_STRINGS as Record<string, string>)[name] ?? '';
}

/** A plural string: `name` plus the count's category suffix, else `name`; `{count}` filled. */
export function eventLogPlural(
  strings: EventLogStrings | undefined,
  name: string,
  count: number,
  locale?: string,
  values: Record<string, string> = {},
  pluralLocale?: string,
): string {
  const loc = safeLocale(locale);
  const language = safeLocale(pluralLocale) ?? loc;
  const suffix = PLURAL_SUFFIX[new Intl.PluralRules(language).select(count)];
  const own = suffix ? strings?.[name + suffix] : undefined;
  const builtIn = suffix ? (EVENT_LOG_STRINGS as Record<string, string>)[name + suffix] : undefined;
  // The caller's own forms win over the built-in English ones; an English `One` never shadows a translated base.
  const text =
    typeof own === 'string' && own !== ''
      ? own
      : typeof strings?.[name] === 'string' && strings[name] !== ''
        ? (strings[name] as string)
        : (builtIn ?? eventLogString(strings, name));
  return fill(pluralForm(text, count, language), {
    ...values,
    count: new Intl.NumberFormat(loc).format(count),
  });
}

/** An entry's time as epoch ms, or `null`. */
export function eventLogTime(value: EventLogEntry['time']): number | null {
  const time =
    value instanceof Date
      ? value.getTime()
      : typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Date.parse(value)
          : NaN;
  return Number.isFinite(time) && Math.abs(time) <= 8.64e15 ? time : null;
}

/** The text a row's time shows, such as 1:46:05 PM, in the locale and time zone. */
export function eventLogClock(time: number, locale?: string, timeZone?: string): string {
  const options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  };
  try {
    return new Intl.DateTimeFormat(safeLocale(locale), { ...options, timeZone }).format(time);
  } catch {
    return new Intl.DateTimeFormat(safeLocale(locale), options).format(time);
  }
}

/** A group's span, "last 10s", from its oldest to its newest event. */
export function eventLogSpan(
  row: Pick<EventLogRow, 'since' | 'time'>,
  strings?: EventLogStrings,
  locale?: string,
): string {
  const seconds = Math.max(1, Math.round((row.time - row.since) / 1000));
  return fill(eventLogString(strings, 'groupSpan'), {
    duration: formatNumber(seconds, { style: 'duration', locale: safeLocale(locale) }),
  });
}

/** The line above the log: the rate, or why it's paused and how much is waiting. */
export function eventLogStatus(
  state: Pick<EventLogState, 'paused' | 'pausedBy' | 'pending' | 'rate' | 'grouping'>,
  strings?: EventLogStrings,
  locale?: string,
  pluralLocale?: string,
): string {
  if (state.paused) {
    const byUser = state.pausedBy.includes('user');
    if (state.pending > 0) {
      return eventLogPlural(
        strings,
        byUser ? 'pausedNew' : 'readingNew',
        state.pending,
        locale,
        {},
        pluralLocale,
      );
    }
    return eventLogString(strings, byUser ? 'paused' : 'reading');
  }
  if (state.rate <= 0) return eventLogString(strings, 'waiting');
  const rate = eventLogPlural(strings, 'rate', state.rate, locale, {}, pluralLocale);
  return state.grouping ? fill(eventLogString(strings, 'grouping'), { status: rate }) : rate;
}

/** A whole, non-negative number, else the default. */
function whole(value: unknown, fallback: number, min = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min
    ? Math.floor(value)
    : fallback;
}

/** The text of one string field: strings only, so data can't smuggle in objects. */
const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined;

/** A group's label in the count's plural form. */
function groupLabel(entry: EventLogEntry, count: number, options: EventLogOptions): string {
  const { locale, pluralLocale } = options;
  const plural = entry.pluralLabel;
  let word = textOf(entry.label) ?? '';
  if (typeof plural === 'string' && plural !== '') word = plural;
  else if (plural && typeof plural === 'object') {
    const category = new Intl.PluralRules(safeLocale(pluralLocale) ?? safeLocale(locale)).select(
      count,
    );
    word = textOf(plural[category]) ?? textOf(plural.other) ?? word;
  }
  return eventLogPlural(options.strings, 'group', count, locale, { label: word }, pluralLocale);
}

/** Creates a log store. */
export function createEventLog(initial: EventLogOptions = {}): EventLogStore {
  let options: EventLogOptions = { ...initial };
  const now = () => (options.now ?? Date.now)();
  const later = (callback: () => void, ms: number) =>
    (options.setTimeout ?? ((cb, t) => globalThis.setTimeout(cb, t)))(callback, ms);
  const cancel = (handle: unknown) =>
    handle !== undefined &&
    (options.clearTimeout ?? ((h) => globalThis.clearTimeout(h as number)))(handle);

  const cap = () => whole(options.cap, DEFAULTS.cap, 1);
  const interval = () => whole(options.interval, DEFAULTS.interval);
  const groupAbove = () => whole(options.groupAbove, DEFAULTS.groupAbove);
  const groupWindow = () => whole(options.groupWindow, DEFAULTS.groupWindow);
  const highlightFor = () => whole(options.highlight, DEFAULTS.highlight);

  let rows: EventLogRow[] = [];
  /** Rows waiting to be shown, newest first, already grouped. */
  let queue: EventLogRow[] = [];
  /** Entries behind each waiting group, for its plural label. */
  const sample = new Map<string, EventLogEntry>();
  let pending = 0;
  const pausedBy: EventLogPauseReason[] = [];
  /** Arrivals per second over the last minute. */
  const buckets = new Map<number, number>();
  let firstArrival: number | null = null;
  let lastInsert = -Infinity;
  let flushTimer: unknown;
  let highlightTimer: unknown;
  let rateTimer: unknown;
  let destroyed = false;
  /** Ids already taken in, newest last, so passing the same entries again adds nothing. Bounded. */
  const seen = new Set<string>();
  /** The longest list one push or seed has passed, so `seen` remembers a whole poll. */
  let largestBatch = 0;
  const listeners = new Set<(state: EventLogState) => void>();
  let snapshot: EventLogState = makeState();

  function rate(): number {
    const at = now();
    const second = Math.floor(at / 1000);
    let total = 0;
    for (const [key, count] of buckets) {
      if (key <= second - 60) buckets.delete(key);
      else total += count;
    }
    if (total === 0 || firstArrival === null) return 0;
    // Early on, a minute's rate from what's been seen (at least 10 s of it).
    const seen = Math.min(MINUTE, Math.max(10_000, at - firstArrival));
    return Math.round((total * MINUTE) / seen);
  }

  function makeState(): EventLogState {
    const perMinute = rate();
    return {
      rows,
      pending,
      paused: pausedBy.length > 0,
      pausedBy: [...pausedBy],
      rate: perMinute,
      grouping: perMinute > groupAbove(),
    };
  }

  function emit(): void {
    if (destroyed) return;
    snapshot = makeState();
    for (const listener of [...listeners]) listener(snapshot);
  }

  function keyOf(entry: EventLogEntry): string {
    const own = textOf(entry.key);
    return own ?? `${textOf(entry.type) ?? ''}\u0000${textOf(entry.target) ?? ''}`;
  }

  function toRow(entry: EventLogEntry, time: number): EventLogRow {
    return {
      id: String(entry.id),
      kind: 'event',
      time,
      since: time,
      count: 1,
      type: textOf(entry.type) ?? '',
      key: keyOf(entry),
      label: textOf(entry.label) ?? '',
      target: textOf(entry.target),
      meta: Array.isArray(entry.meta)
        ? entry.meta.map(textOf).filter((m): m is string => m !== undefined)
        : [],
      icon: textOf(entry.icon),
      isNew: false,
    };
  }

  /** Adds one event to the queue: into a waiting group, a waiting repeat, or as a new row. */
  function enqueue(entry: EventLogEntry, time: number, grouping: boolean): void {
    const row = toRow(entry, time);
    if (grouping) {
      const window = groupWindow();
      const match = queue.findIndex(
        (waiting) => waiting.key === row.key && Math.abs(time - waiting.time) <= window,
      );
      const into = match === -1 ? undefined : queue[match];
      if (into) {
        const count = into.count + 1;
        const grouped: EventLogRow = {
          ...into,
          kind: 'group',
          count,
          time: Math.max(into.time, time),
          since: Math.min(into.since, time),
          meta: [],
        };
        sample.set(grouped.id, sample.get(into.id) ?? entry);
        grouped.label = groupLabel(sample.get(grouped.id) ?? entry, count, options);
        queue.splice(match, 1);
        insertSorted(queue, grouped);
        return;
      }
    }
    sample.set(row.id, entry);
    insertSorted(queue, row);
    // Bounded while paused: the oldest waiting rows drop, `pending` still counts them.
    if (queue.length > cap()) {
      for (const dropped of queue.splice(cap())) sample.delete(dropped.id);
    }
  }

  function insertSorted(list: EventLogRow[], row: EventLogRow): void {
    const at = list.findIndex((other) => other.time < row.time);
    if (at === -1) list.push(row);
    else list.splice(at, 0, row);
  }

  /** The entries not yet taken in, with their times: valid, not from the future, not shown or waiting. */
  function takeIn(list: readonly EventLogEntry[]): [EventLogEntry, number][] {
    const at = now();
    const present = new Set<string>();
    for (const row of rows) present.add(row.id);
    for (const row of queue) present.add(row.id);
    const fresh: [EventLogEntry, number][] = [];
    for (const entry of list) {
      if (!entry || typeof entry !== 'object') continue;
      const id = textOf(entry.id);
      const time = eventLogTime(entry.time);
      if (id === undefined || id === '' || time === null || time > at + EVENT_LOG_MAX_SKEW)
        continue;
      // Least recently seen goes first: an id the app passes again moves to the end, so the
      // current list always survives the trim below (keep is at least its length plus cap).
      const known = seen.has(id) || present.has(id);
      seen.delete(id);
      seen.add(id);
      if (!known) fresh.push([entry, time]);
    }
    // Remember a whole poll's ids (bounded), so passing the latest list again adds nothing.
    largestBatch = Math.max(largestBatch, list.length);
    const keep = Math.min(SEEN_LIMIT, Math.max(cap() * 4, largestBatch + cap()));
    for (const id of seen) {
      if (seen.size <= keep) break;
      seen.delete(id);
    }
    return fresh;
  }

  function push(entries: EventLogEntry | ReadonlyArray<EventLogEntry>): void {
    if (destroyed) return;
    const list = (Array.isArray(entries) ? entries : [entries]) as EventLogEntry[];
    const fresh = takeIn(list);
    if (!fresh.length) return;
    const at = now();
    const second = Math.floor(at / 1000);
    buckets.set(second, (buckets.get(second) ?? 0) + fresh.length);
    if (firstArrival === null) firstArrival = at;
    const grouping = rate() > groupAbove();
    // Oldest first, so a group's first event is the one it keeps the id of. Only the newest
    // `cap × 20` are worked through; older ones in a flood could never reach the rows anyway.
    fresh.sort((a, b) => a[1] - b[1]);
    const limit = cap() * PUSH_LIMIT;
    for (const [entry, time] of fresh.length > limit ? fresh.slice(-limit) : fresh) {
      enqueue(entry, time, grouping);
    }
    pending += fresh.length;
    scheduleRate();
    schedule();
    emit();
  }

  function seed(entries: ReadonlyArray<EventLogEntry>): void {
    if (destroyed || !Array.isArray(entries)) return;
    const fresh = takeIn(entries);
    if (!fresh.length) return;
    const added = fresh.map(([entry, time]) => toRow(entry, time));
    rows = [...rows, ...added].sort((a, b) => b.time - a.time).slice(0, cap());
    // The seed counts as an insert: the next batch still waits out the interval.
    lastInsert = now();
    emit();
  }

  function schedule(): void {
    if (destroyed || pausedBy.length || !queue.length || flushTimer !== undefined) return;
    const wait = Math.max(0, lastInsert + interval() - now());
    flushTimer = later(() => {
      flushTimer = undefined;
      flush();
    }, wait);
  }

  function flush(highlight = true): void {
    if (destroyed || pausedBy.length || !queue.length) return;
    const window = groupWindow();
    const incoming = queue;
    queue = [];
    const grouping = rate() > groupAbove();
    const next = rows.map((row) => (row.isNew ? { ...row, isNew: false } : row));
    for (const row of incoming.reverse()) {
      // A group still gathering on screen takes the newer repeats, and moves up with them.
      if (row.kind === 'group' || grouping) {
        const at = next.findIndex(
          (shown) =>
            shown.kind === 'group' && shown.key === row.key && row.since - shown.time <= window,
        );
        const shown = at === -1 ? undefined : next[at];
        if (shown) {
          const count = shown.count + row.count;
          const entry = sample.get(row.id);
          next.splice(at, 1);
          next.unshift({
            ...shown,
            isNew: highlight,
            count,
            time: Math.max(shown.time, row.time),
            since: Math.min(shown.since, row.since),
            label: entry ? groupLabel(entry, count, options) : shown.label,
          });
          sample.delete(row.id);
          continue;
        }
      }
      next.unshift({ ...row, isNew: highlight });
    }
    next.sort((a, b) => b.time - a.time);
    rows = next.slice(0, cap());
    const kept = new Set(rows.map((row) => row.id));
    for (const id of [...sample.keys()]) if (!kept.has(id)) sample.delete(id);
    pending = 0;
    lastInsert = now();
    cancel(highlightTimer);
    highlightTimer = later(() => {
      highlightTimer = undefined;
      if (rows.some((row) => row.isNew)) {
        rows = rows.map((row) => (row.isNew ? { ...row, isNew: false } : row));
        emit();
      }
    }, highlightFor());
    emit();
  }

  /** Keeps the rate fresh while events have been seen in the last minute. */
  function scheduleRate(): void {
    if (rateTimer !== undefined || destroyed) return;
    rateTimer = later(() => {
      rateTimer = undefined;
      const before = snapshot.rate;
      const after = rate();
      if (after !== before) emit();
      if (after > 0) scheduleRate();
    }, RATE_TICK);
  }

  function pause(reason: EventLogPauseReason = 'user'): void {
    if (destroyed || pausedBy.includes(reason)) return;
    pausedBy.push(reason);
    cancel(flushTimer);
    flushTimer = undefined;
    emit();
  }

  function resume(reason: EventLogPauseReason = 'user'): void {
    const at = pausedBy.indexOf(reason);
    if (destroyed || at === -1) return;
    pausedBy.splice(at, 1);
    schedule();
    emit();
  }

  function showNew({ highlight = true }: { highlight?: boolean } = {}): void {
    if (destroyed) return;
    pausedBy.length = 0;
    cancel(flushTimer);
    flushTimer = undefined;
    if (queue.length) flush(highlight);
    else emit();
  }

  return {
    getState: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    push,
    seed,
    pause,
    resume,
    showNew,
    setOptions(next) {
      options = { ...options, ...next };
      if (rows.length > cap()) rows = rows.slice(0, cap());
      emit();
    },
    destroy() {
      destroyed = true;
      cancel(flushTimer);
      cancel(highlightTimer);
      cancel(rateTimer);
      flushTimer = highlightTimer = rateTimer = undefined;
      listeners.clear();
      sample.clear();
      seen.clear();
      queue = [];
    },
  };
}

/**
 * The rows a log starts with, for a server or first render: the entries
 * newest first, capped, as the store's first batch shows them (none new,
 * nothing grouped yet). The controller takes these rows over by `data-id`.
 */
export function eventLogRows(
  entries: ReadonlyArray<EventLogEntry>,
  options: Pick<EventLogOptions, 'cap' | 'locale' | 'pluralLocale' | 'strings'> = {},
): EventLogRow[] {
  const store = createEventLog({
    ...options,
    setTimeout: () => 0,
    clearTimeout: () => undefined,
  });
  store.seed(entries);
  const rows = store.getState().rows;
  store.destroy();
  return rows;
}
